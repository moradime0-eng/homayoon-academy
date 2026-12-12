import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../../shared/api-response';
import {
  runSettlementPreparation,
  confirmSettlement,
  failSettlement,
  listSettlements,
  getSettlementSummary,
  getReconciliationDetails,
  listReconciliations,
  resolveReconciliation,
} from './settlement.service';
import { SettlementBatchModel } from './settlement-batch.model';
import { TransactionModel } from '../payment/transaction.model';
import { AuthenticatedRequest } from '../auth/auth.types';

export class SettlementController {
  async list(req: Request, res: Response): Promise<Response> {
    try {
      const page = req.query.page ? Number(req.query.page) : 1;
      const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 20;
      const filter: any = {};
      if (req.query.merchantId) filter.merchantId = String(req.query.merchantId);
      if (req.query.status) filter.status = String(req.query.status);
      if (req.query.dateFrom) filter.dateFrom = String(req.query.dateFrom);
      if (req.query.dateTo) filter.dateTo = String(req.query.dateTo);
      if (req.query.amountMin !== undefined) filter.amountMin = Number(req.query.amountMin);
      if (req.query.amountMax !== undefined) filter.amountMax = Number(req.query.amountMax);

      const data = await listSettlements(filter, page, pageSize);
      return sendSuccess(res, 200, 'دسته‌های تسویه دریافت شدند.', data);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async getById(req: Request, res: Response): Promise<Response> {
    try {
      const batch = await SettlementBatchModel.findById(req.params.id).lean();
      if (!batch) return sendError(res, 404, 'دسته تسویه یافت نشد.');
      return sendSuccess(res, 200, 'دسته تسویه دریافت شد.', batch);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async getTransactions(req: Request, res: Response): Promise<Response> {
    try {
      const batch = await SettlementBatchModel.findById(req.params.id).lean();
      if (!batch) return sendError(res, 404, 'دسته تسویه یافت نشد.');

      // First try exact match via settlementBatchId (set during preparation)
      let txs = await TransactionModel.find({
        settlementBatchId: String(batch._id),
      }).select('authority amount fee status settlementStatus createdAt paidAt referenceNumber').sort({ createdAt: -1 }).lean();

      // Fallback for older batches that may not have settlementBatchId linked
      if (txs.length === 0) {
        txs = await TransactionModel.find({
          merchantId: batch.merchantId,
          status: { $in: ['SUCCESS', 'VERIFIED'] },
          createdAt: {
            $gte: new Date(batch.businessDate + 'T00:00:00'),
            $lt: new Date(batch.businessDate + 'T23:59:59'),
          },
        }).select('authority amount fee status settlementStatus createdAt paidAt referenceNumber').sort({ createdAt: -1 }).lean();
      }

      const totalAmount = txs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const totalFee = txs.reduce((sum, tx) => sum + Math.min(tx.fee || 0, tx.amount || 0), 0);

      return sendSuccess(res, 200, 'تراکنش‌های تسویه دریافت شدند.', {
        transactions: txs,
        totalAmount,
        totalFee,
        totalNet: totalAmount - totalFee,
        count: txs.length,
      });
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async summary(req: Request, res: Response): Promise<Response> {
    try {
      const data = await getSettlementSummary();
      return sendSuccess(res, 200, 'خلاصه تسویه دریافت شد.', data);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async runNow(req: Request, res: Response): Promise<Response> {
    try {
      const result = await runSettlementPreparation();
      if (result.skipped) {
        return sendSuccess(res, 200, 'تسویه قبلاً برای این تاریخ آماده شده است.', result);
      }
      return sendSuccess(res, 200, 'آماده‌سازی تسویه انجام شد.', result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      return sendError(res, 500, `خطا در اجرای تسویه: ${msg}`);
    }
  }

  async confirm(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const { referenceNumber, actualSettledAmount } = req.body as { referenceNumber?: string; actualSettledAmount?: number };
      const result = await confirmSettlement(String(req.params.id), referenceNumber, actualSettledAmount, req.user?.id);
      if (!result.success) return sendError(res, 400, result.message);
      return sendSuccess(res, 200, result.message);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async reconciliationList(req: Request, res: Response): Promise<Response> {
    const data = await listReconciliations({
      merchantId: req.query.merchantId ? String(req.query.merchantId) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
      dateFrom: req.query.dateFrom ? String(req.query.dateFrom) : undefined,
      dateTo: req.query.dateTo ? String(req.query.dateTo) : undefined,
    }, req.query.page ? Number(req.query.page) : 1, req.query.pageSize ? Number(req.query.pageSize) : 20);
    return sendSuccess(res, 200, 'فهرست مغایرت‌های تسویه دریافت شد.', data);
  }

  async reconciliationDetails(req: Request, res: Response): Promise<Response> {
    const data = await getReconciliationDetails(String(req.params.id));
    if (!data) return sendError(res, 404, 'دسته تسویه یافت نشد.');
    return sendSuccess(res, 200, 'جزئیات مغایرت تسویه دریافت شد.', data);
  }

  async resolveReconciliation(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const reviewerId = req.user?.id;
    if (!reviewerId) return sendError(res, 401, 'احراز هویت لازم است.');
    const result = await resolveReconciliation(String(req.params.id), req.body, reviewerId);
    if (!result.success) return sendError(res, 400, result.message);
    return sendSuccess(res, 200, result.message);
  }

  async fail(req: Request, res: Response): Promise<Response> {
    try {
      const { reason } = req.body as { reason?: string };
      const result = await failSettlement(String(req.params.id), reason || 'عدم موفقیت تسویه');
      if (!result.success) return sendError(res, 400, result.message);
      return sendSuccess(res, 200, result.message);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }
}

export const settlementController = new SettlementController();
