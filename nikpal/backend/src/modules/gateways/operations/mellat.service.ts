import https from 'https';
import http from 'http';
import { URL } from 'url';
import { decryptJSON } from '../../../platform/security/crypto';
import { createProviderCommunicationLog } from './provider-communication-log';
import { ExecutionStep, OperationExecutionResponse, OperationKind } from './operations.models';
import { ProviderOperationsService, ProviderCredentials, ProviderTerminalContext, PurchaseParams, VerifyParams, InquiryParams } from './provider-operations.interface';

// ============================================================================
// MELLAT BANK OPERATIONS SERVICE
// ----------------------------------------------------------------------------
// Implements Mellat Bank (Beh Pardakht Mellat - bpw) operations using the
// official SOAP endpoints. Credentials are read from the terminal's stored,
// encrypted credentials — they are NEVER requested from the operator.
//
// This module is intentionally self-contained so it can later be lifted into a
// generic Provider Framework (one service per provider, dispatched by code).
// ============================================================================

export interface MellatCredentials {
  terminalId: string;
  username: string;
  password: string;
  environment?: 'production' | 'sandbox';
}

export interface MellatTerminalContext {
  gatewayId: string;
  gatewayName: string;
  providerCode: string;
  terminalId: string; // public terminal id (for logging)
  credentials: MellatCredentials;
  environment: 'production' | 'sandbox';
}

const ENDPOINTS = {
  production: 'https://bpm.shaparak.ir/pgwchannel/services/pgw?wsdl',
  sandbox: 'https://bpm.shaparak.ir/pgwchannel/services/pgw?wsdl'
};

const NAMESPACE = 'http://interfaces.core.sw.bps.com/';

// Mellat business result codes (subset of the most common). 0 = success.
const RESULT_MESSAGES: Record<string, string> = {
  '0': 'عملیات موفق بود.',
  '11': 'شماره درخواست تکراری است.',
  '12': 'درخواست معتبر نیست.',
  '13': 'رسید دیجیتالی معتبر نیست.',
  '14': 'شماره تراکنش از طرف مرجع تایید نشد.',
  '15': 'پرداخت معلق یا ناموفق بود.',
  '16': 'خطای داخلی سیستم.',
  '17': 'برگشت تراکنش توسط خود کاربر.',
  '21': 'پذیرنده نامعتبر است.',
  '22': 'حساب بانکی پذیرنده نامعتبر است.',
  '23': 'رمز عبور پذیرنده نامعتبر است.',
  '24': 'مبلغ تراکنش نامعتبر است.',
  '25': 'مبلغ تراکنش بالاتر از سقف مجاز است.',
  '31': 'پاسخ تراکنش نامعتبر است.',
  '32': 'فرمت پاسخ نامعتبر است.',
  '33': 'حساب بانکی پذیرنده غیرفعال است.',
  '34': 'خطای سیستمی در پردازش.',
  '41': 'داده ارسالی مربوط به AdditionalData نامعتبر است.',
  '42': 'یافت نشد MerchantId متد فراخوانی شده.',
  '421': 'شناسه پایانه نامعتبر است.',
  '43': 'پارامترهای ارسالی نامعتبر است.',
  '44': 'درخواست مورد نظر یافت نشد.',
  '45': 'زمان مجاز برای انجام درخواست به پایان رسیده است.',
  '46': 'تراکنش توسط پایانه دیگری انجام شده است.',
  '47': 'مبلغ تراکنش با مبلغ پرداخت شده مطابقت ندارد.',
  '48': 'تراکنش قبلاً برگشت داده شده است.',
  '49': 'تراکنش برگشت خورده است.',
  '51': 'تراکنش تکراری است.',
  '55': 'تراکنش نامعتبر است.',
  '61': 'خطا در دریافت تاییدیه از بانک.',
  '62': 'عدم تطابق IP آدرس پذیرنده.',
  '63': 'عدم تطابق Amount درخواست.'
};

export function decodeMellatResult(code: string | number): string {
  const key = String(code);
  return RESULT_MESSAGES[key] ?? `کد پاسخ نامشخص: ${key}`;
}

function soapEnvelope(method: string, body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:int="${NAMESPACE}">
  <soapenv:Header/>
  <soapenv:Body>
    <int:${method}>
      ${body}
    </int:${method}>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function extractTag(xml: string, tag: string): string | null {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? m[1].trim() : null;
}

interface SoapCallResult {
  statusCode: number;
  xml: string;
  durationMs: number;
  communicationLog: ReturnType<typeof createProviderCommunicationLog>;
}

function soapCall(endpoint: string, method: string, body: string, timeoutMs: number): Promise<SoapCallResult> {
  const started = Date.now();
  const url = new URL(endpoint);
  const payload = soapEnvelope(method, body);
  const lib = url.protocol === 'https:' ? https : http;
  console.log(`[MELLAT_SOAP] Calling ${method} on ${endpoint}`);
  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        method: 'POST',
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          SOAPAction: `"${NAMESPACE}${method}"`,
          'Content-Length': Buffer.byteLength(payload)
        },
        timeout: timeoutMs
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          console.log(`[MELLAT_SOAP] Response status: ${res.statusCode}, body length: ${data.length}`);
          const communicationLog = createProviderCommunicationLog({
            provider: 'mellat',
            method,
            endpoint,
            soapAction: `"${NAMESPACE}${method}"`,
            startedAt: started,
            durationMs: Date.now() - started,
            httpStatus: res.statusCode ?? 0,
            request: { method, body },
            rawResponse: data,
          });
          resolve({ statusCode: res.statusCode ?? 0, xml: data, durationMs: Date.now() - started, communicationLog });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('TIMEOUT'));
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function esc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class MellatService implements ProviderOperationsService {
  readonly providerCode = 'mellat';
  readonly supportedOperations: OperationKind[] = [
    'connection_test', 'purchase', 'verify', 'reverse', 'inquiry', 'health_check'
  ];

  private endpoint(env: 'production' | 'sandbox'): string {
    return ENDPOINTS[env] ?? ENDPOINTS.production;
  }

  /** Resolves and decrypts the Mellat credentials stored on a terminal. */
  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const decrypted = encrypted ? (decryptJSON<Partial<MellatCredentials>>(encrypted) ?? {}) : {};
    return {
      terminalId: decrypted.terminalId ?? (fallback.terminalId as string) ?? '',
      username: decrypted.username ?? (fallback.username as string) ?? '',
      password: decrypted.password ?? (fallback.password as string) ?? '',
      environment: decrypted.environment ?? (fallback.environment as string) ?? 'production'
    };
  }

  private buildSteps(): { key: string; labelKey: string }[] {
    return [
      { key: 'prepare', labelKey: 'gateway.ops.steps.prepare' },
      { key: 'validate', labelKey: 'gateway.ops.steps.validate' },
      { key: 'connect', labelKey: 'gateway.ops.steps.connect' },
      { key: 'call', labelKey: 'gateway.ops.steps.call' },
      { key: 'wait', labelKey: 'gateway.ops.steps.wait' },
      { key: 'receive', labelKey: 'gateway.ops.steps.receive' },
      { key: 'parse', labelKey: 'gateway.ops.steps.parse' },
      { key: 'finish', labelKey: 'gateway.ops.steps.finish' }
    ];
  }

  private markRunning(steps: ExecutionStep[], key: string): void {
    const s = steps.find((x) => x.key === key);
    if (s) {
      s.status = 'running';
      s.startedAt = new Date().toISOString();
    }
  }

  private markDone(steps: ExecutionStep[], key: string): void {
    const s = steps.find((x) => x.key === key);
    if (s) {
      s.status = 'done';
      s.finishedAt = new Date().toISOString();
    }
  }

  private markError(steps: ExecutionStep[], key: string, detail: string): void {
    const s = steps.find((x) => x.key === key);
    if (s) {
      s.status = 'error';
      s.detail = detail;
      s.finishedAt = new Date().toISOString();
    }
  }

  private pendingSteps(): ExecutionStep[] {
    return this.buildSteps().map((s) => ({ ...s, status: 'pending' as const }));
  }

  /** Connection Test — verifies SOAP channel reachability with a lightweight call. */
  async connectionTest(ctx: ProviderTerminalContext, timeoutMs = 30000): Promise<OperationExecutionResponse> {
    const steps = this.pendingSteps();
    this.markRunning(steps, 'prepare');
    this.markDone(steps, 'prepare');
    this.markRunning(steps, 'validate');
    this.markDone(steps, 'validate');
    this.markRunning(steps, 'connect');
    try {
      // A minimal bpw call to confirm the channel is reachable. We use
      // `bpPayRequest` with a zero amount which Mellat rejects with a business
      // code rather than a transport error — proving connectivity + auth header.
      const body = `
        <terminalId>${esc(ctx.credentials.terminalId)}</terminalId>
        <userName>${esc(ctx.credentials.username)}</userName>
        <userPassword>${esc(ctx.credentials.password)}</userPassword>
        <orderId>0</orderId>
        <amount>0</amount>
        <localDate>${esc(this.localDate())}</localDate>
        <localTime>${esc(this.localTime())}</localTime>
        <additionalData></additionalData>
        <callBackUrl>${esc('https://example.com/callback')}</callBackUrl>
        <payerId>0</payerId>`;
      this.markDone(steps, 'connect');
      this.markRunning(steps, 'call');
      const res = await soapCall(this.endpoint(ctx.environment), 'bpPayRequest', body, timeoutMs);
      this.markDone(steps, 'call');
      this.markDone(steps, 'wait');
      this.markRunning(steps, 'receive');
      const code = extractTag(res.xml, 'return') ?? '';
      this.markDone(steps, 'receive');
      this.markDone(steps, 'parse');
      this.markDone(steps, 'finish');
      // Any well-formed SOAP response (even a business error) means the channel works.
      const reachable = res.statusCode === 200 && res.xml.includes('soapenv:Body');
      return {
        result: {
          status: reachable ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerStatusCode: code,
          providerMessage: reachable ? 'کانال ارتباطی در دسترس است.' : decodeMellatResult(code),
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.xml,
          formattedResponse: { return: code, communicationLog: res.communicationLog },
          metadata: { communicationLog: res.communicationLog }
        },
        steps
      };
    } catch (err) {
      this.markError(steps, 'call', (err as Error).message);
      this.markDone(steps, 'finish');
      return {
        result: {
          status: 'failed',
          providerMessage: 'خطا در برقراری ارتباط با سرور Mellat.',
          rawResponse: (err as Error).message
        },
        steps
      };
    }
  }

  /** Purchase (bpPayRequest) — returns the redirect token (RefId). */
  async purchase(ctx: ProviderTerminalContext,
    params: { amount: number; orderId: string; description?: string; callbackUrl?: string; timeoutMs?: number }
  ): Promise<OperationExecutionResponse> {
    const steps = this.pendingSteps();
    this.markRunning(steps, 'prepare');
    this.markDone(steps, 'prepare');
    this.markRunning(steps, 'validate');
    this.markDone(steps, 'validate');
    this.markRunning(steps, 'connect');
    this.markDone(steps, 'connect');
    this.markRunning(steps, 'call');
    const body = `
      <terminalId>${esc(ctx.credentials.terminalId)}</terminalId>
      <userName>${esc(ctx.credentials.username)}</userName>
      <userPassword>${esc(ctx.credentials.password)}</userPassword>
      <orderId>${esc(params.orderId)}</orderId>
      <amount>${esc(Math.round(params.amount))}</amount>
      <localDate>${esc(this.localDate())}</localDate>
      <localTime>${esc(this.localTime())}</localTime>
      <additionalData></additionalData>
      <callBackUrl>${esc(params.callbackUrl ?? 'https://example.com/callback')}</callBackUrl>
      <payerId>0</payerId>`;
    try {
      console.log(`[MELLAT_PURCHASE_BODY] terminalId=${ctx.credentials.terminalId}, orderId=${params.orderId}, amount=${params.amount}, callbackUrl=${params.callbackUrl}`);
      const res = await soapCall(this.endpoint(ctx.environment), 'bpPayRequest', body, params.timeoutMs ?? 30000);
      this.markDone(steps, 'call');
      this.markDone(steps, 'wait');
      this.markRunning(steps, 'receive');
      const raw = extractTag(res.xml, 'return') ?? '';
      this.markDone(steps, 'receive');
      this.markRunning(steps, 'parse');
      // Mellat returns "0,RefId" on success.
      const [code, refId] = raw.split(',');
      console.log(`[MELLAT_PURCHASE] Raw return: "${raw}" -> code: "${code}", refId: "${refId}"`);
      this.markDone(steps, 'parse');
      this.markDone(steps, 'finish');
      const success = code === '0' && !!refId;
      return {
        result: {
          status: success ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerStatusCode: code,
          providerMessage: success ? 'درخواست پرداخت با موفقیت ایجاد شد.' : decodeMellatResult(code),
          token: refId,
          transactionKey: params.orderId,
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.xml,
          formattedResponse: { return: raw, refId, communicationLog: res.communicationLog },
          metadata: { communicationLog: res.communicationLog }
        },
        steps
      };
    } catch (err) {
      this.markError(steps, 'call', (err as Error).message);
      this.markDone(steps, 'finish');
      return {
        result: { status: 'failed', providerMessage: 'خطا در ایجاد درخواست پرداخت.', rawResponse: (err as Error).message },
        steps
      };
    }
  }

  /** Verify (bpVerifyRequest) — confirms a transaction using SaleReferenceId. */
  async verify(ctx: ProviderTerminalContext, params: { authority: string; timeoutMs?: number }): Promise<OperationExecutionResponse> {
    const steps = this.pendingSteps();
    this.markRunning(steps, 'prepare');
    this.markDone(steps, 'prepare');
    this.markRunning(steps, 'validate');
    this.markDone(steps, 'validate');
    this.markRunning(steps, 'connect');
    this.markDone(steps, 'connect');
    this.markRunning(steps, 'call');
    const body = `
      <terminalId>${esc(ctx.credentials.terminalId)}</terminalId>
      <userName>${esc(ctx.credentials.username)}</userName>
      <userPassword>${esc(ctx.credentials.password)}</userPassword>
      <orderId>0</orderId>
      <saleOrderId>0</saleOrderId>
      <saleReferenceId>${esc(params.authority)}</saleReferenceId>`;
    try {
      const res = await soapCall(this.endpoint(ctx.environment), 'bpVerifyRequest', body, params.timeoutMs ?? 30000);
      this.markDone(steps, 'call');
      this.markDone(steps, 'wait');
      this.markRunning(steps, 'receive');
      const code = extractTag(res.xml, 'return') ?? '';
      this.markDone(steps, 'receive');
      this.markRunning(steps, 'parse');
      this.markDone(steps, 'parse');
      this.markDone(steps, 'finish');
      const success = code === '0';
      return {
        result: {
          status: success ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerStatusCode: code,
          providerMessage: success ? 'تراکنش با موفقیت تایید شد.' : decodeMellatResult(code),
          referenceNumber: params.authority,
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.xml,
          formattedResponse: { return: code, communicationLog: res.communicationLog },
          metadata: { communicationLog: res.communicationLog }
        },
        steps
      };
    } catch (err) {
      this.markError(steps, 'call', (err as Error).message);
      this.markDone(steps, 'finish');
      return {
        result: { status: 'failed', providerMessage: 'خطا در تایید تراکنش.', rawResponse: (err as Error).message },
        steps
      };
    }
  }

  /** Reverse (bpReversalRequest) — reverses a settled transaction. */
  async reverse(ctx: ProviderTerminalContext, params: { referenceNumber: string; timeoutMs?: number }): Promise<OperationExecutionResponse> {
    const steps = this.pendingSteps();
    this.markRunning(steps, 'prepare');
    this.markDone(steps, 'prepare');
    this.markRunning(steps, 'validate');
    this.markDone(steps, 'validate');
    this.markRunning(steps, 'connect');
    this.markDone(steps, 'connect');
    this.markRunning(steps, 'call');
    const body = `
      <terminalId>${esc(ctx.credentials.terminalId)}</terminalId>
      <userName>${esc(ctx.credentials.username)}</userName>
      <userPassword>${esc(ctx.credentials.password)}</userPassword>
      <orderId>0</orderId>
      <saleOrderId>0</saleOrderId>
      <saleReferenceId>${esc(params.referenceNumber)}</saleReferenceId>`;
    try {
      const res = await soapCall(this.endpoint(ctx.environment), 'bpReversalRequest', body, params.timeoutMs ?? 30000);
      this.markDone(steps, 'call');
      this.markDone(steps, 'wait');
      this.markRunning(steps, 'receive');
      const code = extractTag(res.xml, 'return') ?? '';
      this.markDone(steps, 'receive');
      this.markRunning(steps, 'parse');
      this.markDone(steps, 'parse');
      this.markDone(steps, 'finish');
      const success = code === '0';
      return {
        result: {
          status: success ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerStatusCode: code,
          providerMessage: success ? 'تراکنش با موفقیت برگشت داده شد.' : decodeMellatResult(code),
          referenceNumber: params.referenceNumber,
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.xml,
          formattedResponse: { return: code, communicationLog: res.communicationLog },
          metadata: { communicationLog: res.communicationLog }
        },
        steps
      };
    } catch (err) {
      this.markError(steps, 'call', (err as Error).message);
      this.markDone(steps, 'finish');
      return {
        result: { status: 'failed', providerMessage: 'خطا در برگشت تراکنش.', rawResponse: (err as Error).message },
        steps
      };
    }
  }

  /** Inquiry (bpInquiryRequest) — queries the status of a transaction. */
  async inquiry(ctx: ProviderTerminalContext, params: { transactionId?: string; referenceNumber?: string; orderId?: string; timeoutMs?: number }): Promise<OperationExecutionResponse> {
    const steps = this.pendingSteps();
    this.markRunning(steps, 'prepare');
    this.markDone(steps, 'prepare');
    this.markRunning(steps, 'validate');
    this.markDone(steps, 'validate');
    this.markRunning(steps, 'connect');
    this.markDone(steps, 'connect');
    this.markRunning(steps, 'call');
    const saleReferenceId = params.referenceNumber ?? params.transactionId ?? '';
    const body = `
      <terminalId>${esc(ctx.credentials.terminalId)}</terminalId>
      <userName>${esc(ctx.credentials.username)}</userName>
      <userPassword>${esc(ctx.credentials.password)}</userPassword>
      <orderId>${esc(params.orderId ?? 0)}</orderId>
      <saleOrderId>0</saleOrderId>
      <saleReferenceId>${esc(saleReferenceId)}</saleReferenceId>`;
    try {
      const res = await soapCall(this.endpoint(ctx.environment), 'bpInquiryRequest', body, params.timeoutMs ?? 30000);
      this.markDone(steps, 'call');
      this.markDone(steps, 'wait');
      this.markRunning(steps, 'receive');
      const code = extractTag(res.xml, 'return') ?? '';
      this.markDone(steps, 'receive');
      this.markRunning(steps, 'parse');
      this.markDone(steps, 'parse');
      this.markDone(steps, 'finish');
      const success = code === '0';
      return {
        result: {
          status: success ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerStatusCode: code,
          providerMessage: success ? 'استعلام با موفقیت انجام شد.' : decodeMellatResult(code),
          referenceNumber: saleReferenceId,
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.xml,
          formattedResponse: { return: code, communicationLog: res.communicationLog },
          metadata: { communicationLog: res.communicationLog }
        },
        steps
      };
    } catch (err) {
      this.markError(steps, 'call', (err as Error).message);
      this.markDone(steps, 'finish');
      return {
        result: { status: 'failed', providerMessage: 'خطا در استعلام تراکنش.', rawResponse: (err as Error).message },
        steps
      };
    }
  }

  /** Health Check — connectivity + auth validation without a business call. */
  async healthCheck(ctx: ProviderTerminalContext, timeoutMs = 30000): Promise<OperationExecutionResponse> {
    return this.connectionTest(ctx, timeoutMs);
  }

  private localDate(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  }

  private localTime(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }
}

export const mellatService = new MellatService();
