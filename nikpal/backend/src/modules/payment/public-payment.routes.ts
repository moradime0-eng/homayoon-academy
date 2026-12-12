import { Router, Request, Response, NextFunction } from 'express';
import { sendError } from '../../shared/api-response';
import { asyncHandler } from '../../shared/async-handler';
import { merchantApiKeyGuard, MerchantApiRequest } from '../auth/merchant-api.middleware';
import { publicPaymentController } from './public-payment.controller';

function validateCreatePayment(req: Request, res: Response, next: NextFunction): void {
  const amount = Number(req.body.amount);
  const orderId = typeof req.body.orderId === 'string' ? req.body.orderId.trim() : '';
  const callbackUrl = typeof req.body.callbackUrl === 'string' ? req.body.callbackUrl.trim() : '';

  if (!Number.isFinite(amount) || amount <= 0) {
    sendError(res, 422, 'مبلغ پرداخت نامعتبر است.', { code: 'INVALID_AMOUNT' });
    return;
  }
  if (!orderId) {
    sendError(res, 422, 'شناسه سفارش الزامی است.', { code: 'INVALID_ORDER_ID' });
    return;
  }
  try {
    const url = new URL(callbackUrl);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('invalid protocol');
  } catch {
    sendError(res, 422, 'آدرس بازگشت نامعتبر است.', { code: 'INVALID_CALLBACK_URL' });
    return;
  }

  next();
}

export const publicPaymentRouter = Router();

publicPaymentRouter.post(
  '/',
  merchantApiKeyGuard,
  validateCreatePayment,
  asyncHandler((req: Request, res: Response) => publicPaymentController.create(req, res)),
);

publicPaymentRouter.post(
  '/:paymentId/verify',
  merchantApiKeyGuard,
  asyncHandler((req: MerchantApiRequest, res: Response) => publicPaymentController.verify(req, res)),
);

publicPaymentRouter.get(
  '/:paymentId/redirect',
  asyncHandler((req: Request, res: Response) => publicPaymentController.redirect(req, res)),
);

publicPaymentRouter.get(
  '/:paymentId',
  merchantApiKeyGuard,
  asyncHandler((req: MerchantApiRequest, res: Response) => publicPaymentController.status(req, res)),
);
