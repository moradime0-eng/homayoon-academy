// BEH PARDAKHT MELLAT — Terminal + Username + Password (SOAP)
import { OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';
import { GenericRestProviderService, buildSteps, markRunning, markDone, markError } from './generic-rest-provider';
import { decryptJSON } from '../../../platform/security/crypto';

// Beh Pardakht uses similar infrastructure to Mellat
export class BehPardakhtService extends GenericRestProviderService {
  readonly providerCode = 'beh_pardakht';
  readonly supportedOperations: OperationKind[] = ['connection_test', 'purchase', 'verify', 'reverse', 'inquiry', 'health_check'];
  protected readonly endpoints = { production: 'https://www.behpardakht.com', sandbox: 'https://www.behpardakht.com' };

  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const d = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { ...fallback, ...d };
  }

  async purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate');
    // Beh Pardakht full implementation requires SOAP integration similar to Mellat
    markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call'); markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
    return { result: { status: 'failed', providerMessage: 'Beh Pardakht: پیاده‌سازی کامل در حال توسعه است. لطفاً از Mellat استفاده کنید.', providerStatusCode: 'NOT_IMPLEMENTED' }, steps };
  }

  async verify(_ctx: ProviderTerminalContext, _params: VerifyParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call'); markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
    return { result: { status: 'failed', providerMessage: 'Beh Pardakht: پیاده‌سازی کامل در حال توسعه است.', providerStatusCode: 'NOT_IMPLEMENTED' }, steps };
  }

  async inquiry(_ctx: ProviderTerminalContext, _params: InquiryParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call'); markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive'); markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
    return { result: { status: 'failed', providerMessage: 'Beh Pardakht: پیاده‌سازی کامل در حال توسعه است.', providerStatusCode: 'NOT_IMPLEMENTED' }, steps };
  }
}
export const behPardakhtService = new BehPardakhtService();