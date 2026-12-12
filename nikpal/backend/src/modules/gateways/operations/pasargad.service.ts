// PASARGAD BANK — RSA certificate-based provider
import { OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';
import { GenericRestProviderService, restCall, buildSteps, markRunning, markDone, markError } from './generic-rest-provider';
import { decryptJSON } from '../../../platform/security/crypto';

export class PasargadService extends GenericRestProviderService {
  readonly providerCode = 'pasargad';
  readonly supportedOperations: OperationKind[] = ['connection_test', 'purchase', 'verify', 'inquiry', 'health_check'];
  protected readonly endpoints = { production: 'https://pep.shaparak.ir/OnlinePG/OnlinePG', sandbox: 'https://pep.shaparak.ir/OnlinePG/OnlinePG' };

  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const d = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { ...fallback, ...d };
  }

  async purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const res = await restCall(this.endpoint(ctx.environment), 'POST', { TerminalCode: creds.terminalCode, MerchantCode: creds.merchantCode, Amount: params.amount, RedirectAddress: params.callbackUrl ?? 'https://example.com/callback', InvoiceNumber: params.orderId }, {}, params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.Status === 0 ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.Status === 0 ? 'درخواست پرداخت ایجاد شد.' : 'خطا', token: json.Token, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در ایجاد درخواست پرداخت Pasargad.', rawResponse: (err as Error).message }, steps }; }
  }

  async verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const res = await restCall(this.endpoint(ctx.environment), 'POST', { TerminalCode: creds.terminalCode, MerchantCode: creds.merchantCode, Token: params.authority }, {}, params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const json = JSON.parse(res.body);
      return { result: { status: json.Status === 0 ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: json.Status === 0 ? 'تراکنش تایید شد.' : 'خطا', referenceNumber: params.authority, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.body }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در تایید تراکنش Pasargad.', rawResponse: (err as Error).message }, steps }; }
  }

  async inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse> {
    return this.verify(ctx, { authority: params.referenceNumber ?? params.transactionId ?? '', timeoutMs: params.timeoutMs });
  }
}
export const pasargadService = new PasargadService();