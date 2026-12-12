import { Router, Request, Response } from 'express';
import { body, query } from 'express-validator';
import { validateRequest } from '../../shared/validation';
import { asyncHandler } from '../../shared/async-handler';
import { settlementController } from './settlement.controller';
import { scheduler } from '../../platform/scheduler/scheduler';
import { sendSuccess } from '../../shared/api-response';
import { authGuard, permissionGuard } from '../auth/auth.middleware';
import { AuthenticatedRequest } from '../auth/auth.types';
import { getConfig } from '../../platform/config/config';
import { SettingsModel } from '../settings/settings.model';

export const settlementRouter = Router();

// GET /api/v1/settlements — list settlement batches
settlementRouter.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('merchantId').optional().isString(),
    query('status').optional().isIn(['PREPARED', 'PROCESSING', 'SETTLED', 'FAILED', 'CANCELLED']),
    query('dateFrom').optional().isString(),
    query('dateTo').optional().isString(),
  ],
  validateRequest,
  asyncHandler((req: Request, res: Response) => settlementController.list(req, res)),
);

// GET /api/v1/settlements/summary — summary counts
settlementRouter.get(
  '/summary',
  asyncHandler((req: Request, res: Response) => settlementController.summary(req, res)),
);

// GET /api/v1/settlements/fee-settings — get fee percentage from settings
settlementRouter.get(
  '/fee-settings',
  asyncHandler(async (_req: Request, res: Response) => {
    const settings = await SettingsModel.findOne().lean();
    const feePercent = settings?.feePercent ?? getConfig().settlement?.feePercent ?? 1.5;
    const feeFixed = settings?.feeFixed ?? getConfig().settlement?.feeFixed ?? 0;
    return sendSuccess(res, 200, 'تنظیمات کارمزد دریافت شد.', { feePercent, feeFixed });
  }),
);

// GET /api/v1/settlements/schedule — diagnostic: show registered jobs
settlementRouter.get(
  '/schedule',
  asyncHandler(async (_req: Request, res: Response) => {
    const jobs = scheduler.getRegisteredJobs();
    return sendSuccess(res, 200, 'برنامه زمان‌بندی دریافت شد.', { jobs });
  }),
);

settlementRouter.get(
  '/reconciliation',
  authGuard,
  permissionGuard(['settlement.reconciliation.view']),
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('merchantId').optional().isString(),
    query('status').optional().isIn(['MATCHED', 'MISMATCH', 'PENDING_REVIEW', 'RESOLVED']),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
  ],
  validateRequest,
  asyncHandler((req: Request, res: Response) => settlementController.reconciliationList(req, res)),
);

settlementRouter.get(
  '/reconciliation/:id',
  authGuard,
  permissionGuard(['settlement.reconciliation.view']),
  asyncHandler((req: Request, res: Response) => settlementController.reconciliationDetails(req, res)),
);

settlementRouter.post(
  '/reconciliation/:id/resolve',
  authGuard,
  permissionGuard(['settlement.reconciliation.review']),
  [
    body('mismatchReason').optional().isString().trim().isLength({ max: 2000 }),
    body('reviewerNotes').optional().isString().trim().isLength({ max: 5000 }),
    body('reviewResult').isString().trim().isLength({ min: 1, max: 5000 }),
  ],
  validateRequest,
  asyncHandler((req: AuthenticatedRequest, res: Response) => settlementController.resolveReconciliation(req, res)),
);

// GET /api/v1/settlements/:id — get batch details
settlementRouter.get(
  '/:id',
  asyncHandler((req: Request, res: Response) => settlementController.getById(req, res)),
);

// GET /api/v1/settlements/:id/transactions — get transactions for a batch
settlementRouter.get(
  '/:id/transactions',
  asyncHandler((req: Request, res: Response) => settlementController.getTransactions(req, res)),
);

// POST /api/v1/settlements/run — manually trigger settlement
settlementRouter.post(
  '/run',
  asyncHandler((req: Request, res: Response) => settlementController.runNow(req, res)),
);

// POST /api/v1/settlements/:id/confirm — confirm settlement
settlementRouter.post(
  '/:id/confirm',
  authGuard,
  permissionGuard(['settlement.confirm']),
  [
    body('referenceNumber').optional().isString().trim(),
    body('actualSettledAmount').optional().isFloat({ min: 0 }).toFloat(),
  ],
  validateRequest,
  asyncHandler((req: Request, res: Response) => settlementController.confirm(req, res)),
);

// POST /api/v1/settlements/:id/fail — mark as failed
settlementRouter.post(
  '/:id/fail',
  [
    body('reason').optional().isString().trim(),
  ],
  validateRequest,
  asyncHandler((req: Request, res: Response) => settlementController.fail(req, res)),
);
