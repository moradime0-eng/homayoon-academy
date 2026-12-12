import { Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/api-response';
import { gatewayService } from './gateway.service';
import { GatewayModel, GatewayTerminalModel } from './gateway.model';
import { Types } from 'mongoose';

export class GatewaysController {
  async dashboard(req: Request, res: Response): Promise<Response> {
    const summary = await gatewayService.dashboardSummary();
    return sendSuccess(res, 200, 'خلاصه داشبورد دریافت شد.', summary);
  }

  async listAllTerminals(req: Request, res: Response): Promise<Response> {
    const gateways = await GatewayModel.find({ deletedAt: { $exists: false }, providerCode: { $ne: 'dummy' } })
      .select('code displayName providerCode environment status')
      .lean();
    const result: any[] = [];
    for (const gw of gateways) {
      const terminals = await GatewayTerminalModel.find({ gatewayId: String(gw._id), deletedAt: { $exists: false } })
        .select('terminalId terminalName status priority weight successRate responseTime psp acceptorId merchantId')
        .lean();
      for (const t of terminals) {
        result.push({ ...t, gatewayId: String(gw._id), gatewayName: gw.displayName, gatewayProvider: gw.providerCode, gatewayStatus: gw.status });
      }
    }
    return sendSuccess(res, 200, 'لیست پایانه‌ها دریافت شد.', { terminals: result });
  }

  async list(req: Request, res: Response): Promise<Response> {
    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 20);
    const sortBy = (req.query.sort as string) || 'priority';
    const sortDir = (req.query.sortDir as string) === 'desc' ? -1 : 1;
    const sort: any = { [sortBy]: sortDir };
    const result = await gatewayService.list(req.query, page, pageSize, sort);
    return sendSuccess(res, 200, 'فهرست درگاه‌ها دریافت شد.', result);
  }

  async get(req: Request, res: Response): Promise<Response> {
    const doc = await gatewayService.getById(String(req.params.id));
    if (!doc) return sendError(res, 404, 'درگاه یافت نشد.');
    return sendSuccess(res, 200, 'اطلاعات درگاه دریافت شد.', { gateway: doc });
  }

  async create(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const doc = await gatewayService.create(req.body, actorId);
      return sendSuccess(res, 201, 'درگاه ایجاد شد.', { gateway: doc });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای ایجاد درگاه.');
    }
  }

  async update(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const doc = await gatewayService.update(String(req.params.id), req.body, actorId);
      if (!doc) return sendError(res, 404, 'درگاه یافت نشد.');
      return sendSuccess(res, 200, 'درگاه بروزرسانی شد.', { gateway: doc });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای بروزرسانی درگاه.');
    }
  }

  async patchStatus(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const doc = await gatewayService.patchStatus(String(req.params.id), req.body.status, req.body.reason, actorId);
      if (!doc) return sendError(res, 404, 'درگاه یافت نشد.');
      return sendSuccess(res, 200, 'وضعیت درگاه بروزرسانی شد.', { gateway: doc });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای تغییر وضعیت درگاه.');
    }
  }

  async remove(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const doc = await gatewayService.softDelete(String(req.params.id), actorId);
    if (!doc) return sendError(res, 404, 'درگاه یافت نشد.');
    return sendSuccess(res, 200, 'درگاه حذف شد.', { gateway: doc });
  }

  async health(req: Request, res: Response): Promise<Response> {
    const snapshot = await gatewayService.health(String(req.params.id));
    if (!snapshot) return sendError(res, 404, 'درگاه یافت نشد.');
    return sendSuccess(res, 200, 'وضعیت سلامت دریافت شد.', snapshot);
  }

  private terminalError(err: unknown, res: Response): Response {
    const msg = (err as Error).message;
    if (msg === 'TERMINAL_ID_REQUIRED') return sendError(res, 422, 'شناسه پایانه الزامی است.');
    if (msg === 'MELLAT_USERNAME_REQUIRED') return sendError(res, 422, 'نام کاربری Mellat الزامی است.');
    if (msg === 'MELLAT_PASSWORD_REQUIRED') return sendError(res, 422, 'گذرواژه Mellat الزامی است.');
    if (msg.startsWith('TERMINAL_VALIDATION_FAILED:')) {
      const fields = msg.split(':')[1] || '';
      return sendError(res, 422, `خطا در ذخیره پایانه. فیلدهای نامعتبر: ${fields}`);
    }
    return sendError(res, 500, 'خطا در ایجاد پایانه.');
  }

  async analytics(req: Request, res: Response): Promise<Response> {
    const data = await gatewayService.analytics(String(req.params.id));
    if (!data) return sendError(res, 404, 'درگاه یافت نشد.');
    return sendSuccess(res, 200, 'تحلیل‌ها دریافت شد.', data);
  }

  async timeline(req: Request, res: Response): Promise<Response> {
    const doc = await gatewayService.getById(String(req.params.id));
    if (!doc) return sendError(res, 404, 'درگاه یافت نشد.');
    const timeline = [
      { type: 'created', title: 'درگاه ایجاد شد', at: (doc as any).createdAt?.toISOString?.() ?? new Date().toISOString(), actor: doc.createdBy?.toString?.() ?? 'system' },
      { type: 'updated', title: 'آخرین بروزرسانی', at: (doc as any).updatedAt?.toISOString?.() ?? new Date().toISOString(), actor: doc.updatedBy?.toString?.() ?? 'system' },
    ];
    return sendSuccess(res, 200, 'تاریخچه دریافت شد.', { timeline });
  }

  // Notes
  async listNotes(req: Request, res: Response): Promise<Response> {
    const list = await gatewayService.listNotes(String(req.params.id));
    return sendSuccess(res, 200, 'یادداشت‌ها دریافت شدند.', { notes: list });
  }

  async addNote(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const id = await gatewayService.addNote(String(req.params.id), { title: req.body.title, content: req.body.content, author: actorId });
    return sendSuccess(res, 201, 'یادداشت افزوده شد.', { id });
  }

  async updateNote(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    await gatewayService.updateNote(String(req.params.id), String(req.params.noteId), { title: req.body.title, content: req.body.content }, actorId);
    return sendSuccess(res, 200, 'یادداشت بروزرسانی شد.');
  }

  async removeNote(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    await gatewayService.removeNote(String(req.params.id), String(req.params.noteId), actorId);
    return sendSuccess(res, 200, 'یادداشت حذف شد.');
  }

  // Terminals
  async listTerminals(req: Request, res: Response): Promise<Response> {
    const terminals = await gatewayService.listTerminals(String(req.params.id));
    return sendSuccess(res, 200, 'پایانه‌ها دریافت شدند.', { terminals });
  }

  async addTerminal(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const terminal = await gatewayService.addTerminal(String(req.params.id), req.body, actorId);
      return sendSuccess(res, 201, 'پایانه ایجاد شد.', { terminal });
    } catch (err) {
      return this.terminalError(err, res);
    }
  }

  async updateTerminal(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const terminal = await gatewayService.updateTerminal(String(req.params.id), String(req.params.terminalId), req.body, actorId);
      if (!terminal) return sendError(res, 404, 'پایانه یافت نشد.');
      return sendSuccess(res, 200, 'پایانه بروزرسانی شد.', { terminal });
    } catch (err) {
      return this.terminalError(err, res);
    }
  }

  async removeTerminal(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const terminal = await gatewayService.removeTerminal(String(req.params.id), String(req.params.terminalId), actorId);
      if (!terminal) return sendError(res, 404, 'پایانه یافت نشد.');
      return sendSuccess(res, 200, 'پایانه حذف شد.');
    } catch (err) {
      return this.terminalError(err, res);
    }
  }

  // Routing rules
  async listRoutingRules(req: Request, res: Response): Promise<Response> {
    const rules = await gatewayService.listRoutingRules();
    return sendSuccess(res, 200, 'قوانین مسیریابی دریافت شدند.', { rules });
  }

  async createRoutingRule(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const rule = await gatewayService.createRoutingRule(req.body, actorId);
    return sendSuccess(res, 201, 'قانون مسیریابی ایجاد شد.', { rule });
  }

  async updateRoutingRule(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const rule = await gatewayService.updateRoutingRule(String(req.params.ruleId), req.body, actorId);
    if (!rule) return sendError(res, 404, 'قانون یافت نشد.');
    return sendSuccess(res, 200, 'قانون مسیریابی بروزرسانی شد.', { rule });
  }

  async removeRoutingRule(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const rule = await gatewayService.removeRoutingRule(String(req.params.ruleId), actorId);
    if (!rule) return sendError(res, 404, 'قانون یافت نشد.');
    return sendSuccess(res, 200, 'قانون مسیریابی حذف شد.');
  }

  // Settlement
  async getSettlement(req: Request, res: Response): Promise<Response> {
    const config = await gatewayService.getSettlement(String(req.params.id));
    if (!config) return sendError(res, 404, 'درگاه یافت نشد.');
    return sendSuccess(res, 200, 'تنظیمات تسویه دریافت شد.', config);
  }

  async testConnection(req: Request, res: Response): Promise<Response> {
    const result = await gatewayService.testConnection(String(req.params.id));
    if (result.success) {
      return sendSuccess(res, 200, result.message, result.details);
    }
    return sendError(res, 400, result.message);
  }

  async updateSettlement(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const config = await gatewayService.updateSettlement(String(req.params.id), req.body, actorId);
    if (!config) return sendError(res, 404, 'درگاه یافت نشد.');
    return sendSuccess(res, 200, 'تنظیمات تسویه بروزرسانی شد.', config);
  }
}

export const gatewaysController = new GatewaysController();
