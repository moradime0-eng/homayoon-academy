import { Router, Response } from 'express';
import { body } from 'express-validator';
import { asyncHandler } from '../../shared/async-handler';
import { validateRequest } from '../../shared/validation';
import { AuthenticatedRequest } from '../auth/auth.types';
import { WebhookModel, WebhookDeliveryModel } from './webhook.model';
import { webhookService } from './webhook.service';
import { sendError, sendSuccess } from '../../shared/api-response';

export const webhookRouter = Router();

// List webhooks
webhookRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const webhooks = await WebhookModel.find({ merchantId, deletedAt: { $exists: false } })
      .select('-secret')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, 200, 'وب‌هوک‌ها دریافت شدند.', { webhooks });
  }),
);

// Get single webhook
webhookRouter.get(
  '/:webhookId',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const webhook = await WebhookModel.findOne({ _id: req.params.webhookId, merchantId, deletedAt: { $exists: false } })
      .select('-secret')
      .lean();

    if (!webhook) return sendError(res, 404, 'وب‌هوک یافت نشد.');
    return sendSuccess(res, 200, 'وب‌هوک دریافت شد.', { webhook });
  }),
);

// Create webhook
webhookRouter.post(
  '/',
  [
    body('url').isURL({ require_tld: false }).withMessage('آدرس وب‌هوک معتبر نیست.'),
    body('events').isArray({ min: 1 }).withMessage('حداقل یک رویداد الزامی است.'),
    body('events.*').isIn(['payment.success', 'payment.failed', 'payment.pending', 'settlement.completed']).withMessage('رویداد نامعتبر.'),
    body('description').optional().isString().trim(),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    // Limit: max 5 webhooks per merchant
    const count = await WebhookModel.countDocuments({ merchantId, deletedAt: { $exists: false } });
    if (count >= 5) return sendError(res, 422, 'حداکثر ۵ وب‌هوک مجاز است.');

    const secret = webhookService.generateSecret();
    const webhook = await WebhookModel.create({
      merchantId,
      url: req.body.url,
      secret,
      events: req.body.events,
      description: req.body.description,
      status: 'active',
      failureCount: 0,
    });

    return sendSuccess(res, 201, 'وب‌هوک ایجاد شد.', {
      webhook: {
        _id: webhook._id,
        url: webhook.url,
        events: webhook.events,
        status: webhook.status,
        description: webhook.description,
        createdAt: (webhook as any).createdAt,
      },
      secret, // Only shown once!
    });
  }),
);

// Update webhook
webhookRouter.put(
  '/:webhookId',
  [
    body('url').optional().isURL({ require_tld: false }).withMessage('آدرس وب‌هوک معتبر نیست.'),
    body('events').optional().isArray({ min: 1 }).withMessage('حداقل یک رویداد الزامی است.'),
    body('events.*').optional().isIn(['payment.success', 'payment.failed', 'payment.pending', 'settlement.completed']).withMessage('رویداد نامعتبر.'),
    body('status').optional().isIn(['active', 'inactive']),
    body('description').optional().isString().trim(),
  ],
  validateRequest,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const webhook = await WebhookModel.findOne({ _id: req.params.webhookId, merchantId, deletedAt: { $exists: false } });
    if (!webhook) return sendError(res, 404, 'وب‌هوک یافت نشد.');

    if (req.body.url !== undefined) webhook.url = req.body.url;
    if (req.body.events !== undefined) webhook.events = req.body.events;
    if (req.body.status !== undefined) webhook.status = req.body.status;
    if (req.body.description !== undefined) webhook.description = req.body.description;

    await webhook.save();

    return sendSuccess(res, 200, 'وب‌هوک بروزرسانی شد.', {
      webhook: {
        _id: webhook._id,
        url: webhook.url,
        events: webhook.events,
        status: webhook.status,
        description: webhook.description,
        failureCount: webhook.failureCount,
        lastTriggeredAt: webhook.lastTriggeredAt,
        lastSuccessAt: webhook.lastSuccessAt,
        lastFailureAt: webhook.lastFailureAt,
        lastFailureReason: webhook.lastFailureReason,
      },
    });
  }),
);

// Delete webhook
webhookRouter.delete(
  '/:webhookId',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const webhook = await WebhookModel.findOneAndUpdate(
      { _id: req.params.webhookId, merchantId, deletedAt: { $exists: false } },
      { $set: { deletedAt: new Date() } },
      { new: true },
    );

    if (!webhook) return sendError(res, 404, 'وب‌هوک یافت نشد.');
    return sendSuccess(res, 200, 'وب‌هوک حذف شد.');
  }),
);

// Rotate webhook secret
webhookRouter.post(
  '/:webhookId/rotate-secret',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const webhook = await WebhookModel.findOne({ _id: req.params.webhookId, merchantId, deletedAt: { $exists: false } });
    if (!webhook) return sendError(res, 404, 'وب‌هوک یافت نشد.');

    const newSecret = webhookService.generateSecret();
    webhook.secret = newSecret;
    await webhook.save();

    return sendSuccess(res, 200, 'رمز وب‌هوک تغییر کرد.', { secret: newSecret });
  }),
);

// List delivery logs
webhookRouter.get(
  '/:webhookId/deliveries',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const webhook = await WebhookModel.findOne({ _id: req.params.webhookId, merchantId, deletedAt: { $exists: false } });
    if (!webhook) return sendError(res, 404, 'وب‌هوک یافت نشد.');

    const page = Number(req.query.page || 1);
    const pageSize = Math.min(Number(req.query.pageSize || 20), 100);

    const [items, total] = await Promise.all([
      WebhookDeliveryModel.find({ webhookId: webhook._id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      WebhookDeliveryModel.countDocuments({ webhookId: webhook._id }),
    ]);

    return sendSuccess(res, 200, 'لاگ ارسال‌ها دریافت شد.', { items, total, page, pageSize });
  }),
);

// Test webhook
webhookRouter.post(
  '/:webhookId/test',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const merchantId = req.user?.merchantId;
    if (!merchantId) return sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');

    const webhook = await WebhookModel.findOne({ _id: req.params.webhookId, merchantId, deletedAt: { $exists: false } });
    if (!webhook) return sendError(res, 404, 'وب‌هوک یافت نشد.');

    await webhookService.trigger(merchantId, 'payment.success', {
      test: true,
      message: 'This is a test webhook from NikPal',
    });

    return sendSuccess(res, 200, 'وب‌هوک آزمایشی ارسال شد.');
  }),
);