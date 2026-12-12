// ============================================================================
// SEP (Saman Electronic Payment) — Current JSON API Driver
//
// Token API:
//   POST https://sep.shaparak.ir/onlinepg/onlinepg
//
// Payment page:
//   https://sep.shaparak.ir/OnlinePG/SendToken?token=<TOKEN>
//
// Verify API:
//   POST https://sep.shaparak.ir/verifyTxnRandomSessionkey/ipg/VerifyTransaction
//
// Flow:
//   1. POST JSON { action: 'token', TerminalId, Amount, ResNum, RedirectUrl }
//   2. Receive { status: 1, token: '...' }
//   3. Redirect customer to SendToken?token=<TOKEN>
//   4. SEP POSTs the transaction result to RedirectUrl
//   5. The callback's RefNum is passed to VerifyTransaction
// ============================================================================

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

const SEP_TOKEN_ENDPOINT = 'https://sep.shaparak.ir/onlinepg/onlinepg';
const SEP_PAYMENT_PAGE = 'https://sep.shaparak.ir/OnlinePG/SendToken';
const SEP_VERIFY_ENDPOINT =
  'https://sep.shaparak.ir/verifyTxnRandomSessionkey/ipg/VerifyTransaction';

const SEP_TIMEOUT_MS = 30000;
const SEP_DEFAULT_TOKEN_EXPIRY_MIN = 20;

// ---------------------------------------------------------------------------
// HTTP JSON helper
// ---------------------------------------------------------------------------

type HttpJsonResponse = {
  statusCode: number;
  contentType: string;
  body: string;
  data: any;
  durationMs: number;
};

function postJson(
  endpoint: string,
  payload: Record<string, unknown>,
  timeoutMs = SEP_TIMEOUT_MS,
): Promise<HttpJsonResponse> {
  const started = Date.now();
  const url = new URL(endpoint);
  const body = JSON.stringify(payload);
  const lib = url.protocol === 'https:' ? https : http;

  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        method: 'POST',
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: `${url.pathname}${url.search}`,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: timeoutMs,
      },
      (res) => {
        const contentType = String(res.headers['content-type'] ?? '');
        let responseBody = '';

        res.setEncoding('utf8');
        res.on('data', (chunk: string) => {
          responseBody += chunk;
        });

        res.on('end', () => {
          const durationMs = Date.now() - started;
          let data: any = null;

          try {
            data = responseBody ? JSON.parse(responseBody) : null;
          } catch {
            data = null;
          }

          resolve({
            statusCode: res.statusCode ?? 0,
            contentType,
            body: responseBody,
            data,
            durationMs,
          });
        });
      },
    );

    req.on('timeout', () => {
      req.destroy(new Error('TIMEOUT'));
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function safeString(value: unknown): string {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function truncate(value: unknown, max = 1000): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > max ? `${text.substring(0, max)}...` : text;
}

function getErrorDescription(data: any, fallback = 'خطای نامشخص از SEP.'):
  string {
  return (
    safeString(data?.errorDesc) ||
    safeString(data?.errorDescription) ||
    safeString(data?.message) ||
    safeString(data?.ResultDescription) ||
    fallback
  );
}

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export interface SepDriverConfig {
  terminalId: string;
  merchantId?: string;
  environment?: 'production' | 'sandbox';
}

// ---------------------------------------------------------------------------
// Driver
// ---------------------------------------------------------------------------

export class SepDriver implements GatewayDriver {
  private config: SepDriverConfig;

  constructor(config: SepDriverConfig) {
    this.config = config;

    console.log(
      `[SEP_DRIVER] Constructed: TermID=${config.terminalId}, env=${
        config.environment ?? 'production'
      }`,
    );
  }

  // -------------------------------------------------------------------------
  // Create payment / Request Token
  // -------------------------------------------------------------------------

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    if (!this.config.terminalId?.trim()) {
      return {
        success: false,
        paymentUrl: '',
        message: 'TerminalId SEP تنظیم نشده است.',
      };
    }

    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return {
        success: false,
        paymentUrl: '',
        message: 'مبلغ پرداخت نامعتبر است.',
      };
    }

    if (!input.callbackUrl?.trim()) {
      return {
        success: false,
        paymentUrl: '',
        message: 'RedirectUrl الزامی است.',
      };
    }

    const resNum = safeString(input.orderId) || String(Date.now());
    const amount = Math.round(input.amount);

    // SEP expects the payment amount in Rials.
    const payload: Record<string, unknown> = {
      action: 'token',
      TerminalId: this.config.terminalId.trim(),
      Amount: amount,
      ResNum: resNum,
      RedirectUrl: input.callbackUrl.trim(),
      TokenExpiryInMin: SEP_DEFAULT_TOKEN_EXPIRY_MIN,
    };

    console.log(
      `[SEP] Token request: TerminalId=${this.config.terminalId}, ResNum=${resNum}, Amount=${amount}`,
    );

    paymentsLog.info('[SEP] Token request', {
      endpoint: SEP_TOKEN_ENDPOINT,
      terminalId: this.config.terminalId,
      resNum,
      amount,
      redirectUrl: input.callbackUrl,
      tokenExpiryInMin: SEP_DEFAULT_TOKEN_EXPIRY_MIN,
    });

    try {
      const response = await postJson(SEP_TOKEN_ENDPOINT, payload);

      console.log(
        `[SEP] Token response: status=${response.statusCode}, contentType=${response.contentType}, durationMs=${response.durationMs}`,
      );
      console.log(`[SEP] Token response body: ${truncate(response.data ?? response.body, 1000)}`);

      paymentsLog.info('[SEP] Token response', {
        statusCode: response.statusCode,
        contentType: response.contentType,
        durationMs: response.durationMs,
        body: truncate(response.data ?? response.body, 1000),
      });

      if (!response.data || typeof response.data !== 'object') {
        return {
          success: false,
          paymentUrl: '',
          message: 'خطای SEP: پاسخ JSON معتبر از سرویس دریافت توکن دریافت نشد.',
          details: {
            statusCode: response.statusCode,
            contentType: response.contentType,
            rawResponse: response.body.substring(0, 1000),
          },
        };
      }

      const data = response.data;
      const status = Number(data.status);
      const token = safeString(data.token);

      // SEP token API uses status=1 for success.
      if (status !== 1 || !token) {
        const errorCode = safeString(data.errorCode) || safeString(data.status) || 'unknown';
        const errorDesc = getErrorDescription(
          data,
          `دریافت توکن ناموفق بود (کد ${errorCode}).`,
        );

        paymentsLog.warn('[SEP] Token request failed', {
          statusCode: response.statusCode,
          status,
          errorCode,
          errorDesc,
          response: data,
        });

        return {
          success: false,
          paymentUrl: '',
          message: `خطای SEP (کد ${errorCode}): ${errorDesc}`,
          details: {
            statusCode: response.statusCode,
            errorCode,
            errorMessage: errorDesc,
            response: data,
          },
        };
      }

      const paymentUrl = `${SEP_PAYMENT_PAGE}?token=${encodeURIComponent(token)}`;

      console.log(`[SEP] Token received: ${token.substring(0, 8)}***`);
      console.log(`[SEP] Payment URL: ${paymentUrl}`);

      paymentsLog.info('[SEP] Token received', {
        token: `${token.substring(0, 8)}***`,
        paymentUrl,
      });

      return {
        success: true,
        paymentUrl,
        token,
        message: 'توکن SEP با موفقیت دریافت شد.',
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);

      console.log(`[SEP] Token request exception: ${errMsg}`);
      paymentsLog.error('[SEP] Token request exception', { error: errMsg });

      return {
        success: false,
        paymentUrl: '',
        message: `خطای ارتباط با SEP: ${errMsg}`,
      };
    }
  }

  // -------------------------------------------------------------------------
  // Verify payment
  // -------------------------------------------------------------------------

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    const refNum = safeString(input.authority);

    console.log(
      `[SEP] Verify request: RefNum=${refNum}, TerminalId=${this.config.terminalId}`,
    );

    paymentsLog.info('[SEP] Verify request', {
      endpoint: SEP_VERIFY_ENDPOINT,
      refNum,
      terminalId: this.config.terminalId,
    });

    if (!refNum) {
      return {
        success: false,
        message: 'RefNum برای تأیید تراکنش SEP الزامی است.',
      };
    }

    if (!this.config.terminalId?.trim()) {
      return {
        success: false,
        message: 'TerminalId SEP تنظیم نشده است.',
      };
    }

    const payload: Record<string, unknown> = {
      RefNum: refNum,
      TerminalNumber: Number(this.config.terminalId),
    };

    try {
      const response = await postJson(SEP_VERIFY_ENDPOINT, payload);

      console.log(
        `[SEP] Verify response: status=${response.statusCode}, contentType=${response.contentType}, durationMs=${response.durationMs}`,
      );
      console.log(`[SEP] Verify response body: ${truncate(response.data ?? response.body, 1200)}`);

      paymentsLog.info('[SEP] Verify response', {
        statusCode: response.statusCode,
        contentType: response.contentType,
        durationMs: response.durationMs,
        body: truncate(response.data ?? response.body, 1200),
      });

      if (!response.data || typeof response.data !== 'object') {
        return {
          success: false,
          message: 'خطای SEP: پاسخ JSON معتبر از سرویس Verify دریافت نشد.',
          rawResponse: response.body.substring(0, 1200),
        };
      }

      const data = response.data;
      const success = data.Success === true || data.success === true;
      const resultCode = safeString(data.ResultCode ?? data.resultCode);
      const resultDescription =
        safeString(data.ResultDescription ?? data.resultDescription) ||
        getErrorDescription(data, 'پاسخ Verify بدون توضیح دریافت شد.');

      const transactionDetail =
        data.TransactionDetail ?? data.transactionDetail ?? null;

      const verifiedAmount = Number(
        transactionDetail?.OrginalAmount ??
          transactionDetail?.OriginalAmount ??
          transactionDetail?.Amount ??
          transactionDetail?.amount ??
          0,
      );

      if (success && (resultCode === '' || resultCode === '0')) {
        const rrn =
          safeString(transactionDetail?.RRN ?? transactionDetail?.rrn) ||
          safeString(transactionDetail?.RefNum ?? transactionDetail?.refNum) ||
          refNum;

        const traceNo = safeString(
          transactionDetail?.StraceNo ??
            transactionDetail?.TraceNo ??
            transactionDetail?.traceNo,
        );

        console.log(
          `[SEP] Verify success: RefNum=${refNum}, RRN=${rrn}, TraceNo=${traceNo}, Amount=${verifiedAmount}`,
        );

        return {
          success: true,
          referenceNumber: rrn,
          gatewayTrackingCode: traceNo || rrn,
          statusCode: resultCode || '0',
          rawResponse: JSON.stringify(data).substring(0, 1500),
          message: verifiedAmount > 0
            ? `تراکنش SEP با موفقیت تأیید شد. مبلغ: ${verifiedAmount}`
            : 'تراکنش SEP با موفقیت تأیید شد.',
        };
      }

      return {
        success: false,
        statusCode: resultCode || 'unknown',
        rawResponse: JSON.stringify(data).substring(0, 1500),
        message: `خطای تأیید SEP${resultCode ? ` (کد ${resultCode})` : ''}: ${resultDescription}`,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);

      console.log(`[SEP] Verify exception: ${errMsg}`);
      paymentsLog.error('[SEP] Verify exception', { error: errMsg, refNum });

      return {
        success: false,
        message: `خطای ارتباط با SEP هنگام Verify: ${errMsg}`,
      };
    }
  }
}
