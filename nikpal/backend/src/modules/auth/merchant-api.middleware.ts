import { NextFunction, Response } from 'express';
import { MerchantModel, MerchantAttrs } from '../merchants/merchant.model';
import { sendError } from '../../shared/api-response';
import { paymentsLog } from '../../platform/logging/logger';
import { Request } from 'express';

export interface MerchantApiRequest extends Request {
  merchant?: MerchantAttrs & { _id: unknown };
}

export async function merchantApiKeyGuard(req: MerchantApiRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  const apiKey = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!apiKey) {
    sendError(res, 401, 'کلید API الزامی است.');
    return;
  }

  try {
    const merchant = await MerchantModel.findOne({
      apiKey,
      apiKeyActive: true,
      deletedAt: { $exists: false },
    }).lean();

    if (!merchant) {
      paymentsLog.warn('Invalid merchant API key attempt');
      sendError(res, 401, 'کلید API معتبر نیست.');
      return;
    }

    await MerchantModel.updateOne({ _id: merchant._id }, { $set: { apiKeyLastUsedAt: new Date() } });
    merchant.apiKeyLastUsedAt = new Date();
    req.merchant = merchant;
    next();
  } catch (error) {
    paymentsLog.error('Merchant API key authentication failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    sendError(res, 401, 'کلید API معتبر نیست.');
  }
}
