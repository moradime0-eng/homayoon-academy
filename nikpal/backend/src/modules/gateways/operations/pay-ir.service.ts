// PAY.IR — REST API with API Key
import { OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';
import { GenericRestProviderService, restCall, buildSteps, markRunning, markDone, markError } from './generic-rest-provider';
import { decryptJSON } from '../../../platform/security/crypto';

export class PayIrService extends GenericRestProviderService {
  readonly providerCode = 'pay_ir';
  readonly supportedOperations: OperationKind[] = ['connection_test', 'purchase', 'verify', 'inquiry', 'health_check'];
  protected readonly endpoints = { production: 'https://pay.ir/pg', sandbox: 'https://pay.ir/pg' };

  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const d = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { ...fallback, ...d };
  }
  protected authHeaders(creds: ProviderCredentials): Record<string, string> { return { 'Authorization': `Bearer ${creds.apiKey}` }; }

  async purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const res = await restCall(`${this.endpoint(ctx.environment)}/send`, 'POST', { api_key: creds.apiKey, amount: params.amount, redirect: params.callbackUrl ?? 'https://example.com/callback', factorNumber: params.orderId }, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.transId ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.transId ? 'درخواست پرداخت ایجاد شد.' : (json.errorMessage ?? 'خطا'), token: json.transId, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در ایجاد درخواست پرداخت Pay.ir.', rawResponse: (err as Error).message }, steps }; }
  }

  async verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const res = await restCall(`${this.endpoint(ctx.environment)}/verify`, 'POST', { api_key: creds.apiKey, transId: params.authority }, this.authHeaders(ctx.credentials), params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.status === 1 ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.status === 1 ? 'تراکنش تایید شد.' : (json.errorMessage ?? 'خطا'), referenceNumber: params.authority, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در تایید تراکنش Pay.ir.', rawResponse: (err as Error).message }, steps }; }
  }

  async inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse> {
    return this.verify(ctx, { authority: params.referenceNumber ?? params.transactionId ?? '', timeoutMs: params.timeoutMs });
  }
}
export const payIrService = new PayIrService();