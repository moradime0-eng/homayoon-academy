import { Request, Response } from 'express';
import { sendSuccess } from '../../shared/api-response';
import { FeatureFlagModel } from './feature-flags.model';

export class FeatureFlagsController {
  async list(_req: Request, res: Response): Promise<Response> {
    const flags = await FeatureFlagModel.find().lean();
    return sendSuccess(res, 200, 'پرچم‌ها دریافت شد.', { flags });
  }

  async upsert(req: Request, res: Response): Promise<Response> {
    const { key, enabled, description } = req.body as { key: string; enabled: boolean; description?: string };
    const doc = await FeatureFlagModel.findOneAndUpdate({ key }, { $set: { enabled, description } }, { upsert: true, new: true });
    return sendSuccess(res, 200, 'پرچم ذخیره شد.', { flag: doc });
  }
}

export const featureFlagsController = new FeatureFlagsController();
