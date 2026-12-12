import { Response } from 'express';
import { sendSuccess } from '../../shared/api-response';
import { MerchantApiRequest } from './merchant-api.middleware';

export class MerchantApiController {
  me(req: MerchantApiRequest, res: Response): Response {
    const merchant = req.merchant!;
    return sendSuccess(res, 200, 'اطلاعات پذیرنده دریافت شد.', {
      merchant: {
        merchantId: merchant.merchantId,
        name: merchant.businessName,
      },
    });
  }
}

export const merchantApiController = new MerchantApiController();
