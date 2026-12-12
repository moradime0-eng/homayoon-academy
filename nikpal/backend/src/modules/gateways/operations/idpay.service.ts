// IDPAY — REST API with API Key
import { OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';
import { GenericRestProviderService, restCall, buildSteps, markRunning, markDone, markError } from './generic-rest-provider';
import { decryptJSON } from '../../../platform/security/crypto';

export class IdpayService extends GenericRestProviderService {
  readonly providerCode = 'idpay';
  readonly supportedOperations: OperationKind[] = ['connection_test', 'purchase', 'verify', 'inquiry', 'health_check'];
  protected readonly endpoints = { production: 'https://api.idpay.ir/v1.1', sandbox: 'https://api.idpay.ir/v1.1' };

  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const d = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { ...fallback, ...d };
  }
  protected authHeaders(creds: ProviderCredentials): Record<string, string> { return { 'X-API-KEY': String(creds.apiKey ?? ''), 'X-SANDBOX': String(creds.sandbox === true || creds.sandbox === 'true' ? '1' : '0') }; }

  async purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const res = await restCall(`${this.endpoint(ctx.environment)}/payment`, 'POST', { order_id: params.orderId, amount: params.amount, callback: params.callbackUrl ?? 'https://example.com/callback', desc: params.description ?? '' }, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.id ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.id ? 'درخواست پرداخت ایجاد شد.' : (json.error_message ?? 'خطا'), token: json.id, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در ایجاد درخواست پرداخت IDPay.', rawResponse: (err as Error).message }, steps }; }
  }

  async verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const res = await restCall(`${this.endpoint(ctx.environment)}/payment/verify`, 'POST', { id: params.authority, order_id: '' }, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.status === 100 ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.status === 100 ? 'تراکنش تایید شد.' : (json.error_message ?? 'خطا'), referenceNumber: params.authority, rrn: String(json.track_id ?? ''), responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در تایید تراکنش IDPay.', rawResponse: (err as Error).message }, steps }; }
  }

  async inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse> {
    return this.verify(ctx, { authority: params.referenceNumber ?? params.transactionId ?? '', timeoutMs: params.timeoutMs });
  }
}
export const idpayService = new IdpayService();