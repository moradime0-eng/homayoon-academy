export type ProviderErrorCategory =
  | 'PROVIDER_ERROR'
  | 'NETWORK_ERROR'
  | 'SOAP_ERROR'
  | 'APPLICATION_ERROR'
  | 'VALIDATION_ERROR';

export interface ProviderError {
  category: ProviderErrorCategory;
  code?: string;
  message: string;
  timestamp: string;
  durationMs: number;
}

export interface ProviderCommunicationLog {
  provider: string;
  method: string;
  endpoint: string;
  soapAction?: string;
  timestamp: string;
  durationMs: number;
  httpStatus?: number;
  providerStatusCode?: string;
  providerMessage?: string;
  request?: Record<string, unknown>;
  parsedResponse?: Record<string, unknown>;
  rawResponse?: string;
  errorType?: string;
  errorMessage?: string;
  errorCategory?: ProviderErrorCategory;
  providerError?: ProviderError;
}

const SENSITIVE_KEYS = [
  'password',
  'userPassword',
  'apiKey',
  'secret',
  'token',
  'authorization',
  'auth',
  'cardNumber',
  'cardnumber',
  'pan',
  'cvv',
  'cvc',
  'pin',
  'accessToken',
  'refreshToken',
  'privateKey',
  'sessionKey',
  'signature'
];

const MELLAT_RESULT_MESSAGES: Record<string, string> = {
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

function normalizeKey(key: string): string {
  return key.toLowerCase();
}

function isSensitiveKey(key: string): boolean {
  const normalized = normalizeKey(key);
  return SENSITIVE_KEYS.some((candidate) => normalized.includes(candidate.toLowerCase()));
}

function maskStringValue(value: string): string {
  return value && value.trim() ? '********' : value;
}

function maskSensitiveText(value: string): string {
  return value.replace(
    /(<(?:password|userPassword|apiKey|secret|token|authorization|cardNumber|pan|cvv|cvc|pin|privateKey|sessionKey|signature)\b[^>]*>)[\s\S]*?(<\/[^>]+>)/gi,
    '$1********$2',
  );
}

export function maskSensitiveData<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveData(item)) as T;
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      result[key] = isSensitiveKey(key) ? maskStringValue(String(entry ?? '')) : maskSensitiveData(entry);
    }
    return result as T;
  }
  if (typeof value === 'string' && value.trim()) {
    return value as T;
  }
  return value;
}

function extractTag(xml: string, tag: string): string | null {
  const re = new RegExp(`<[^>]*\\b${tag}\\b[^>]*>([\\s\\S]*?)</[^>]*\\b${tag}\\b[^>]*>`, 'i');
  const match = xml.match(re);
  return match ? match[1].trim() : null;
}

export function extractSoapProviderCode(rawResponse: string | undefined): {
  providerCode: string;
  providerMessage?: string;
  rawResponse: string;
  parsedResponse?: Record<string, unknown>;
} {
  const xml = maskSensitiveText(String(rawResponse ?? ''));
  const providerReturn = extractTag(xml, 'return') ?? '';
  const rawValue = providerReturn.trim();
  const providerCode = rawValue.includes(',') ? rawValue.split(',')[0].trim() : rawValue.trim();
  const providerMessage = providerCode ? MELLAT_RESULT_MESSAGES[providerCode] ?? 'کد پاسخ نامشخص.' : undefined;
  const parsedResponse = providerCode ? { providerCode, providerMessage, rawResponse: providerReturn } : undefined;

  return {
    providerCode,
    providerMessage,
    rawResponse: xml,
    parsedResponse,
  };
}

export function classifyProviderError(params: {
  providerCode?: string;
  providerMessage?: string;
  error?: Error | string | null;
  httpStatus?: number;
  rawResponse?: string;
}): ProviderErrorCategory | undefined {
  const errorText = `${params.error instanceof Error ? params.error.message : params.error ?? ''} ${params.rawResponse ?? ''}`.toLowerCase();
  if (/timeout|timed out|etimedout|econn|network|socket/.test(errorText)) return 'NETWORK_ERROR';
  if (/soap:fault|soap fault|<fault(code|string|actor|detail)?\b/.test(errorText)) return 'SOAP_ERROR';
  if (params.httpStatus !== undefined && (params.httpStatus < 200 || params.httpStatus >= 300)) return 'APPLICATION_ERROR';
  if (params.providerCode || params.providerMessage) return 'PROVIDER_ERROR';
  if (/validation|invalid|required|missing/.test(errorText)) return 'VALIDATION_ERROR';
  return params.error ? 'APPLICATION_ERROR' : undefined;
}

export function createProviderCommunicationLog(params: {
  provider: string;
  method: string;
  endpoint: string;
  soapAction?: string;
  startedAt?: Date | number;
  durationMs?: number;
  httpStatus?: number;
  request?: Record<string, unknown>;
  requestBody?: string;
  rawResponse?: string;
  error?: Error | string | null;
  errorCategory?: ProviderErrorCategory;
}): ProviderCommunicationLog {
  const startedAt = params.startedAt ? new Date(params.startedAt) : new Date();
  const durationMs = params.durationMs ?? Math.max(0, Date.now() - startedAt.getTime());
  const extracted = extractSoapProviderCode(params.rawResponse);
  const safeRequest = params.request ? maskSensitiveData(params.request) : undefined;
  const safeRequestBody = params.requestBody ? maskSensitiveText(params.requestBody) : undefined;
  const timestamp = new Date().toISOString();
  const errorCategory = params.errorCategory ?? classifyProviderError({
    providerCode: extracted.providerCode,
    providerMessage: extracted.providerMessage,
    error: params.error,
    httpStatus: params.httpStatus,
    rawResponse: params.rawResponse,
  });
  const errorMessage = params.error ? (params.error instanceof Error ? params.error.message : String(params.error)) : extracted.providerMessage;

  return {
    provider: params.provider,
    method: params.method,
    endpoint: params.endpoint,
    soapAction: params.soapAction,
    timestamp,
    durationMs,
    httpStatus: params.httpStatus,
    providerStatusCode: extracted.providerCode || undefined,
    providerMessage: extracted.providerMessage || undefined,
    request: safeRequest,
    parsedResponse: extracted.parsedResponse,
    rawResponse: extracted.rawResponse || undefined,
    errorType: errorCategory,
    errorMessage: errorMessage || undefined,
    errorCategory,
    providerError: errorCategory ? {
      category: errorCategory,
      code: extracted.providerCode || undefined,
      message: errorMessage || extracted.providerMessage || 'خطای ارائه‌دهنده.',
      timestamp,
      durationMs,
    } : undefined,
  };
}
