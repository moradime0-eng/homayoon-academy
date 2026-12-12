// ZARINPAL — REST/JSON API provider
import https from 'https';
import { decryptJSON } from '../../../platform/security/crypto';
import { OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';
import { GenericRestProviderService, restCall, buildSteps, markRunning, markDone, markError } from './generic-rest-provider';

export class ZarinpalService extends GenericRestProviderService {
  readonly providerCode = 'zarinpal';
  readonly supportedOperations: OperationKind[] = ['connection_test', 'purchase', 'verify', 'refund', 'inquiry', 'health_check'];
  protected readonly endpoints = { production: 'https://api.zarinpal.com/pg/v4/payment/request.json', sandbox: 'https://sandbox.zarinpal.com/pg/v4/payment/request.json' };

  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const decrypted = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { merchantId: String(decrypted.merchantId ?? fallback['merchantId'] ?? ''), apiKey: String(decrypted.apiKey ?? fallback['apiKey'] ?? ''), ...fallback, ...decrypted };
  }

  protected authHeaders(creds: ProviderCredentials): Record<string, string> { return { 'Authorization': `Bearer ${creds.apiKey}` }; }

  async purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps();
    markRunning(steps, 'prepare'); markDone(steps, 'prepare');
    markRunning(steps, 'validate'); markDone(steps, 'validate');
    markRunning(steps, 'connect'); markDone(steps, 'connect');
    markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const url = ctx.environment === 'sandbox' ? this.endpoints.sandbox! : this.endpoints.production;
      const body = { merchant_id: creds.merchantId, amount: Math.round(params.amount), callback_url: params.callbackUrl ?? 'https://example.com/callback', description: params.description ?? 'پرداخت' };
      const res = await restCall(url, 'POST', body, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait');
      markRunning(steps, 'receive');
      const json = JSON.parse(res.body);
      markDone(steps, 'receive');
      markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const success = json.data?.code === 100;
      return {
        result: {
          status: success ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerStatusCode: String(json.data?.code ?? json.errors?.code ?? ''),
          providerMessage: success ? 'درخواست پرداخت با موفقیت ایجاد شد.' : (json.errors?.message ?? 'خطا'),
          token: json.data?.authority,
          transactionKey: params.orderId,
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.body,
        },
        steps,
      };
    } catch (err) {
      markError(steps, 'call', (err as Error).message); markDone(steps, 'finish');
      return { result: { status: 'failed', providerMessage: 'خطا در ایجاد درخواست پرداخت ZarinPal.', rawResponse: (err as Error).message }, steps };
    }
  }

  async verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps();
    markRunning(steps, 'prepare'); markDone(steps, 'prepare');
    markRunning(steps, 'validate'); markDone(steps, 'validate');
    markRunning(steps, 'connect'); markDone(steps, 'connect');
    markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const url = ctx.environment === 'sandbox' ? 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json' : 'https://api.zarinpal.com/pg/v4/payment/verify.json';
      const body = { merchant_id: creds.merchantId, authority: params.authority, amount: 0 };
      const res = await restCall(url, 'POST', body, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait');
      markRunning(steps, 'receive');
      const json = JSON.parse(res.body);
      markDone(steps, 'receive');
      markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const success = json.data?.code === 100;
      return {
        result: {
          status: success ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerStatusCode: String(json.data?.code ?? ''),
          providerMessage: success ? 'تراکنش با موفقیت تایید شد.' : (json.errors?.message ?? 'خطا'),
          referenceNumber: params.authority,
          rrn: String(json.data?.ref_id ?? ''),
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.body,
        },
        steps,
      };
    } catch (err) {
      markError(steps, 'call', (err as Error).message); markDone(steps, 'finish');
      return { result: { status: 'failed', providerMessage: 'خطا در تایید تراکنش ZarinPal.', rawResponse: (err as Error).message }, steps };
    }
  }

  async inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse> {
    return this.verify(ctx, { authority: params.referenceNumber ?? params.transactionId ?? '', timeoutMs: params.timeoutMs });
  }
}

export const zarinpalService = new ZarinpalService();