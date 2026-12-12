import { Request, Response } from 'express';
import { sendSuccess } from '../../shared/api-response';
import { bootstrapService } from './bootstrap.service';

function context(req: Request) {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}

export class BootstrapController {
  async status(_req: Request, res: Response): Promise<Response> {
    const initialized = await bootstrapService.isInitialized();
    return sendSuccess(res, 200, 'وضعیت راه‌اندازی دریافت شد.', { initialized, setupRequired: !initialized });
  }

  async create(req: Request, res: Response): Promise<Response> {
    await bootstrapService.createInitialSuperAdmin({
      fullName: req.body.fullName,
      email: req.body.email,
      mobile: req.body.mobile,
      username: req.body.username,
      password: req.body.password,
      passwordConfirmation: req.body.passwordConfirmation,
      context: context(req),
    });

    return sendSuccess(res, 201, 'مدیر ارشد اولیه با موفقیت ایجاد شد.');
  }
}

export const bootstrapController = new BootstrapController();
