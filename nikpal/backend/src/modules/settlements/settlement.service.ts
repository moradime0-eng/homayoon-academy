import { Types } from 'mongoose';
import { TransactionModel } from '../payment/transaction.model';
import { MerchantModel } from '../merchants/merchant.model';
import {
  SettlementBatchModel,
  BatchStatus,
  ReconciliationStatus,
} from './settlement-batch.model';
import { getConfig } from '../../platform/config/config';
import { appLog } from '../../platform/logging/logger';

/**
 * Returns today's business date string (YYYY-MM-DD) in the configured timezone.
 */
function getBusinessDate(timezone?: string): string {
  const tz = timezone ?? getConfig().settlement.timezone;
  const now = new Date();
  return now.toLocaleDateString('en-CA', { timeZone: tz }); // en-CA gives YYYY-MM-DD
}

/**
 * Returns start/end Date objects for the given business date in the configured timezone.
 */
function getBusinessDateRange(
  businessDate: string,
  timezone?: string,
): { start: Date; end: Date } {
  const tz = timezone ?? getConfig().settlement.timezone;
  const start = new Date(`${businessDate}T00:00:00.000`);
  const end = new Date(`${businessDate}T23:59:59.999`);
  // Adjust for timezone offset
  const offset = getTimezoneOffset(tz, start);
  start.setTime(start.getTime() + offset);
  end.setTime(end.getTime() + offset);
  return { start, end };
}

function getTimezoneOffset(tz: string, date: Date): number {
  const utcStr = date.toLocaleString('en-US', { timeZone: 'UTC' });
  const tzStr = date.toLocaleString('en-US', { timeZone: tz });
  return new Date(tzStr).getTime() - new Date(utcStr).getTime();
}

export interface SettlementRunResult {
  businessDate: string;
  eligibleCount: number;
  merchantCount: number;
  batches: Array<{
    merchantId: string;
    businessName: string;
    transactionCount: number;
    amount: number;
  }>;
  skipped: boolean;
  reason?: string;
}

/**
 * Core settlement preparation service.
 * Both the scheduled job and the manual run call this method.
 */
export async function runSettlementPreparation(
  overrideDate?: string,
): Promise<SettlementRunResult> {
  const cfg = getConfig();
  const businessDate = overrideDate ?? getBusinessDate(cfg.settlement.timezone);

  appLog.info('Settlement preparation started', {
    job: 'prepare_daily_settlements',
    businessDate,
  });

  // Include all historical unsettled transactions. The batch date identifies
  // this run; it must not prevent older successful payments from settling.
  const eligibleTransactions = await TransactionModel.find({
    status: { $in: ['SUCCESS', 'VERIFIED'] },
    settlementStatus: 'UNSETTLED',
  }).lean();

  appLog.info('Eligible transactions found', {
    job: 'prepare_daily_settlements',
    businessDate,
    count: eligibleTransactions.length,
  });

  if (eligibleTransactions.length === 0) {
    appLog.info('No eligible transactions for settlement', {
      job: 'prepare_daily_settlements',
      businessDate,
    });
    return {
      businessDate,
      eligibleCount: 0,
      merchantCount: 0,
      batches: [],
      skipped: false,
    };
  }

  // Group by merchantId
  // amount = sum of transaction amounts (what customers paid = gross)
  // totalFee = sum of gateway fees deducted by the bank
  const merchantMap = new Map<
    string,
    { amount: number; totalFee: number; count: number; txIds: string[] }
  >();
  for (const tx of eligibleTransactions) {
    const existing = merchantMap.get(tx.merchantId) ?? {
      amount: 0,
      totalFee: 0,
      count: 0,
      txIds: [],
    };
    existing.amount += tx.amount;
    existing.totalFee += tx.fee || 0;
    existing.count += 1;
    existing.txIds.push(String(tx._id));
    merchantMap.set(tx.merchantId, existing);
  }

  appLog.info('Merchants found for settlement', {
    job: 'prepare_daily_settlements',
    businessDate,
    merchantCount: merchantMap.size,
  });

  // Resolve merchant business names
  const merchantIds = Array.from(merchantMap.keys());
  const merchants = await MerchantModel.find({
    merchantId: { $in: merchantIds },
  })
    .select('merchantId businessName')
    .lean();
  const merchantNameMap = new Map(
    merchants.map((m) => [m.merchantId, m.businessName]),
  );

  const batches: SettlementRunResult['batches'] = [];

  // Create one batch per merchant
  for (const [merchantId, data] of merchantMap) {
    const businessName = merchantNameMap.get(merchantId) ?? merchantId;

    appLog.info('Creating settlement batch', {
      job: 'prepare_daily_settlements',
      businessDate,
      merchantId,
      businessName,
      transactionCount: data.count,
      amount: data.amount,
    });

    // Create batch
    const batch = await SettlementBatchModel.create({
      merchantId,
      businessDate,
      amount: data.amount,
      totalTransactionFee: data.totalFee,
      expectedAmount: data.amount,
      transactionCount: data.count,
      status: 'PREPARED',
    });

    // Update transactions to SETTLING and link to batch
    await TransactionModel.updateMany(
      { _id: { $in: data.txIds.map((id) => new Types.ObjectId(id)) } },
      {
        $set: {
          settlementStatus: 'SETTLING',
          settlementBatchId: String(batch._id),
        },
      },
    );

    batches.push({
      merchantId,
      businessName,
      transactionCount: data.count,
      amount: data.amount,
    });
  }

  appLog.info('Settlement preparation completed', {
    job: 'prepare_daily_settlements',
    businessDate,
    batchesCreated: batches.length,
  });

  return {
    businessDate,
    eligibleCount: eligibleTransactions.length,
    merchantCount: merchantMap.size,
    batches,
    skipped: false,
  };
}

/**
 * Confirm a settlement batch (operator confirms manual bank transfer).
 */
export async function confirmSettlement(
  batchId: string,
  referenceNumber?: string,
  actualSettledAmount?: number,
  actorId?: string,
): Promise<{ success: boolean; message: string }> {
  const batch = await SettlementBatchModel.findById(batchId);
  if (!batch) {
    return { success: false, message: 'دسته تسویه یافت نشد.' };
  }

  if (batch.status !== 'PREPARED' && batch.status !== 'PROCESSING') {
    return {
      success: false,
      message: 'این دسته تسویه قابل تایید نیست.',
    };
  }

  // Update batch
  batch.status = 'SETTLED';
  batch.settledAt = new Date();
  batch.settledBy = actorId ? new Types.ObjectId(actorId) : undefined;
  if (referenceNumber) batch.referenceNumber = referenceNumber;
  const actualAmount = actualSettledAmount ?? batch.expectedAmount ?? batch.amount;
  const discrepancyAmount = actualAmount - batch.amount;
  const reconciliationStatus: ReconciliationStatus = discrepancyAmount === 0 ? 'MATCHED' : 'PENDING_REVIEW';
  batch.expectedAmount = batch.amount;
  batch.actualSettledAmount = actualAmount;
  batch.discrepancyAmount = discrepancyAmount;
  batch.reconciliationStatus = reconciliationStatus;
  if (actorId) {
    batch.reconciliationHistory = [
      ...(batch.reconciliationHistory ?? []),
      {
        action: 'SETTLEMENT_CONFIRMED',
        actorId: new Types.ObjectId(actorId),
        status: reconciliationStatus,
        discrepancyAmount,
        createdAt: new Date(),
      },
    ];
  }
  await batch.save();

  // Update transactions
  await TransactionModel.updateMany(
    { settlementBatchId: String(batch._id) },
    { $set: { settlementStatus: 'SETTLED' } },
  );

  appLog.info('Settlement confirmed', {
    batchId,
    merchantId: batch.merchantId,
    businessDate: batch.businessDate,
    amount: batch.amount,
  });

  return { success: true, message: 'تسویه با موفقیت تایید شد.' };
}

export async function getReconciliationDetails(batchId: string) {
  const batch = await SettlementBatchModel.findById(batchId).lean();
  if (!batch) return null;
  const transactions = await TransactionModel.find({ settlementBatchId: batchId }).lean();
  return { batch, transactions };
}

export async function listReconciliations(
  filter: { merchantId?: string; status?: string; dateFrom?: string; dateTo?: string },
  page = 1,
  pageSize = 20,
) {
  const query: Record<string, any> = { status: 'SETTLED' };
  if (filter.merchantId) query.merchantId = { $in: String(filter.merchantId).split(',').map((id) => id.trim()).filter(Boolean) };
  if (filter.status) query.reconciliationStatus = filter.status;
  if (filter.dateFrom || filter.dateTo) {
    query.businessDate = {
      ...(filter.dateFrom ? { $gte: filter.dateFrom } : {}),
      ...(filter.dateTo ? { $lte: filter.dateTo } : {}),
    };
  }
  const [items, total] = await Promise.all([
    SettlementBatchModel.find(query).sort({ settledAt: -1, createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    SettlementBatchModel.countDocuments(query),
  ]);
  return { items, total, page, pageSize };
}

export async function resolveReconciliation(
  batchId: string,
  input: { mismatchReason?: string; reviewerNotes?: string; reviewResult: string },
  reviewerId: string,
): Promise<{ success: boolean; message: string }> {
  const batch = await SettlementBatchModel.findById(batchId);
  if (!batch) return { success: false, message: 'دسته تسویه یافت نشد.' };
  if (batch.status !== 'SETTLED' || batch.reconciliationStatus !== 'PENDING_REVIEW') {
    return { success: false, message: 'این مغایرت در انتظار بررسی نیست.' };
  }
  batch.mismatchReason = input.mismatchReason;
  batch.reviewerNotes = input.reviewerNotes;
  batch.reviewResult = input.reviewResult;
  batch.reviewedBy = new Types.ObjectId(reviewerId);
  batch.reviewedAt = new Date();
  batch.reconciliationStatus = 'RESOLVED';
  batch.reconciliationHistory = [
    ...(batch.reconciliationHistory ?? []),
    {
      action: 'REVIEW_RESOLVED',
      actorId: new Types.ObjectId(reviewerId),
      status: 'RESOLVED',
      discrepancyAmount: batch.discrepancyAmount ?? 0,
      note: input.reviewResult,
      createdAt: new Date(),
    },
  ];
  await batch.save();
  appLog.info('Settlement reconciliation resolved', { batchId, reviewerId });
  return { success: true, message: 'مغایرت با موفقیت تعیین تکلیف شد.' };
}

/**
 * Mark a settlement batch as failed/cancelled.
 * Returns transactions to UNSETTLED.
 */
export async function failSettlement(
  batchId: string,
  reason: string,
): Promise<{ success: boolean; message: string }> {
  const batch = await SettlementBatchModel.findById(batchId);
  if (!batch) {
    return { success: false, message: 'دسته تسویه یافت نشد.' };
  }

  if (batch.status === 'SETTLED' || batch.status === 'CANCELLED') {
    return {
      success: false,
      message: 'این دسته تسویه قابل لغو نیست.',
    };
  }

  // Update batch
  batch.status = 'FAILED';
  batch.failureReason = reason;
  await batch.save();

  // Return transactions to UNSETTLED
  await TransactionModel.updateMany(
    { settlementBatchId: String(batch._id) },
    {
      $set: { settlementStatus: 'UNSETTLED' },
      $unset: { settlementBatchId: '' },
    },
  );

  appLog.info('Settlement failed', {
    batchId,
    merchantId: batch.merchantId,
    businessDate: batch.businessDate,
    reason,
  });

  return { success: true, message: 'تسویه ناموفق ثبت شد.' };
}

/**
 * List settlement batches with filters.
 */
export async function listSettlements(
  filter: {
    merchantId?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    amountMin?: number;
    amountMax?: number;
  },
  page = 1,
  pageSize = 20,
) {
  const query: any = {};
  if (filter.merchantId) {
    const ids = String(filter.merchantId)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    query.merchantId = ids.length === 1 ? ids[0] : { $in: ids };
  }
  if (filter.status) query.status = filter.status;
  if (filter.dateFrom) query.businessDate = { ...query.businessDate, $gte: filter.dateFrom };
  if (filter.dateTo) query.businessDate = { ...query.businessDate, $lte: filter.dateTo };
  if (filter.amountMin !== undefined) query.amount = { ...query.amount, $gte: filter.amountMin };
  if (filter.amountMax !== undefined) query.amount = { ...query.amount, $lte: filter.amountMax };

  const [items, total] = await Promise.all([
    SettlementBatchModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    SettlementBatchModel.countDocuments(query),
  ]);

  return { items, total, page, pageSize };
}

/**
 * Get settlement summary counts.
 */
export async function getSettlementSummary(businessDate?: string) {
  const date = businessDate ?? getBusinessDate();

  const [prepared, processing, settledToday, pendingAmount] = await Promise.all([
    SettlementBatchModel.countDocuments({ status: 'PREPARED', businessDate: date }),
    SettlementBatchModel.countDocuments({ status: 'PROCESSING', businessDate: date }),
    SettlementBatchModel.countDocuments({ status: 'SETTLED', businessDate: date }),
    TransactionModel.aggregate([
      { $match: { settlementStatus: 'UNSETTLED', status: { $in: ['SUCCESS', 'VERIFIED'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  return {
    prepared,
    processing,
    settledToday,
    pendingAmount: pendingAmount[0]?.total ?? 0,
  };
}
