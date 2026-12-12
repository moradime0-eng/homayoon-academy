import { Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/api-response';
import { paymentService } from './payment.service';
import { appLog, paymentsLog } from '../../platform/logging/logger';
import { getConfig } from '../../platform/config/config';

export class PaymentController {
  async requestPayment(req: Request, res: Response): Promise<Response> {
    try {
      const { merchantId, amount, callbackUrl, description, terminalId, sandbox, idempotencyKey, resultRedirectUrl } = req.body;
      const cfg = getConfig();
      const isDev = cfg.nodeEnv === 'development';
      appLog.info('Payment request received', { merchantId, amount, callbackUrl, terminalId, sandbox });
      const result = await paymentService.requestPayment({ merchantId, amount, callbackUrl, description, terminalId, sandbox, idempotencyKey, resultRedirectUrl });
      if (result.success) {
        return sendSuccess(res, 201, 'درخواست پرداخت ایجاد شد.', {
          authority: result.authority,
          paymentUrl: result.paymentUrl,
        });
      }
      appLog.warn('Payment request failed', { message: result.message, details: result.details });
      const errorDetails = isDev ? { details: result.details } : undefined;
      return sendError(res, 400, result.message ?? 'خطا در ایجاد درخواست پرداخت.', errorDetails);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      const stack = err instanceof Error ? err.stack : undefined;
      appLog.error('Payment request threw exception', { error: errorMsg, stack });
      const errorDetails = process.env.NODE_ENV === 'development' ? { error: errorMsg, stack } : undefined;
      return sendError(res, 500, 'خطای داخلی سرور.', errorDetails);
    }
  }

  async handleCallback(req: Request, res: Response): Promise<Response> {
    try {
      // Banks may send params as query (GET) or body (POST), with different names
      const src = { ...req.query, ...req.body };

      // Authority: try Authority, authority, RefId, refId
      // Mellat returns SaleOrderId and SaleReferenceId, not our internal authority.
      // Resolve the provider order ID before processing the callback.
      const suppliedAuthority = String(src.Authority ?? src.authority ?? '').trim();
      const legacyAuthority = String(src.RefId ?? src.refId ?? '').trim();
      const orderId = String(
        src.SaleOrderId ?? src.saleOrderId ?? src.OrderId ?? src.orderId ?? ''
      ).trim();
      const transactionByOrderId = orderId ? await paymentService.getByOrderId(orderId) : null;
      const authority = suppliedAuthority || transactionByOrderId?.authority || legacyAuthority;

      // Status: try Status, status, ResCode, resCode
      // Mellat sends ResCode (0 = success), others send Status (OK = success)
      const rawStatus = String(
        src.Status ?? src.status ?? src.ResCode ?? src.resCode ?? ''
      ).trim();

      // Normalize status: Mellat ResCode "0" means success
      const status = rawStatus === '0' ? 'OK' : rawStatus;

      // Mellat's SaleReferenceId is the value required by bpVerifyRequest.
      const referenceNumber = String(
        src.saleReferenceId ?? src.SaleReferenceId ?? src.saleRefId ?? src.RefId ?? src.refId ?? ''
      ).trim() || undefined;

      if (!authority) {
        appLog.warn('Callback received without authority', {
          method: req.method,
          url: req.originalUrl,
        });
        return sendError(res, 400, 'شناسه پرداخت (Authority) یافت نشد.', { code: 'INVALID_CALLBACK' });
      }

      const result = await paymentService.handleCallback({
        authority,
        status: status || 'OK',
        referenceNumber,
        orderId,
      });

      const transaction = (result.transaction ?? await paymentService.getByAuthority(authority)) as {
        _id?: unknown;
        authority?: string;
        merchantOrderId?: string;
        orderId?: string;
        resultRedirectUrl?: string;
        status?: string;
      } | null;
      if (transaction?.resultRedirectUrl) {
        const base = transaction.resultRedirectUrl;
        const sep = base.includes('?') ? '&' : '?';
        const params = new URLSearchParams();
        params.set('paymentId', transaction.authority ?? authority);
        if (transaction.merchantOrderId ?? orderId) params.set('orderId', transaction.merchantOrderId ?? orderId);
        params.set('status', transaction.status === 'SUCCESS' ? 'PAID' : status.toLowerCase() === 'cancel' ? 'CANCELED' : 'FAILED');
        if (referenceNumber) params.set('refId', referenceNumber);
        res.redirect(303, `${base}${sep}${params.toString()}`);
        return res;
      }

      if (result.success) {
        return sendSuccess(res, 200, result.message, { status: 'PAID', paymentId: authority });
      }
      return sendError(res, result.code === 'PAYMENT_NOT_FOUND' ? 404 : 400, result.message, { code: result.code ?? 'CALLBACK_FAILED' });
    } catch (err) {
      appLog.error('Callback handler error', { error: err instanceof Error ? err.message : String(err) });
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async verify(req: Request, res: Response): Promise<Response> {
    try {
      const { authority } = req.body;
      paymentsLog.info('PAYMENT VERIFY API REQUEST', {
        authority: String(authority ?? '').trim(),
        path: req.originalUrl,
      });
      const result = await paymentService.verifyPayment(authority);
      paymentsLog.info('PAYMENT VERIFY API RESULT', {
        authority: String(authority ?? '').trim(),
        success: result.success,
        message: result.message,
        status: result.transaction?.status,
        orderId: result.transaction?.orderId,
        gatewayId: result.transaction?.gatewayId,
      });
      if (result.success) {
        return sendSuccess(res, 200, result.message, { transaction: result.transaction });
      }
      return sendError(res, 400, result.message);
    } catch (err) {
      paymentsLog.error('PAYMENT VERIFY API EXCEPTION', {
        authority: req.body?.authority,
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      });
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async listMerchants(req: Request, res: Response): Promise<Response> {
    try {
      const merchants = await paymentService.listMerchants();
      return sendSuccess(res, 200, 'پذیرندگان دریافت شدند.', merchants);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async listGateways(req: Request, res: Response): Promise<Response> {
    try {
      const gateways = await paymentService.listGatewaysWithTerminals();
      return sendSuccess(res, 200, 'درگاه‌ها دریافت شدند.', gateways);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async list(req: Request, res: Response): Promise<Response> {
    try {
      const page = req.query.page ? Number(req.query.page) : 1;
      const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 20;
      const filter: any = {};
      if (req.query.merchantId) filter.merchantId = String(req.query.merchantId);
      if (req.query.gatewayId) filter.gatewayId = String(req.query.gatewayId);
      if (req.query.terminalId) filter.terminalId = String(req.query.terminalId);
      if (req.query.status) filter.status = String(req.query.status);
      if (req.query.authority) filter.authority = String(req.query.authority);
      if (req.query.amountMin !== undefined) filter.amountMin = String(req.query.amountMin);
      if (req.query.amountMax !== undefined) filter.amountMax = String(req.query.amountMax);
      if (req.query.from) filter.from = String(req.query.from);
      if (req.query.to) filter.to = String(req.query.to);

      const data = await paymentService.list(filter, page, pageSize);
      return sendSuccess(res, 200, 'تراکنش‌ها دریافت شدند.', data);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async getByAuthority(req: Request, res: Response): Promise<Response> {
    try {
      const tx = await paymentService.getByAuthority(String(req.params.authority));
      if (!tx) return sendError(res, 404, 'تراکنش یافت نشد.');
      return sendSuccess(res, 200, 'تراکنش دریافت شد.', tx);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }

  async listEventsByTransactionId(req: Request, res: Response): Promise<Response> {
    try {
      const transactionId = String(req.params.transactionId);
      const events = await paymentService.listPaymentEventsByTransactionId(transactionId);
      return sendSuccess(res, 200, 'رویدادهای تراکنش دریافت شدند.', events);
    } catch (err) {
      return sendError(res, 500, 'خطای داخلی سرور.');
    }
  }
}

export const paymentController = new PaymentController();
