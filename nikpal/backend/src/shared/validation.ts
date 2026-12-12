import { NextFunction, Request, Response } from 'express';
import { validationResult, ValidationError } from 'express-validator';
import { sendError } from './api-response';
import { appLog } from '../platform/logging/logger';

const FIELD_LABELS: Record<string, string> = {
  name: 'نام درگاه',
  displayName: 'نام نمایشی',
  providerCode: 'کد ارائه‌دهنده',
  provider: 'ارائه‌دهنده',
  type: 'نوع درگاه',
  environment: 'محیط',
  status: 'وضعیت',
  priority: 'اولویت',
  weight: 'وزن',
  routingStrategy: 'استراتژی مسیریابی',
  supportedMethods: 'روش‌های پرداخت',
  supportedCurrencies: 'ارزها',
  settlementAccount: 'حساب تسویه',
  merchantAccount: 'حساب پذیرنده',
  apiEndpoint: 'نقطه پایانی API',
  verifyEndpoint: 'نقطه پایانی تایید',
  refundEndpoint: 'نقطه پایانی بازپرداخت',
  timeout: 'زمان انتظار',
  settlementDelay: 'تأخیر تسویه',
  dailyLimit: 'سقف روزانه',
  monthlyLimit: 'سقف ماهانه',
  maxTransaction: 'بیشترین مبلغ تراکنش',
  minTransaction: 'کمترین مبلغ تراکنش',
  feeModel: 'مدل کارمزد',
  notes: 'یادداشت‌ها',
  title: 'عنوان',
  content: 'محتوا',
  terminalId: 'شناسه پایانه',
  acceptorId: 'شناسه پذیرنده',
  merchantId: 'شناسه پذیرنده',
  bankTerminalCode: 'کد ترمینال بانک',
  psp: 'PSP',
  reason: 'دلیل',
  id: 'شناسه',
  ruleId: 'شناسه قانون مسیریابی',
  noteId: 'شناسه یادداشت',
};

function toReadableMessage(err: ValidationError): string {
  const label = FIELD_LABELS[(err as any).path] ?? (err as any).path ?? 'فیلد';
  const msg = (err as any).msg;
  if (msg && msg !== 'Invalid value') return msg;
  return `مقدار وارد شده برای «${label}» معتبر نیست.`;
}

export function validateRequest(req: Request, res: Response, next: NextFunction): void {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array();
    const decorated = errors.map((e) => ({ ...e, msg: toReadableMessage(e) }));
    const firstMsg = decorated[0]?.msg || 'داده‌های ارسالی معتبر نیستند.';
    appLog.warn('Validation failed', { path: req.path, body: req.body, errors: decorated });
    sendError(res, 422, firstMsg, decorated);
    return;
  }

  next();
}
