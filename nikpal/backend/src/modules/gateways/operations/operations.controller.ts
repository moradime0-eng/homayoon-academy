import { Request, Response } from 'express';
import { sendError, sendSuccess } from '../../../shared/api-response';
import { operationsService } from './operations.service';
import { OperationKind } from './operations.models';
import { GatewayModel } from '../gateway.model';
import { paymentDebugService, PaymentDebugContext } from '../../../modules/payment-debug/payment-debug.service';

export class OperationsController {
  async catalog(req: Request, res: Response): Promise<Response> {
    try {
      const data = await operationsService.catalog(String(req.params.id));
      return sendSuccess(res, 200, 'کاتالوگ عملیات دریافت شد.', data);
    } catch (err) {
      return this.handle(err, res);
    }
  }

  async execute(req: Request, res: Response): Promise<Response> {
    const operation = String(req.params.operation) as OperationKind;
    const terminalId = String(req.body.terminalId ?? req.body.terminal_id ?? '');
    if (!terminalId) return sendError(res, 400, 'شناسه پایانه الزامی است.');
    const operator = (req as any).user?.username ?? (req as any).user?.id ?? 'system';
    const actorId = (req as any).user?.id as string | undefined;
    try {
      const data = await operationsService.execute(
        String(req.params.id),
        terminalId,
        operation,
        req.body ?? {},
        String(operator)
      );

      // Enrich purchase operations with payment debug info
      // Payment link is shown even if the operation failed, as long as a token exists
      if (operation === 'purchase' && data.result.token && actorId) {
        const gateway = await GatewayModel.findOne({ _id: req.params.id, deletedAt: { $exists: false } });
        if (gateway) {
          const debugContext: PaymentDebugContext = {
            gatewayId: String(gateway._id),
            gatewayName: gateway.displayName,
            providerCode: gateway.providerCode,
            terminalId: String(req.body.terminalId ?? ''),
            merchantCode: String(gateway.merchantAssignment?.[0] ?? ''),
            amount: Number(req.body.amount ?? 0),
            orderId: String(req.body.orderId ?? ''),
            callbackUrl: String(req.body.callbackUrl ?? ''),
            description: String(req.body.description ?? ''),
            environment: gateway.environment,
          };
          const enriched = await paymentDebugService.enrichPaymentResponse(data, debugContext, actorId);
          console.log(`[DEBUG_RESPONSE] Has debugResponse: ${!!enriched.debugResponse}, paymentUrl: ${enriched.debugResponse?.paymentUrl}`);
          if (enriched.debugResponse) {
            return sendSuccess(res, 200, 'عملیات اجرا شد.', {
              ...data,
              paymentDebug: enriched.debugResponse,
            });
          }
        }
      }

      return sendSuccess(res, 200, 'عملیات اجرا شد.', data);
    } catch (err) {
      return this.handle(err, res);
    }
  }

  async history(req: Request, res: Response): Promise<Response> {
    try {
      const data = await operationsService.history({
        gatewayId: String(req.params.id),
        terminalId: req.query.terminalId ? String(req.query.terminalId) : undefined,
        operation: req.query.operation ? String(req.query.operation) : undefined,
        result: req.query.result ? String(req.query.result) : undefined,
        q: req.query.q ? String(req.query.q) : undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined
      });
      return sendSuccess(res, 200, 'تاریخچه دریافت شد.', data);
    } catch (err) {
      return this.handle(err, res);
    }
  }

  async health(req: Request, res: Response): Promise<Response> {
    try {
      const data = await operationsService.health(String(req.params.id));
      return sendSuccess(res, 200, 'سلامت دریافت شد.', data);
    } catch (err) {
      return this.handle(err, res);
    }
  }

  async logs(req: Request, res: Response): Promise<Response> {
    try {
      const data = await operationsService.logs();
      return sendSuccess(res, 200, 'لاگ‌ها دریافت شدند.', { logs: data });
    } catch (err) {
      return this.handle(err, res);
    }
  }

  private handle(err: unknown, res: Response): Response {
    const msg = (err as Error).message;
    switch (msg) {
      case 'GATEWAY_NOT_FOUND':
        return sendError(res, 404, 'درگاه یافت نشد.');
      case 'TERMINAL_NOT_FOUND':
        return sendError(res, 404, 'پایانه یافت نشد.');
      case 'PROVIDER_NOT_SUPPORTED':
        return sendError(res, 400, 'این ارائه‌دهنده پشتیبانی نمی‌شود.');
      case 'OPERATION_NOT_SUPPORTED':
        return sendError(res, 400, 'عملیات پشتیبانی نمی‌شود.');
      default:
        return sendError(res, 500, 'خطای داخلی در اجرای عملیات.');
    }
  }
}

export const operationsController = new OperationsController();
