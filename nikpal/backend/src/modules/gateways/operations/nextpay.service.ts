// NEXTPAY — REST API with API Key
import { OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';
import { GenericRestProviderService, restCall, buildSteps, markRunning, markDone, markError } from './generic-rest-provider';
import { decryptJSON } from '../../../platform/security/crypto';

export class NextpayService extends GenericRestProviderService {
  readonly providerCode = 'nextpay';
  readonly supportedOperations: OperationKind[] = ['connection_test', 'purchase', 'verify', 'inquiry', 'health_check'];
  protected readonly endpoints = { production: 'https://nextpay.org/nx', sandbox: 'https://nextpay.org/nx' };

  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const d = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { ...fallback, ...d };
  }
  protected authHeaders(creds: ProviderCredentials): Record<string, string> { return { 'X-API-KEY': String(creds.apiKey ?? '') }; }

  async purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const res = await restCall(`${this.endpoint(ctx.environment)}/gateway`, 'POST', { api_key: creds.apiKey, amount: params.amount, order_id: params.orderId, callback_uri: params.callbackUrl ?? 'https://example.com/callback' }, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.trans_id ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.trans_id ? 'درخواست پرداخت ایجاد شد.' : 'خطا', token: json.trans_id, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در ایجاد درخواست پرداخت NextPay.', rawResponse: (err as Error).message }, steps }; }
  }

  async verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const res = await restCall(`${this.endpoint(ctx.environment)}/verify`, 'POST', { api_key: creds.apiKey, trans_id: params.authority }, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.code === 0 ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.code === 0 ? 'تراکنش تایید شد.' : 'خطا', referenceNumber: params.authority, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در تایید تراکنش NextPay.', rawResponse: (err as Error).message }, steps }; }
  }

  async inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse> {
    return this.verify(ctx, { authority: params.referenceNumber ?? params.transactionId ?? '', timeoutMs: params.timeoutMs });
  }
}
export const nextpayService = new NextpayService();