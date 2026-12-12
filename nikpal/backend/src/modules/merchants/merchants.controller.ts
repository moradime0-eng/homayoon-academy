import { Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/api-response';
import { merchantService } from './merchant.service';
import { MerchantModel } from './merchant.model';
import { Types } from 'mongoose';

export class MerchantsController {
  async list(req: Request, res: Response): Promise<Response> {
    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 20);
    const sortBy = (req.query.sortBy as string) || 'createdAt';
    const sortDir = (req.query.sortDir as string) === 'asc' ? 1 : -1;
    const sort: any = { [sortBy]: sortDir };

    const result = await merchantService.list(req.query, page, pageSize, sort);
    return sendSuccess(res, 200, 'فهرست پذیرندگان دریافت شد.', result);
  }

  async get(req: Request, res: Response): Promise<Response> {
    const doc = await merchantService.getById(String(req.params.id));
    if (!doc) return sendError(res, 404, 'پذیرنده یافت نشد.');
    return sendSuccess(res, 200, 'اطلاعات پذیرنده دریافت شد.', { merchant: doc });
  }

  async getAccount(req: Request, res: Response): Promise<Response> {
    const account = await merchantService.getMerchantAccount(String(req.params.merchantId || req.params.id));
    if (!account) return sendSuccess(res, 200, 'حساب پنل پذیرنده وجود ندارد.', { account: null });
    return sendSuccess(res, 200, 'حساب پنل پذیرنده دریافت شد.', { account: { _id: account._id, merchantId: account.merchantId, username: account.username, status: account.status, lastLogin: account.lastLogin, isActive: account.status === 'active' } });
  }

  async createAccount(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const account = await merchantService.createMerchantAccount(String(req.params.merchantId || req.params.id), req.body, actorId);
      return sendSuccess(res, 201, 'حساب کاربری پنل پذیرنده ایجاد شد.', { account });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای ایجاد حساب پنل پذیرنده.');
    }
  }

  async updateAccountPassword(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const result = await merchantService.changeMerchantAccountPassword(String(req.params.merchantId || req.params.id), req.body, actorId);
      return sendSuccess(res, 200, 'رمز عبور حساب پنل پذیرنده تغییر کرد.', result);
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای تغییر رمز عبور حساب پنل پذیرنده.');
    }
  }

  async toggleAccount(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const account = await merchantService.toggleMerchantAccount(String(req.params.merchantId || req.params.id), Boolean(req.body.isActive), actorId);
      return sendSuccess(res, 200, 'وضعیت حساب پنل پذیرنده بروزرسانی شد.', { account });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای تغییر وضعیت حساب پنل پذیرنده.');
    }
  }

  async create(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const doc = await merchantService.create(req.body, actorId);
      return sendSuccess(res, 201, 'پذیرنده ایجاد شد.', { merchant: doc });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای ایجاد پذیرنده.');
    }
  }

  async update(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const doc = await merchantService.update(String(req.params.id), req.body, actorId);
      if (!doc) return sendError(res, 404, 'پذیرنده یافت نشد.');
      return sendSuccess(res, 200, 'پذیرنده بروزرسانی شد.', { merchant: doc });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای بروزرسانی پذیرنده.');
    }
  }

  async generateApiCredentials(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const result = await merchantService.generateApiCredentials(String(req.params.id), actorId);
    if (!result) return sendError(res, 404, 'پذیرنده یافت نشد.');
    return sendSuccess(res, 201, 'کلید دسترسی API ایجاد شد.', result);
  }

  async patchStatus(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    try {
      const doc = await merchantService.patchStatus(String(req.params.id), req.body.status, req.body.reason, actorId);
      if (!doc) return sendError(res, 404, 'پذیرنده یافت نشد.');
      return sendSuccess(res, 200, 'وضعیت پذیرنده بروزرسانی شد.', { merchant: doc });
    } catch (error) {
      return sendError(res, 409, error instanceof Error ? error.message : 'خطای تغییر وضعیت پذیرنده.');
    }
  }

  async remove(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const doc = await merchantService.softDelete(String(req.params.id), actorId);
    if (!doc) return sendError(res, 404, 'پذیرنده یافت نشد.');
    return sendSuccess(res, 200, 'پذیرنده حذف شد.', { merchant: doc });
  }

  async listNotes(req: Request, res: Response): Promise<Response> {
    const list = await merchantService.listNotes(String(req.params.id));
    return sendSuccess(res, 200, 'یادداشت‌ها دریافت شدند.', { notes: list });
  }

  async addNote(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const id = await merchantService.addNote(String(req.params.id), { title: req.body.title, content: req.body.content, author: actorId });
    return sendSuccess(res, 201, 'یادداشت افزوده شد.', { id });
  }

  async updateNote(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    await merchantService.updateNote(String(req.params.id), String(req.params.noteId), { title: req.body.title, content: req.body.content }, actorId);
    return sendSuccess(res, 200, 'یادداشت بروزرسانی شد.');
  }

  async removeNote(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    await merchantService.removeNote(String(req.params.id), String(req.params.noteId), actorId);
    return sendSuccess(res, 200, 'یادداشت حذف شد.');
  }

  async timeline(req: Request, res: Response): Promise<Response> {
    const list = await merchantService.getTimeline(String(req.params.id));
    return sendSuccess(res, 200, 'خط زمانی پذیرنده دریافت شد.', { timeline: list });
  }

  async updateTerminalAssignment(req: Request, res: Response): Promise<Response> {
    const actorId = (req as any).user?.id as string | undefined;
    if (!actorId) return sendError(res, 401, 'احراز هویت لازم است.');
    const { assignedTerminals, terminalRoutingMode } = req.body;
    if (terminalRoutingMode && !['all', 'assigned'].includes(terminalRoutingMode)) {
      return sendError(res, 422, 'حالت مسیریابی نامعتبر است.');
    }
    if (assignedTerminals !== undefined && !Array.isArray(assignedTerminals)) {
      return sendError(res, 422, 'لیست پایانه‌ها باید آرایه باشد.');
    }
    const update: Record<string, any> = {};
    if (assignedTerminals !== undefined) update.assignedTerminals = assignedTerminals.map(String);
    if (terminalRoutingMode !== undefined) update.terminalRoutingMode = terminalRoutingMode;
    const merchant = await MerchantModel.findOneAndUpdate(
      { _id: req.params.id, deletedAt: { $exists: false } },
      { $set: update, updatedBy: new (require('mongoose').Types.ObjectId)(actorId) },
      { new: true }
    ).lean();
    if (!merchant) return sendError(res, 404, 'پذیرنده یافت نشد.');
    return sendSuccess(res, 200, 'پایانه‌های اختصاصی بروزرسانی شد.', {
      assignedTerminals: merchant.assignedTerminals ?? [],
      terminalRoutingMode: merchant.terminalRoutingMode ?? 'all',
    });
  }
}

export const merchantsController = new MerchantsController();
