import { Router, Response } from 'express';
import { asyncHandler } from '../../shared/async-handler';
import { AuthenticatedRequest } from '../auth/auth.types';
import { notificationService } from './notification.service';
import { sendError, sendSuccess } from '../../shared/api-response';

export const notificationRouter = Router();

// SSE endpoint for real-time notifications
notificationRouter.get(
  '/stream',
  (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) {
      sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
      return;
    }
    notificationService.subscribe(merchantId, res);
  },
);

// List notifications
notificationRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const page = Number(req.query.page || 1);
    const pageSize = Math.min(Number(req.query.pageSize || 20), 100);
    const data = await notificationService.list(merchantId, page, pageSize);
    return sendSuccess(res, 200, 'اعلان‌ها دریافت شدند.', data);
  }),
);

// Unread count
notificationRouter.get(
  '/unread-count',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const count = await notificationService.getUnreadCount(merchantId);
    return sendSuccess(res, 200, 'تعداد اعلان‌های خوانده‌نشده.', { count });
  }),
);

// Mark one as read
notificationRouter.patch(
  '/:notificationId/read',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const success = await notificationService.markAsRead(String(req.params.notificationId), merchantId);
    if (!success) return sendError(res, 404, 'اعلان یافت نشد.');
    return sendSuccess(res, 200, 'اعلان خوانده شد.');
  }),
);

// Mark all as read
notificationRouter.patch(
  '/read-all',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const count = await notificationService.markAllAsRead(merchantId);
    return sendSuccess(res, 200, `${count} اعلان خوانده شد.`, { count });
  }),
);