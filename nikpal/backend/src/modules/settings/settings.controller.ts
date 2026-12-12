import { Request, Response } from 'express';
import { sendSuccess } from '../../shared/api-response';
import { SettingsModel } from './settings.model';
import { scheduler } from '../../platform/scheduler/scheduler';

export class SettingsController {
  async get(_req: Request, res: Response): Promise<Response> {
    let doc = await SettingsModel.findOne();
    if (!doc) {
      doc = await SettingsModel.create({});
    }
    return sendSuccess(res, 200, 'تنظیمات دریافت شد.', { settings: doc });
  }

  async upsert(req: Request, res: Response): Promise<Response> {
    const update = req.body;
    const doc = await SettingsModel.findOneAndUpdate({}, { $set: update }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });

    // If settlementHour changed, reschedule the settlement job
    if (update.settlementHour && doc) {
      const [h, m] = doc.settlementHour.split(':');
      const schedule = `${m} ${h} * * *`;
      scheduler.reschedule('prepare_daily_settlements', schedule);
    }

    return sendSuccess(res, 200, 'تنظیمات ذخیره شد.', { settings: doc });
  }
}

export const settingsController = new SettingsController();
