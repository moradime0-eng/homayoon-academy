// SAMAN BANK — SOAP-based provider
import https from 'https';
import http from 'http';
import { URL } from 'url';
import { decryptJSON } from '../../../platform/security/crypto';
import { ExecutionStep, OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderOperationsService, ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';

const ENDPOINTS = { production: 'https://sep.shaparak.ir/OnlinePG/OnlinePG?wsdl', sandbox: 'https://sep.shaparak.ir/OnlinePG/OnlinePG?wsdl' };
const NAMESPACE = 'http://tempuri.org/';

function soapEnvelope(method: string, body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tem="${NAMESPACE}"><soapenv:Header/><soapenv:Body><tem:${method}>${body}</tem:${method}></soapenv:Body></soapenv:Envelope>`;
}
function extractTag(xml: string, tag: string): string | null {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? m[1].trim() : null;
}
function soapCall(endpoint: string, method: string, body: string, timeoutMs: number): Promise<{ statusCode: number; xml: string; durationMs: number }> {
  const started = Date.now();
  const url = new URL(endpoint);
  const payload = soapEnvelope(method, body);
  const lib = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request({ method: 'POST', hostname: url.hostname, port: url.port || (url.protocol === 'https:' ? 443 : 80), path: url.pathname + url.search, headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"${NAMESPACE}${method}"`, 'Content-Length': Buffer.byteLength(payload) }, timeout: timeoutMs }, (res) => {
      let data = ''; res.on('data', (c) => (data += c)); res.on('end', () => resolve({ statusCode: res.statusCode ?? 0, xml: data, durationMs: Date.now() - started }));
    });
    req.on('timeout', () => req.destroy(new Error('TIMEOUT')));
    req.on('error', reject); req.write(payload); req.end();
  });
}
function esc(v: unknown): string { return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function buildSteps(): ExecutionStep[] { return [{ key: 'prepare', labelKey: 'gateway.ops.steps.prepare', status: 'pending' }, { key: 'validate', labelKey: 'gateway.ops.steps.validate', status: 'pending' }, { key: 'connect', labelKey: 'gateway.ops.steps.connect', status: 'pending' }, { key: 'call', labelKey: 'gateway.ops.steps.call', status: 'pending' }, { key: 'wait', labelKey: 'gateway.ops.steps.wait', status: 'pending' }, { key: 'receive', labelKey: 'gateway.ops.steps.receive', status: 'pending' }, { key: 'parse', labelKey: 'gateway.ops.steps.parse', status: 'pending' }, { key: 'finish', labelKey: 'gateway.ops.steps.finish', status: 'pending' }]; }
function markRunning(s: ExecutionStep[], k: string) { const x = s.find(i => i.key === k); if (x) { x.status = 'running'; x.startedAt = new Date().toISOString(); } }
function markDone(s: ExecutionStep[], k: string) { const x = s.find(i => i.key === k); if (x) { x.status = 'done'; x.finishedAt = new Date().toISOString(); } }
function markError(s: ExecutionStep[], k: string, d: string) { const x = s.find(i => i.key === k); if (x) { x.status = 'error'; x.detail = d; x.finishedAt = new Date().toISOString(); } }

export class SamanService implements ProviderOperationsService {
  readonly providerCode = 'saman';
  readonly supportedOperations: OperationKind[] = ['connection_test', 'purchase', 'verify', 'reverse', 'inquiry', 'health_check'];
  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const d = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { ...fallback, ...d };
  }
  private ep(env: string) { return env === 'sandbox' ? ENDPOINTS.sandbox : ENDPOINTS.production; }

  async connectionTest(ctx: ProviderTerminalContext, timeoutMs = 30000): Promise<OperationExecutionResponse> {
    const steps = buildSteps();
    markRunning(steps, 'prepare'); markDone(steps, 'prepare');
    markRunning(steps, 'validate'); markDone(steps, 'validate');
    markRunning(steps, 'connect');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const body = `<tem:TerminalId>${esc(creds.terminalId)}</tem:TerminalId><tem:userName>${esc(creds.merchantId)}</tem:userName><tem:password>${esc(creds.password)}</tem:password>`;
      markDone(steps, 'connect'); markRunning(steps, 'call');
      const res = await soapCall(this.ep(ctx.environment), 'VerifyTransaction', body, timeoutMs);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive');
      markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const reachable = res.statusCode === 200 && res.xml.includes('soapenv:Body');
      return { result: { status: reachable ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: reachable ? 'کانال ارتباطی در دسترس است.' : 'خطا در اتصال', responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.xml }, steps };
    } catch (err) {
      markError(steps, 'call', (err as Error).message); markDone(steps, 'finish');
      return { result: { status: 'failed', providerMessage: 'خطا در برقراری ارتباط با Saman.', rawResponse: (err as Error).message }, steps };
    }
  }
  async purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const body = `<tem:TerminalId>${esc(creds.terminalId)}</tem:TerminalId><tem:userName>${esc(creds.merchantId)}</tem:userName><tem:password>${esc(creds.password)}</tem:password><tem:Amount>${esc(Math.round(params.amount))}</tem:Amount><tem:OrderId>${esc(params.orderId)}</tem:OrderId><tem:CallBackUrl>${esc(params.callbackUrl ?? 'https://example.com/callback')}</tem:CallBackUrl>`;
      const res = await soapCall(this.ep(ctx.environment), 'RequestToken', body, params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive');
      const token = extractTag(res.xml, 'RequestTokenResult') ?? '';
      markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const success = !!token && token !== '-1';
      return { result: { status: success ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: success ? 'درخواست پرداخت با موفقیت ایجاد شد.' : 'خطا در ایجاد درخواست', token, transactionKey: params.orderId, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.xml }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در ایجاد درخواست پرداخت Saman.', rawResponse: (err as Error).message }, steps }; }
  }
  async verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const body = `<tem:RefNum>${esc(params.authority)}</tem:RefNum><tem:TerminalId>${esc(creds.terminalId)}</tem:TerminalId><tem:userName>${esc(creds.merchantId)}</tem:userName><tem:password>${esc(creds.password)}</tem:password>`;
      const res = await soapCall(this.ep(ctx.environment), 'VerifyTransaction', body, params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive');
      const result = extractTag(res.xml, 'VerifyTransactionResult') ?? '';
      markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const success = result === '0';
      return { result: { status: success ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: success ? 'تراکنش با موفقیت تایید شد.' : `خطا: ${result}`, referenceNumber: params.authority, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.xml }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در تایید تراکنش Saman.', rawResponse: (err as Error).message }, steps }; }
  }
  async reverse(ctx: ProviderTerminalContext, params: { referenceNumber: string; timeoutMs?: number }): Promise<OperationExecutionResponse> {
    const steps = buildSteps(); markRunning(steps, 'prepare'); markDone(steps, 'prepare'); markRunning(steps, 'validate'); markDone(steps, 'validate'); markRunning(steps, 'connect'); markDone(steps, 'connect'); markRunning(steps, 'call');
    try {
      const creds = ctx.credentials as Record<string, string>;
      const body = `<tem:RefNum>${esc(params.referenceNumber)}</tem:RefNum><tem:TerminalId>${esc(creds.terminalId)}</tem:TerminalId><tem:userName>${esc(creds.merchantId)}</tem:userName><tem:password>${esc(creds.password)}</tem:password>`;
      const res = await soapCall(this.ep(ctx.environment), 'ReverseTransaction', body, params.timeoutMs ?? 30000);
      markDone(steps, 'call'); markDone(steps, 'wait'); markRunning(steps, 'receive');
      const result = extractTag(res.xml, 'ReverseTransactionResult') ?? '';
      markDone(steps, 'receive'); markRunning(steps, 'parse'); markDone(steps, 'parse'); markDone(steps, 'finish');
      const success = result === '0';
      return { result: { status: success ? 'success' : 'failed', httpStatus: res.statusCode, providerMessage: success ? 'تراکنش با موفقیت برگشت داده شد.' : `خطا: ${result}`, referenceNumber: params.referenceNumber, responseTimeMs: res.durationMs, durationMs: res.durationMs, rawResponse: res.xml }, steps };
    } catch (err) { markError(steps, 'call', (err as Error).message); markDone(steps, 'finish'); return { result: { status: 'failed', providerMessage: 'خطا در برگشت تراکنش Saman.', rawResponse: (err as Error).message }, steps }; }
  }
  async inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse> {
    return this.verify(ctx, { authority: params.referenceNumber ?? params.transactionId ?? '', timeoutMs: params.timeoutMs });
  }
  async healthCheck(ctx: ProviderTerminalContext, timeoutMs = 30000): Promise<OperationExecutionResponse> { return this.connectionTest(ctx, timeoutMs); }
}
export const samanService = new SamanService();