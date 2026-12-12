import https from 'https';
import http from 'http';
import { URL } from 'url';
import {
  GatewayDriver,
  CreatePaymentInput,
  CreatePaymentResult,
  VerifyPaymentInput,
  VerifyPaymentResult,
} from '../gateway-driver.interface';
import { paymentsLog } from '../../../platform/logging/logger';

// ============================================================================
// PARSIAN PEC (NewIPG) — SOAP Web Service Driver
// Sale:      POST /NewIPGServices/Sale/SaleService.asmx      → SalePaymentRequest
// Confirm:   POST /NewIPGServices/Confirm/ConfirmService.asmx → ConfirmPayment
// Reverse:   POST /NewIPGServices/Reversal/ReversalService.asmx → ReversalRequest
// IPG page:  https://pec.shaparak.ir/NewIPG/?Token=<TOKEN>
// ============================================================================

const NAMESPACE = 'https://pec.Shaparak.ir/NewIPGServices/Sale/SaleService';
const CONFIRM_NAMESPACE = 'https://pec.Shaparak.ir/NewIPGServices/Confirm/ConfirmService';
const REVERSE_NAMESPACE = 'https://pec.Shaparak.ir/NewIPGServices/Reversal/ReversalService';

const ENDPOINTS = {
  production: {
    sale:    'https://pec.shaparak.ir/NewIPGServices/Sale/SaleService.asmx',
    confirm: 'https://pec.shaparak.ir/NewIPGServices/Confirm/ConfirmService.asmx',
    reverse: 'https://pec.shaparak.ir/NewIPGServices/Reversal/ReversalService.asmx',
  },
  sandbox: {
    sale:    'https://pec.shaparak.ir/NewIPGServices/Sale/SaleService.asmx',
    confirm: 'https://pec.shaparak.ir/NewIPGServices/Confirm/ConfirmService.asmx',
    reverse: 'https://pec.shaparak.ir/NewIPGServices/Reversal/ReversalService.asmx',
  },
};

const IPG_BASE = 'https://pec.shaparak.ir/NewIPG/';

// ---- SOAP Helpers ----

function soapEnvelope(namespace: string, method: string, body: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xmlns:xsd="http://www.w3.org/2001/XMLSchema"
    xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <${method} xmlns="${namespace}">
      <requestData>
        ${body}
      </requestData>
    </${method}>
  </soap:Body>
</soap:Envelope>`;
}

function extractTag(xml: string, tag: string): string | null {
  const re = new RegExp(`<[^>]*\\b${tag}\\b[^>]*>([\\s\\S]*?)</[^>]*\\b${tag}\\b[^>]*>`, 'i');
  const m = xml.match(re);
  return m ? m[1].trim() : null;
}

function esc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function redactSecrets(xml: string): string {
  return xml.replace(/(<(?:[^:>]+:)?LoginAccount>)[\s\S]*?(<\/(?:[^:>]+:)?LoginAccount>)/gi, '$1[REDACTED]$2');
}

function soapCall(namespace: string, endpoint: string, method: string, body: string, timeoutMs: number): Promise<{ statusCode: number; xml: string }> {
  const url = new URL(endpoint);
  const payload = soapEnvelope(namespace, method, body);
  const soapAction = `"${namespace}/${method}"`;
  console.log(`[PARSIAN_SOAP] POST ${endpoint}`);
  console.log(`[PARSIAN_SOAP] SOAPAction: ${soapAction}`);
  console.log(`[PARSIAN_SOAP] Body length: ${payload.length}`);
  const lib = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        method: 'POST',
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          SOAPAction: soapAction,
          'Content-Length': Buffer.byteLength(payload),
        },
        timeout: timeoutMs,
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400) {
          res.resume();
          resolve({ statusCode: res.statusCode, xml: `<redirect location="${res.headers.location ?? ''}" />` });
          return;
        }
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve({ statusCode: res.statusCode ?? 0, xml: data }));
      }
    );
    req.on('timeout', () => req.destroy(new Error('TIMEOUT')));
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function resolveNumericOrderId(orderId?: string): string {
  if (orderId && /^\d+$/.test(orderId)) return orderId;
  return String(Date.now());
}

const RESULT_MESSAGES: Record<string, string> = {
  '0': 'عملیات موفق بود.',
  '1': 'پارامترهای ارسالی نامعتبر است.',
  '2': 'پارامترهای ارسالی ناقص است.',
  '3': 'LoginAccount نامعتبر است.',
  '4': 'Amount نامعتبر است.',
  '5': 'OrderId نامعتبر است.',
  '6': 'CallBackUrl نامعتبر است.',
  '7': 'تراکنش یافت نشد.',
  '8': 'تراکنش قبلاً تأیید شده است.',
  '9': 'تراکنش قبلاً برگشت خورده است.',
  '10': 'مبلغ تراکنش نامعتبر است.',
  '11': 'خطای داخلی سیستم.',
  '12': 'خطا در ارتباط با سیستم بانکی.',
  '13': 'تراکنش منقضی شده است.',
  '14': 'آدرس IP نامعتبر است.',
  '15': 'ترمینال غیرفعال است.',
  '16': 'دسترسی غیرمجاز.',
  '17': 'خطای سیستمی.',
};

function decodeResult(code: string | number): string {
  return RESULT_MESSAGES[String(code).trim()] ?? `کد خطای نامشخص: ${code}`;
}

// ---- Driver Config ----

export interface ParsianDriverConfig {
  pin: string; // LoginAccount from Parsian merchant panel
  environment?: 'production' | 'sandbox';
}

// ---- Driver ----

export class ParsianDriver implements GatewayDriver {
  private config: ParsianDriverConfig;
  private environment: 'production' | 'sandbox';

  constructor(config: ParsianDriverConfig) {
    this.config = config;
    this.environment = config.environment ?? 'production';
  }

  private get ep() {
    return ENDPOINTS[this.environment];
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    try {
      const orderId = resolveNumericOrderId(input.orderId);
      paymentsLog.info('[PARSIAN] Creating payment', { amount: input.amount, orderId });

      const soapBody = `
        <LoginAccount>${esc(this.config.pin)}</LoginAccount>
        <Amount>${esc(Math.round(input.amount))}</Amount>
        <OrderId>${esc(orderId)}</OrderId>
        <CallBackUrl>${esc(input.callbackUrl)}</CallBackUrl>
        <AdditionalData>${esc(input.description ?? '')}</AdditionalData>`;

      const res = await soapCall(NAMESPACE, this.ep.sale, 'SalePaymentRequest', soapBody, 30000);
      paymentsLog.info('[PARSIAN] SalePaymentRequest response received', { statusCode: res.statusCode });

      const status = extractTag(res.xml, 'Status');
      const token = extractTag(res.xml, 'Token');

      paymentsLog.info('[PARSIAN] SalePaymentRequest parsed', { status, hasToken: !!token });

      if (status === '0' && token) {
        const paymentUrl = `${IPG_BASE}?Token=${token}`;
        paymentsLog.info('[PARSIAN] Token received, redirecting to IPG');
        return { success: true, paymentUrl, token, message: 'درخواست پرداخت با موفقیت ایجاد شد.' };
      }

      paymentsLog.warn('[PARSIAN] SalePaymentRequest failed', { status, message: decodeResult(status ?? -1) });
      return {
        success: false, paymentUrl: '',
        message: `خطای پارسیان (${status}): ${decodeResult(status ?? -1)}`,
        details: { providerCode: 'parsian', statusCode: status, rawResponse: redactSecrets(res.xml) },
      };
    } catch (err) {
      paymentsLog.error('[PARSIAN] SalePaymentRequest error', { error: (err as Error).message });
      return { success: false, paymentUrl: '', message: `خطای ارتباط با پارسیان: ${(err as Error).message}` };
    }
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    try {
      paymentsLog.info('[PARSIAN] Confirming payment');
      const soapBody = `
        <LoginAccount>${esc(this.config.pin)}</LoginAccount>
        <Token>${esc(input.authority)}</Token>`;

      const res = await soapCall(CONFIRM_NAMESPACE, this.ep.confirm, 'ConfirmPayment', soapBody, 30000);
      paymentsLog.info('[PARSIAN] ConfirmPayment response received', { statusCode: res.statusCode });

      const status = extractTag(res.xml, 'Status');
      const rrn = extractTag(res.xml, 'RRN');

      paymentsLog.info('[PARSIAN] ConfirmPayment parsed', { status, hasRrn: !!rrn });

      if (status === '0') {
        paymentsLog.info('[PARSIAN] Payment confirmed', { rrn });
        return { success: true, referenceNumber: rrn ?? input.authority, gatewayTrackingCode: rrn ?? undefined, statusCode: status, rawResponse: redactSecrets(res.xml), message: 'تراکنش با موفقیت تأیید شد.' };
      }

      paymentsLog.warn('[PARSIAN] Confirm failed', { status, message: decodeResult(status ?? -1) });
      return { success: false, statusCode: status ?? undefined, rawResponse: redactSecrets(res.xml), message: `خطای تأیید پارسیان (${status}): ${decodeResult(status ?? -1)}` };
    } catch (err) {
      paymentsLog.error('[PARSIAN] ConfirmPayment error', { error: (err as Error).message });
      return { success: false, message: `خطای ارتباط با پارسیان: ${(err as Error).message}` };
    }
  }

  async reversePayment(token: string): Promise<{ success: boolean; message: string }> {
    try {
      paymentsLog.info('[PARSIAN] Reversing payment');
      const soapBody = `
        <LoginAccount>${esc(this.config.pin)}</LoginAccount>
        <Token>${esc(token)}</Token>`;

      const res = await soapCall(REVERSE_NAMESPACE, this.ep.reverse, 'ReversalRequest', soapBody, 30000);
      const status = extractTag(res.xml, 'Status');

      paymentsLog.info('[PARSIAN] ReversalRequest parsed', { status });

      if (status === '0') {
        paymentsLog.info('[PARSIAN] Payment reversed');
        return { success: true, message: 'تراکنش با موفقیت برگشت داده شد.' };
      }

      paymentsLog.warn('[PARSIAN] Reverse failed', { status, message: decodeResult(status ?? -1) });
      return { success: false, message: `خطای برگشت پارسیان (${status}): ${decodeResult(status ?? -1)}` };
    } catch (err) {
      paymentsLog.error('[PARSIAN] ReversalRequest error', { error: (err as Error).message });
      return { success: false, message: `خطای ارتباط با پارسیان: ${(err as Error).message}` };
    }
  }
}
