import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import { validateRequest } from '../../shared/validation';
import { asyncHandler } from '../../shared/async-handler';
import { authGuard, permissionGuard } from '../auth/auth.middleware';
import { AuthenticatedRequest } from '../auth/auth.types';
import { paymentController } from './payment.controller';
import { TransactionModel } from './transaction.model';
import { sendError } from '../../shared/api-response';

export const paymentRouter = Router();

// GET /api/v1/payment/merchants — admin-only merchant list for payment form
paymentRouter.get(
  '/merchants',
  authGuard,
  permissionGuard(['payment.create']),
  asyncHandler((req: Request, res: Response) => paymentController.listMerchants(req, res))
);

// GET /api/v1/payment/gateways — admin-only gateways with terminals
paymentRouter.get(
  '/gateways',
  authGuard,
  permissionGuard(['payment.create']),
  asyncHandler((req: Request, res: Response) => paymentController.listGateways(req, res))
);

// POST /api/v1/payment/request — admin-only payment creation
paymentRouter.post(
  '/request',
  authGuard,
  permissionGuard(['payment.create']),
  [
    body('merchantId').notEmpty().withMessage('شناسه پذیرنده الزامی است.'),
    body('amount').isNumeric().withMessage('مبلغ باید عدد باشد.'),
    body('callbackUrl').isURL({ require_tld: false }).withMessage('آدرس callback معتبر نیست.'),
    body('description').optional().isString(),
    body('terminalId').optional().isString().trim(),
    body('sandbox').optional().isBoolean(),
    body('idempotencyKey').optional().isString().trim().isLength({ min: 8, max: 128 }),
    body('resultRedirectUrl').optional().isURL({ require_tld: false }),
  ],
  validateRequest,
  asyncHandler((req: Request, res: Response) => paymentController.requestPayment(req, res))
);

// GET+POST /payment/callback — public, no auth; banks use GET or POST
paymentRouter.get(
  '/callback',
  (req: Request, res: Response) => paymentController.handleCallback(req, res)
);
paymentRouter.post(
  '/callback',
  (req: Request, res: Response) => paymentController.handleCallback(req, res)
);

// POST /api/v1/payment/verify — auth required, merchants can verify own transactions
paymentRouter.post(
  '/verify',
  authGuard,
  [
    body('authority').notEmpty().withMessage('شناسه پرداخت الزامی است.'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const authority = String(req.body.authority);
    const user = req.user;

    // Admins can verify any transaction
    if (user?.role !== 'merchant' && user?.role !== 'super_admin' && !user?.merchantId) {
      // Non-admin, non-merchant: check permission
      if (!user?.permissions.includes('payment.view') && !user?.permissions.includes('*')) {
        return sendError(res, 403, 'دسترسی غیرمجاز.');
      }
    }

    // Merchants can only verify their own transactions
    if (user?.merchantId) {
      const tx = await TransactionModel.findOne({ authority }).lean();
      if (!tx || tx.merchantId !== user.merchantId) {
        return sendError(res, 404, 'تراکنش یافت نشد.');
      }
    }

    return paymentController.verify(req, res);
  })
);

// GET /api/v1/payment/transactions — admin-only (lists ALL transactions)
paymentRouter.get(
  '/transactions',
  authGuard,
  permissionGuard(['payment.view']),
  asyncHandler((req: Request, res: Response) => paymentController.list(req, res))
);

// GET /api/v1/payment/transactions/:authority — auth required, merchants see own only
paymentRouter.get(
  '/transactions/:authority',
  authGuard,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const authority = String(req.params.authority);
    const user = req.user;

    // Merchants can only view their own transactions
    if (user?.merchantId) {
      const tx = await TransactionModel.findOne({ authority, merchantId: user.merchantId }).lean();
      if (!tx) {
        return sendError(res, 404, 'تراکنش یافت نشد.');
      }
    }
    // Admins can view any transaction (no additional check needed)

    return paymentController.getByAuthority(req, res);
  })
);

// GET /api/v1/payment/events/:transactionId — admin-only
paymentRouter.get(
  '/events/:transactionId',
  authGuard,
  permissionGuard(['payment.view']),
  asyncHandler((req: Request, res: Response) => paymentController.listEventsByTransactionId(req, res))
);
