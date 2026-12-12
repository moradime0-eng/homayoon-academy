import { Router, Response } from 'express';
import { query, body } from 'express-validator';
import ExcelJS from 'exceljs';
import { asyncHandler } from '../../shared/async-handler';
import { validateRequest } from '../../shared/validation';
import { authGuard, merchantGuard } from '../auth/auth.middleware';
import { AuthenticatedRequest } from '../auth/auth.types';
import { TransactionModel } from '../payment/transaction.model';
import { SettlementBatchModel } from '../settlements/settlement-batch.model';
import { MerchantModel } from '../merchants/merchant.model';
import { GatewayModel, GatewayTerminalModel } from '../gateways/gateway.model';
import { selectTerminal } from '../gateways/terminal-routing.service';
import { merchantService } from '../merchants/merchant.service';
import { paymentService } from '../payment/payment.service';
import { getConfig } from '../../platform/config/config';
import { sendError, sendSuccess } from '../../shared/api-response';

export const merchantPortalRouter = Router();

merchantPortalRouter.use(authGuard);
merchantPortalRouter.use(merchantGuard);

merchantPortalRouter.get(
  '/dashboard',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const period = String(req.query.period || 'all');
    let dateFilter: any = {};
    const now = new Date();
    if (period === 'today') {
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      dateFilter = { createdAt: { $gte: startOfDay } };
    } else if (period === 'week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - 7);
      dateFilter = { createdAt: { $gte: startOfWeek } };
    } else if (period === 'month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      dateFilter = { createdAt: { $gte: startOfMonth } };
    } else if (period === 'year') {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      dateFilter = { createdAt: { $gte: startOfYear } };
    }

    const baseMatch = { merchantId };
    const periodMatch = { ...baseMatch, ...dateFilter };

    const [
      availableForSettlementAgg,
      settledAmountAgg,
      successfulTransactions,
      failedTransactions,
      recent,
    ] = await Promise.all([
      TransactionModel.aggregate([
        { $match: { ...periodMatch, status: { $in: ['SUCCESS', 'VERIFIED'] }, settlementStatus: { $in: ['UNSETTLED', 'SETTLING'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      TransactionModel.aggregate([
        { $match: { ...periodMatch, settlementStatus: 'SETTLED' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      TransactionModel.countDocuments({ ...periodMatch, status: 'SUCCESS' }),
      TransactionModel.countDocuments({ ...periodMatch, status: { $in: ['FAILED', 'CANCELED', 'CANCELLED', 'VERIFY_FAILED', 'REQUEST_FAILED'] } }),
      TransactionModel.find(baseMatch).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const dashboardSummary = {
      availableForSettlement: availableForSettlementAgg[0]?.total ?? 0,
      settledAmount: settledAmountAgg[0]?.total ?? 0,
      successfulTransactions: successfulTransactions ?? 0,
      failedTransactions: failedTransactions ?? 0,
    };

    return sendSuccess(res, 200, 'داشبورد پذیرنده دریافت شد.', {
      summary: dashboardSummary,
      transactions: recent,
      period,
    });
  }),
);

merchantPortalRouter.get(
  '/transactions',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isString(),
    query('settlementStatus').optional().isString(),
    query('amountMin').optional().isFloat({ min: 0 }),
    query('amountMax').optional().isFloat({ min: 0 }),
    query('from').optional().isISO8601(),
    query('to').optional().isISO8601(),
    query('orderId').optional().isString(),
    query('paymentId').optional().isString(),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.pageSize ?? 20);
    const queryFilters: any = { merchantId };

    if (req.query.status) queryFilters.status = String(req.query.status);
    if (req.query.settlementStatus) queryFilters.settlementStatus = String(req.query.settlementStatus);
    if (req.query.amountMin !== undefined) queryFilters.amount = { ...queryFilters.amount, $gte: Number(req.query.amountMin) };
    if (req.query.amountMax !== undefined) queryFilters.amount = { ...queryFilters.amount, $lte: Number(req.query.amountMax) };
    if (req.query.from || req.query.to) {
      queryFilters.createdAt = {
        ...(req.query.from ? { $gte: new Date(String(req.query.from)) } : {}),
        ...(req.query.to ? { $lte: new Date(String(req.query.to)) } : {}),
      };
    }
    if (req.query.orderId) {
      queryFilters.$or = [
        { merchantOrderId: { $regex: String(req.query.orderId), $options: 'i' } },
        { orderId: { $regex: String(req.query.orderId), $options: 'i' } },
      ];
    }
    if (req.query.paymentId) {
      queryFilters.authority = { $regex: String(req.query.paymentId), $options: 'i' };
    }

    const [items, total] = await Promise.all([
      TransactionModel.find(queryFilters).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
      TransactionModel.countDocuments(queryFilters),
    ]);

    return sendSuccess(res, 200, 'تراکنش‌های پذیرنده دریافت شدند.', { items, total, page, pageSize });
  }),
);

merchantPortalRouter.get(
  '/transactions/:paymentId',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const transaction = await TransactionModel.findOne({ authority: String(req.params.paymentId), merchantId }).lean();
    if (!transaction) {
      return sendError(res, 404, 'تراکنش مورد نظر یافت نشد.');
    }

    return sendSuccess(res, 200, 'جزئیات تراکنش دریافت شد.', {
      ...transaction,
      referenceNumber: transaction.referenceNumber ?? undefined,
      gatewayTrackingCode: transaction.gatewayTrackingCode ?? undefined,
    });
  }),
);

merchantPortalRouter.get(
  '/settlements',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isString(),
    query('dateFrom').optional().isString(),
    query('dateTo').optional().isString(),
    query('amountMin').optional().isFloat({ min: 0 }),
    query('amountMax').optional().isFloat({ min: 0 }),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.pageSize ?? 20);
    const filters: any = { merchantId };
    if (req.query.status) filters.status = String(req.query.status);
    if (req.query.dateFrom || req.query.dateTo) {
      filters.businessDate = {
        ...(req.query.dateFrom ? { $gte: String(req.query.dateFrom) } : {}),
        ...(req.query.dateTo ? { $lte: String(req.query.dateTo) } : {}),
      };
    }
    if (req.query.amountMin !== undefined) filters.amount = { ...filters.amount, $gte: Number(req.query.amountMin) };
    if (req.query.amountMax !== undefined) filters.amount = { ...filters.amount, $lte: Number(req.query.amountMax) };

    const [items, total] = await Promise.all([
      SettlementBatchModel.find(filters).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
      SettlementBatchModel.countDocuments(filters),
    ]);

    return sendSuccess(res, 200, 'تسویه‌های پذیرنده دریافت شدند.', { items, total, page, pageSize });
  }),
);

// Export helper: async job storage
const exportJobs = new Map<string, { status: 'pending' | 'done' | 'error'; file?: Buffer; filename?: string; contentType?: string; error?: string; createdAt: number }>();

// Cleanup old jobs every 10 minutes
setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [key, job] of exportJobs) {
    if (job.createdAt < cutoff) exportJobs.delete(key);
  }
}, 10 * 60 * 1000);

function buildTransactionExcel(items: any[]): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NikPal';
  const ws = wb.addWorksheet('تراکنش‌ها');
  ws.columns = [
    { header: 'شناسه پرداخت', key: 'authority', width: 30 },
    { header: 'شماره سفارش', key: 'orderId', width: 18 },
    { header: 'مبلغ (ریال)', key: 'amount', width: 16 },
    { header: 'وضعیت', key: 'status', width: 14 },
    { header: 'وضعیت تسویه', key: 'settlementStatus', width: 16 },
    { header: 'درگاه', key: 'gatewayId', width: 16 },
    { header: 'تاریخ ایجاد', key: 'createdAt', width: 22 },
    { header: 'شماره مرجع', key: 'referenceNumber', width: 20 },
    { header: 'کد پیگیری', key: 'trackingCode', width: 20 },
  ];
  ws.getRow(1).font = { bold: true };
  for (const tx of items) {
    ws.addRow({
      authority: tx.authority,
      orderId: tx.merchantOrderId || tx.orderId || '',
      amount: tx.amount,
      status: tx.status,
      settlementStatus: tx.settlementStatus,
      gatewayId: tx.gatewayId,
      createdAt: tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('fa-IR') : '',
      referenceNumber: tx.referenceNumber || '',
      trackingCode: tx.gatewayTrackingCode || '',
    });
  }
  return wb;
}

function buildSettlementExcel(items: any[]): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NikPal';
  const ws = wb.addWorksheet('تسویه‌ها');
  ws.columns = [
    { header: 'شناسه تسویه', key: 'id', width: 26 },
    { header: 'تاریخ تسویه', key: 'businessDate', width: 14 },
    { header: 'مبلغ (ریال)', key: 'amount', width: 16 },
    { header: 'تعداد تراکنش', key: 'count', width: 14 },
    { header: 'وضعیت', key: 'status', width: 14 },
    { header: 'تاریخ ایجاد', key: 'createdAt', width: 22 },
    { header: 'تاریخ انجام', key: 'settledAt', width: 22 },
  ];
  ws.getRow(1).font = { bold: true };
  for (const s of items) {
    ws.addRow({
      id: String(s._id),
      businessDate: s.businessDate,
      amount: s.amount,
      count: s.transactionCount,
      status: s.status,
      createdAt: s.createdAt ? new Date(s.createdAt).toLocaleDateString('fa-IR') : '',
      settledAt: s.settledAt ? new Date(s.settledAt).toLocaleDateString('fa-IR') : '',
    });
  }
  return wb;
}

function buildCsv(items: any[], columns: { header: string; key: string }[]): string {
  const escape = (v: unknown) => {
    if (v == null) return '';
    const s = String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map(c => c.header).join(',');
  const rows = items.map(item => columns.map(c => escape((item as any)[c.key])).join(',')).join('\n');
  return '\uFEFF' + header + '\n' + rows;
}

// POST: start async export job
merchantPortalRouter.post(
  '/export/transactions',
  [
    body('format').optional().isIn(['xlsx', 'csv']),
    body('status').optional().isString(),
    body('settlementStatus').optional().isString(),
    body('from').optional().isISO8601(),
    body('to').optional().isISO8601(),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const jobId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const format = req.body.format || 'xlsx';
    exportJobs.set(jobId, { status: 'pending', createdAt: Date.now() });

    // Generate async
    setImmediate(async () => {
      try {
        const filters: any = { merchantId };
        if (req.body.status) filters.status = req.body.status;
        if (req.body.settlementStatus) filters.settlementStatus = req.body.settlementStatus;
        if (req.body.from || req.body.to) {
          filters.createdAt = {
            ...(req.body.from ? { $gte: new Date(req.body.from) } : {}),
            ...(req.body.to ? { $lte: new Date(req.body.to) } : {}),
          };
        }
        const items = await TransactionModel.find(filters).sort({ createdAt: -1 }).limit(10000).lean();

        if (format === 'csv') {
          const csv = buildCsv(items, [
            { header: 'شناسه پرداخت', key: 'authority' },
            { header: 'شماره سفارش', key: 'merchantOrderId' },
            { header: 'مبلغ', key: 'amount' },
            { header: 'وضعیت', key: 'status' },
            { header: 'وضعیت تسویه', key: 'settlementStatus' },
            { header: 'درگاه', key: 'gatewayId' },
            { header: 'تاریخ', key: 'createdAt' },
            { header: 'شماره مرجع', key: 'referenceNumber' },
          ]);
          exportJobs.set(jobId, { status: 'done', file: Buffer.from(csv, 'utf-8'), filename: 'transactions.csv', contentType: 'text/csv; charset=utf-8', createdAt: Date.now() });
        } else {
          const wb = buildTransactionExcel(items);
          const buf = await wb.xlsx.writeBuffer();
          exportJobs.set(jobId, { status: 'done', file: Buffer.from(buf), filename: 'transactions.xlsx', contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', createdAt: Date.now() });
        }
      } catch (err) {
        exportJobs.set(jobId, { status: 'error', error: (err as Error).message, createdAt: Date.now() });
      }
    });

    return sendSuccess(res, 202, 'درخواست خروجی ثبت شد.', { jobId });
  }),
);

merchantPortalRouter.post(
  '/export/settlements',
  [
    body('format').optional().isIn(['xlsx', 'csv']),
    body('status').optional().isString(),
    body('dateFrom').optional().isString(),
    body('dateTo').optional().isString(),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const jobId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const format = req.body.format || 'xlsx';
    exportJobs.set(jobId, { status: 'pending', createdAt: Date.now() });

    setImmediate(async () => {
      try {
        const filters: any = { merchantId };
        if (req.body.status) filters.status = req.body.status;
        if (req.body.dateFrom || req.body.dateTo) {
          filters.businessDate = {
            ...(req.body.dateFrom ? { $gte: req.body.dateFrom } : {}),
            ...(req.body.dateTo ? { $lte: req.body.dateTo } : {}),
          };
        }
        const items = await SettlementBatchModel.find(filters).sort({ createdAt: -1 }).limit(10000).lean();

        if (format === 'csv') {
          const csv = buildCsv(items, [
            { header: 'شناسه تسویه', key: '_id' },
            { header: 'تاریخ تسویه', key: 'businessDate' },
            { header: 'مبلغ', key: 'amount' },
            { header: 'تعداد تراکنش', key: 'transactionCount' },
            { header: 'وضعیت', key: 'status' },
            { header: 'تاریخ ایجاد', key: 'createdAt' },
          ]);
          exportJobs.set(jobId, { status: 'done', file: Buffer.from(csv, 'utf-8'), filename: 'settlements.csv', contentType: 'text/csv; charset=utf-8', createdAt: Date.now() });
        } else {
          const wb = buildSettlementExcel(items);
          const buf = await wb.xlsx.writeBuffer();
          exportJobs.set(jobId, { status: 'done', file: Buffer.from(buf), filename: 'settlements.xlsx', contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', createdAt: Date.now() });
        }
      } catch (err) {
        exportJobs.set(jobId, { status: 'error', error: (err as Error).message, createdAt: Date.now() });
      }
    });

    return sendSuccess(res, 202, 'درخواست خروجی ثبت شد.', { jobId });
  }),
);

// GET: check export job status
merchantPortalRouter.get(
  '/export/:jobId/status',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const jobId = String(req.params.jobId);
    const job = exportJobs.get(jobId);
    if (!job) return sendError(res, 404, 'درخواست خروجی یافت نشد.');
    if (job.status === 'done') return sendSuccess(res, 200, 'آماده دانلود.', { status: 'done', filename: job.filename });
    if (job.status === 'error') return sendError(res, 500, job.error || 'خطا در ایجاد فایل.');
    return sendSuccess(res, 200, 'در حال ایجاد...', { status: 'pending' });
  }),
);

// GET: download export file
merchantPortalRouter.get(
  '/export/:jobId/download',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const jobId = String(req.params.jobId);
    const job = exportJobs.get(jobId);
    if (!job || job.status !== 'done' || !job.file) return sendError(res, 404, 'فایل آماده نیست.');
    res.setHeader('Content-Type', job.contentType!);
    res.setHeader('Content-Disposition', `attachment; filename=${job.filename}`);
    res.send(job.file);
    exportJobs.delete(jobId); // one-time download
  }),
);

// Legacy quick-export (CSV only, for small datasets)
merchantPortalRouter.get(
  '/transactions/export',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const filters: any = { merchantId };
    if (req.query.status) filters.status = String(req.query.status);
    if (req.query.settlementStatus) filters.settlementStatus = String(req.query.settlementStatus);
    if (req.query.from || req.query.to) {
      filters.createdAt = {
        ...(req.query.from ? { $gte: new Date(String(req.query.from)) } : {}),
        ...(req.query.to ? { $lte: new Date(String(req.query.to)) } : {}),
      };
    }

    const items = await TransactionModel.find(filters).sort({ createdAt: -1 }).limit(5000).lean();
    const csv = buildCsv(items, [
      { header: 'شناسه پرداخت', key: 'authority' },
      { header: 'شماره سفارش', key: 'merchantOrderId' },
      { header: 'مبلغ', key: 'amount' },
      { header: 'وضعیت', key: 'status' },
      { header: 'وضعیت تسویه', key: 'settlementStatus' },
      { header: 'درگاه', key: 'gatewayId' },
      { header: 'تاریخ', key: 'createdAt' },
      { header: 'شماره مرجع', key: 'referenceNumber' },
    ]);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=transactions.csv');
    res.send(csv);
  }),
);

merchantPortalRouter.get(
  '/settlements/export',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const filters: any = { merchantId };
    if (req.query.status) filters.status = String(req.query.status);
    if (req.query.dateFrom || req.query.dateTo) {
      filters.businessDate = {
        ...(req.query.dateFrom ? { $gte: String(req.query.dateFrom) } : {}),
        ...(req.query.dateTo ? { $lte: String(req.query.dateTo) } : {}),
      };
    }

    const items = await SettlementBatchModel.find(filters).sort({ createdAt: -1 }).limit(5000).lean();
    const csv = buildCsv(items, [
      { header: 'شناسه تسویه', key: '_id' },
      { header: 'تاریخ تسویه', key: 'businessDate' },
      { header: 'مبلغ', key: 'amount' },
      { header: 'تعداد تراکنش', key: 'transactionCount' },
      { header: 'وضعیت', key: 'status' },
      { header: 'تاریخ ایجاد', key: 'createdAt' },
    ]);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=settlements.csv');
    res.send(csv);
  }),
);

merchantPortalRouter.get(
  '/settlements/:settlementId',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const settlement = await SettlementBatchModel.findOne({ _id: req.params.settlementId, merchantId }).lean();
    if (!settlement) {
      return sendError(res, 404, 'دسته تسویه مورد نظر یافت نشد.');
    }

    const relatedTransactions = await TransactionModel.find({ settlementBatchId: String(settlement._id), merchantId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return sendSuccess(res, 200, 'جزئیات تسویه دریافت شد.', {
      settlement,
      transactions: relatedTransactions,
    });
  }),
);

merchantPortalRouter.get(
  '/profile',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const merchant = await MerchantModel.findOne({ merchantId, deletedAt: { $exists: false } })
      .select('-apiSecretHash -notes -metadata -createdBy -updatedBy -deletedAt')
      .lean();

    if (!merchant) {
      return sendError(res, 404, 'پذیرنده یافت نشد.');
    }

    return sendSuccess(res, 200, 'پروفایل پذیرنده دریافت شد.', { merchant });
  }),
);

merchantPortalRouter.get(
  '/settlement-account',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const merchant = await MerchantModel.findOne({ merchantId, deletedAt: { $exists: false } })
      .select('settlementIban settlementBankName settlementAccountHolder')
      .lean();

    if (!merchant) {
      return sendError(res, 404, 'پذیرنده یافت نشد.');
    }

    return sendSuccess(res, 200, 'اطلاعات حساب تسویه دریافت شد.', {
      settlementIban: merchant.settlementIban || '',
      settlementBankName: merchant.settlementBankName || '',
      settlementAccountHolder: merchant.settlementAccountHolder || '',
    });
  }),
);

merchantPortalRouter.put(
  '/settlement-account',
  [
    body('settlementIban').optional().isString().trim(),
    body('settlementBankName').optional().isString().trim(),
    body('settlementAccountHolder').optional().isString().trim(),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const merchant = await MerchantModel.findOne({ merchantId, deletedAt: { $exists: false } });
    if (!merchant) {
      return sendError(res, 404, 'پذیرنده یافت نشد.');
    }

    if (req.body.settlementIban !== undefined) merchant.settlementIban = String(req.body.settlementIban).trim();
    if (req.body.settlementBankName !== undefined) merchant.settlementBankName = String(req.body.settlementBankName).trim();
    if (req.body.settlementAccountHolder !== undefined) merchant.settlementAccountHolder = String(req.body.settlementAccountHolder).trim();

    await merchant.save();

    return sendSuccess(res, 200, 'اطلاعات حساب تسویه بروزرسانی شد.', {
      settlementIban: merchant.settlementIban || '',
      settlementBankName: merchant.settlementBankName || '',
      settlementAccountHolder: merchant.settlementAccountHolder || '',
    });
  }),
);

merchantPortalRouter.post(
  '/api-credentials',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const merchant = await MerchantModel.findOne({ merchantId, deletedAt: { $exists: false } });
    if (!merchant) {
      return sendError(res, 404, 'پذیرنده یافت نشد.');
    }

    // If already has active credentials, require confirmRegenerate flag
    if (merchant.apiKey && merchant.apiKeyActive && !req.body.confirmRegenerate) {
      return sendError(res, 409, 'کلید API فعال موجود است. برای تولید مجدد، تأیید کنید.');
    }

    const result = await merchantService.generateApiCredentials(String(merchant._id), req.user!.id);
    if (!result) {
      return sendError(res, 404, 'پذیرنده یافت نشد.');
    }

    return sendSuccess(res, 201, 'کلید دسترسی API ایجاد شد.', result);
  }),
);

merchantPortalRouter.post(
  '/payment',
  [
    body('amount').isNumeric().withMessage('مبلغ باید عدد باشد.'),
    body('callbackUrl').isURL({ require_tld: false }).withMessage('آدرس callback معتبر نیست.'),
    body('description').optional().isString(),
    body('sandbox').optional().isBoolean(),
    body('resultRedirectUrl').optional().isURL({ require_tld: false }),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    }

    const merchant = await MerchantModel.findOne({ merchantId, deletedAt: { $exists: false } });
    if (!merchant) {
      return sendError(res, 404, 'پذیرنده یافت نشد.');
    }
    if (!merchant.isActive || merchant.status !== 'active') {
      return sendError(res, 403, 'پذیرنده فعال نیست.');
    }

    // Auto-select terminal (same logic as public payment)
    const merchantRefs = [merchant.merchantId, String(merchant._id)].filter(Boolean);
    let selectedTerminal: any = null;

    // 1. defaultTerminalId
    if (merchant.defaultTerminalId) {
      const t = await GatewayTerminalModel.findOne({ _id: merchant.defaultTerminalId, status: 'active', deletedAt: { $exists: false } }).lean();
      if (t) {
        const g = await GatewayModel.findOne({ _id: t.gatewayId, status: 'online', deletedAt: { $exists: false } }).lean();
        if (g) selectedTerminal = t;
      }
    }

    // 2. defaultGatewayId
    if (!selectedTerminal && merchant.defaultGatewayId) {
      const g = await GatewayModel.findOne({ _id: merchant.defaultGatewayId, status: 'online', deletedAt: { $exists: false } }).lean();
      if (g) {
        let candidates = await GatewayTerminalModel.find({ gatewayId: String(g._id), status: 'active', deletedAt: { $exists: false } }).lean();
        // Filter by assignedTerminals if mode is 'assigned'
        if (merchant.terminalRoutingMode === 'assigned' && merchant.assignedTerminals?.length) {
          candidates = candidates.filter((t) => merchant.assignedTerminals!.includes(String(t._id)));
        }
        if (candidates.length > 0) {
          selectedTerminal = selectTerminal(candidates, g.routingStrategy || 'priority', String(g._id));
        }
      }
    }

    // 3. Fallback: assigned or global gateways — use routing service
    if (!selectedTerminal) {
      // If merchant has assignedTerminals in 'assigned' mode, use those directly
      if (merchant.terminalRoutingMode === 'assigned' && merchant.assignedTerminals?.length) {
        const assignedIds = merchant.assignedTerminals.map((id) => String(id));
        const candidates = await GatewayTerminalModel.find({
          _id: { $in: assignedIds },
          status: 'active',
          deletedAt: { $exists: false },
        }).lean();

        if (candidates.length > 0) {
          // Group by gateway to apply per-gateway routing strategy
          const byGateway = new Map<string, typeof candidates>();
          for (const t of candidates) {
            const gid = String(t.gatewayId);
            if (!byGateway.has(gid)) byGateway.set(gid, []);
            byGateway.get(gid)!.push(t);
          }
          // Pick the gateway with highest priority, then route within it
          const gateways = await GatewayModel.find({
            _id: { $in: [...byGateway.keys()] },
            status: 'online',
            deletedAt: { $exists: false },
          }).sort({ priority: 1 }).lean();

          for (const gw of gateways) {
            const gwTerminals = byGateway.get(String(gw._id));
            if (gwTerminals?.length) {
              selectedTerminal = selectTerminal(gwTerminals, gw.routingStrategy || 'priority', String(gw._id));
              break;
            }
          }
        }
      }

      // Standard fallback: all active terminals from assigned/global gateways
      if (!selectedTerminal) {
        const gateways = await GatewayModel.find({
          $or: [{ merchantAssignment: { $in: merchantRefs } }, { merchantAssignment: { $size: 0 } }],
          status: 'online',
          providerCode: { $ne: 'dummy' },
          environment: { $ne: 'sandbox' },
          deletedAt: { $exists: false },
        }).sort({ priority: 1 }).lean();

        for (const gw of gateways) {
          const allTerminals = await GatewayTerminalModel.find({ gatewayId: String(gw._id), status: 'active', deletedAt: { $exists: false } }).lean();
          if (allTerminals.length > 0) {
            selectedTerminal = selectTerminal(allTerminals, gw.routingStrategy || 'priority', String(gw._id));
            break;
          }
        }
      }
    }

    if (!selectedTerminal) {
      return sendError(res, 422, 'درگاه پرداخت پیش‌فرضی برای این پذیرنده تنظیم نشده است.');
    }

    const result = await paymentService.requestPayment({
      merchantId: merchant.merchantId,
      amount: Number(req.body.amount),
      callbackUrl: req.body.callbackUrl,
      resultRedirectUrl: req.body.resultRedirectUrl,
      description: req.body.description,
      terminalId: String(selectedTerminal._id),
      sandbox: req.body.sandbox === true,
    });

    if (!result.success) {
      return sendError(res, 422, result.message || 'خطا در ایجاد درخواست پرداخت.');
    }

    return sendSuccess(res, 201, 'درخواست پرداخت ایجاد شد.', {
      authority: result.authority,
      paymentUrl: result.paymentUrl,
    });
  }),
);

export default merchantPortalRouter;
