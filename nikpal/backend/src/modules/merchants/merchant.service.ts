import { Types } from 'mongoose';
import { MerchantModel, MerchantDocument, MerchantStatus } from './merchant.model';
import { getConfig } from '../../platform/config/config';
import { auditService } from '../audit/audit.service';
import { MerchantCounterModel } from './merchant-counter.model';
import { RoleModel } from '../roles/role.model';
import { UserModel } from '../users/user.model';
import crypto from 'crypto';
import argon2 from 'argon2';

function pad(n: number, width: number): string {
  const s = n.toString();
  return s.length >= width ? s : '0'.repeat(width - s.length) + s;
}

export class MerchantService {
  private async generateApiKey(): Promise<string> {
    for (;;) {
      const apiKey = `nkp_${crypto.randomBytes(24).toString('base64url')}`;
      if (!(await MerchantModel.exists({ apiKey }))) return apiKey;
    }
  }

  private async generateCode(): Promise<string> {
    const cfg = getConfig();
    const counter = await MerchantCounterModel.findOneAndUpdate(
      { key: 'merchant_code' },
      { $inc: { seq: 1 }, $setOnInsert: { key: 'merchant_code' } },
      { upsert: true, new: true },
    );
    const code = `${cfg.merchant.codePrefix}${pad(counter.seq, cfg.merchant.codePadLength)}`;
    return code;
  }

  async list(filter: any, page = 1, pageSize = 20, sort: any = { createdAt: -1 }) {
    const query: any = { deletedAt: { $exists: false } };
    if (filter.q) query.$or = [{ businessName: { $regex: filter.q, $options: 'i' } }, { code: { $regex: filter.q, $options: 'i' } }, { contactPerson: { $regex: filter.q, $options: 'i' } }];
    if (filter.code) query.code = filter.code;
    if (filter.status) query.status = filter.status;
    if (filter.riskLevel) query.riskLevel = filter.riskLevel;
    if (filter.tags) query.tags = { $in: Array.isArray(filter.tags) ? filter.tags : String(filter.tags).split(',').map((t) => t.trim()).filter(Boolean) };
    if (filter.createdBy) query.createdBy = new Types.ObjectId(filter.createdBy);
    if (filter.from || filter.to) query.createdAt = { ...(filter.from ? { $gte: new Date(filter.from) } : {}), ...(filter.to ? { $lte: new Date(filter.to) } : {}) };

    const [items, total] = await Promise.all([
      MerchantModel.find(query).sort(sort).skip((page - 1) * pageSize).limit(pageSize).lean(),
      MerchantModel.countDocuments(query),
    ]);

    return { items, total, page, pageSize };
  }

  async getById(id: string): Promise<MerchantDocument | null> {
    return MerchantModel.findOne({ _id: id, deletedAt: { $exists: false } });
  }

  private async resolveMerchant(id: string) {
    // Try by _id first, then fall back to merchantId (custom field)
    let merchant = await MerchantModel.findOne({ _id: id, deletedAt: { $exists: false } });
    if (!merchant) {
      merchant = await MerchantModel.findOne({ merchantId: id, deletedAt: { $exists: false } });
    }
    return merchant;
  }

  async getMerchantAccount(id: string): Promise<any | null> {
    const merchant = await this.resolveMerchant(id);
    if (!merchant) return null;
    return UserModel.findOne({ merchantId: merchant.merchantId }).populate('role').lean();
  }

  async createMerchantAccount(id: string, input: { username: string; password: string; confirmPassword: string }, actorId: string) {
    const merchant = await this.resolveMerchant(id);
    if (!merchant) throw new Error('پذیرنده یافت نشد.');
    if (!input.username || input.username.trim().length < 3) throw new Error('نام کاربری باید حداقل ۳ کاراکتر باشد.');
    if (input.password !== input.confirmPassword) throw new Error('تأیید رمز عبور مطابقت ندارد.');
    if (input.password.length < 8) throw new Error('رمز عبور باید حداقل ۸ کاراکتر باشد.');

    const normalizedUsername = input.username.trim().toLowerCase();
    const exists = await UserModel.exists({ username: normalizedUsername });
    if (exists) throw new Error('این نام کاربری قبلاً ثبت شده است.');

    let merchantRole = await RoleModel.findOne({ key: 'merchant' });
    if (!merchantRole) {
      merchantRole = await RoleModel.create({
        key: 'merchant',
        name: 'Merchant',
        description: 'Merchant portal account with access to own transactions and settlements.',
        permissions: [],
        isSystem: true,
        isActive: true,
      });
    }

    const user = await UserModel.create({
      fullName: merchant.ownerFullName || merchant.businessName,
      email: merchant.email,
      mobile: merchant.mobile,
      username: normalizedUsername,
      passwordHash: await argon2.hash(input.password),
      merchantId: merchant.merchantId,
      role: merchantRole._id,
      status: 'active',
      twoFactorEnabled: false,
      emailVerified: true,
      mobileVerified: true,
      failedLoginCount: 0,
      lastLogin: undefined,
    });

    await auditService.record({
      action: 'security_event',
      actor: new Types.ObjectId(actorId),
      target: merchant._id as Types.ObjectId,
      metadata: { event: 'merchant_account_created', username: normalizedUsername },
      success: true,
    });

    const safeUser: any = user.toObject ? user.toObject() : user;
    delete safeUser.passwordHash;
    delete safeUser.refreshTokenHash;
    return safeUser;
  }

  async changeMerchantAccountPassword(id: string, input: { password: string; confirmPassword: string }, actorId: string) {
    const merchant = await this.resolveMerchant(id);
    if (!merchant) throw new Error('پذیرنده یافت نشد.');
    const user = await UserModel.findOne({ merchantId: merchant.merchantId }).select('+passwordHash');
    if (!user) throw new Error('حساب کاربری پنل پذیرنده یافت نشد.');
    if (input.password !== input.confirmPassword) throw new Error('تأیید رمز عبور مطابقت ندارد.');
    if (input.password.length < 8) throw new Error('رمز عبور باید حداقل ۸ کاراکتر باشد.');

    user.passwordHash = await argon2.hash(input.password);
    user.refreshTokenHash = undefined;
    user.passwordChangedAt = new Date();
    await user.save();

    await auditService.record({
      action: 'security_event',
      actor: new Types.ObjectId(actorId),
      target: user._id as Types.ObjectId,
      metadata: { event: 'merchant_password_changed' },
      success: true,
    });

    return { success: true };
  }

  async toggleMerchantAccount(id: string, isActive: boolean, actorId: string) {
    const merchant = await this.resolveMerchant(id);
    if (!merchant) throw new Error('پذیرنده یافت نشد.');
    const user = await UserModel.findOne({ merchantId: merchant.merchantId });
    if (!user) throw new Error('حساب کاربری پنل پذیرنده یافت نشد.');

    user.status = isActive ? 'active' : 'inactive';
    await user.save();

    await auditService.record({
      action: 'security_event',
      actor: new Types.ObjectId(actorId),
      target: user._id as Types.ObjectId,
      metadata: { event: 'merchant_account_status_changed', isActive },
      success: true,
    });

    const safeUser: any = user.toObject ? user.toObject() : user;
    delete safeUser.passwordHash;
    delete safeUser.refreshTokenHash;
    return safeUser;
  }

  async create(data: any, actorId: string) {
    await this.ensureUnique(data);
    const code = await this.generateCode();
    const doc = await MerchantModel.create({
      merchantId: new Types.ObjectId().toString(),
      code,
      businessName: data.businessName,
      legalName: data.legalName,
      ownerFullName: data.ownerFullName || data.contactPerson,
      nationalId: data.nationalId,
      registrationNumber: data.registrationNumber,
      economicCode: data.economicCode,
      contactPerson: data.contactPerson,
      mobile: data.mobile,
      email: data.email,
      website: data.website,
      description: data.description,
      status: 'pending',
      riskLevel: data.riskLevel || 'low',
      isSandboxEnabled: Boolean(data.isSandboxEnabled),
      isActive: false,
      tags: data.tags || [],
      metadata: data.metadata || {},
      apiKeyCount: 0,
      webhookCount: 0,
      createdBy: new Types.ObjectId(actorId),
    });

    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: doc._id as Types.ObjectId, metadata: { event: 'merchant_created', code }, success: true });
    return doc;
  }

  async generateApiCredentials(id: string, actorId: string) {
    const merchant = await MerchantModel.findOne({ _id: id, deletedAt: { $exists: false } });
    if (!merchant) return null;

    const apiKey = await this.generateApiKey();
    const apiSecret = crypto.randomBytes(32).toString('base64url');
    merchant.apiKey = apiKey;
    merchant.apiSecretHash = await argon2.hash(apiSecret);
    merchant.apiKeyCreatedAt = new Date();
    merchant.apiKeyLastUsedAt = undefined;
    merchant.apiKeyActive = true;
    merchant.apiKeyCount = (merchant.apiKeyCount || 0) + 1;
    merchant.updatedBy = new Types.ObjectId(actorId);
    await merchant.save();

    await auditService.record({
      action: 'security_event',
      actor: new Types.ObjectId(actorId),
      target: merchant._id as Types.ObjectId,
      metadata: { event: 'merchant_api_credentials_generated', apiKey },
      success: true,
    });

    return {
      merchant: {
        _id: merchant._id,
        merchantId: merchant.merchantId,
        businessName: merchant.businessName,
        apiKey: merchant.apiKey,
        apiKeyCreatedAt: merchant.apiKeyCreatedAt,
        apiKeyLastUsedAt: merchant.apiKeyLastUsedAt,
        apiKeyActive: merchant.apiKeyActive,
        apiKeyCount: merchant.apiKeyCount,
      },
      apiSecret,
    };
  }

  async update(id: string, data: any, actorId: string) {
    const before = await MerchantModel.findOne({ _id: id, deletedAt: { $exists: false } });
    if (!before) return null;
    await this.ensureUnique(data, id);
    delete data.code;
    delete data.merchantId;
    delete data.apiKey;
    delete data.apiSecretHash;
    delete data.apiKeyCreatedAt;
    delete data.apiKeyLastUsedAt;
    delete data.apiKeyActive;
    delete data.apiKeyCount;
    const updated = await MerchantModel.findByIdAndUpdate(id, { $set: { ...data, updatedBy: new Types.ObjectId(actorId) } }, { new: true });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'merchant_updated' }, success: true });
    return updated;
  }

  async patchStatus(id: string, status: MerchantStatus, reason: string | undefined, actorId: string) {
    const current = await MerchantModel.findOne({ _id: id, deletedAt: { $exists: false } });
    if (!current) return null;
    if (current.status === 'archived' && status === 'active') {
      throw new Error('پذیرنده آرشیو شده نمی‌تواند مستقیم فعال شود.');
    }
    if (current.status === 'rejected' && status === 'active') {
      throw new Error('پذیرنده رد شده برای فعال‌سازی نیاز به بازبینی دستی دارد.');
    }
    const updated = await MerchantModel.findByIdAndUpdate(id, { $set: { status, isActive: status === 'active', updatedBy: new Types.ObjectId(actorId) } }, { new: true });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'merchant_status_changed', status, reason }, success: true });
    return updated;
  }

  async softDelete(id: string, actorId: string) {
    const updated = await MerchantModel.findOneAndUpdate({ _id: id, deletedAt: { $exists: false } }, { $set: { deletedAt: new Date(), isActive: false, updatedBy: new Types.ObjectId(actorId) } }, { new: true });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'merchant_deleted' }, success: true });
    return updated;
  }

  async listNotes(id: string) {
    const doc = await MerchantModel.findOne({ _id: id, deletedAt: { $exists: false } }, { notes: 1 });
    return doc?.notes?.filter((n) => !n.deleted) ?? [];
  }

  async addNote(id: string, note: { title: string; content: string; author: string }) {
    const _id = new Types.ObjectId();
    await MerchantModel.findByIdAndUpdate(id, { $push: { notes: { _id, title: note.title, content: note.content, author: new Types.ObjectId(note.author) } } });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(note.author), target: new Types.ObjectId(id), metadata: { event: 'merchant_note_added' }, success: true });
    return _id.toString();
  }

  async updateNote(id: string, noteId: string, changes: { title?: string; content?: string }, actorId: string) {
    await MerchantModel.updateOne({ _id: id, 'notes._id': noteId }, { $set: { 'notes.$.title': changes.title, 'notes.$.content': changes.content } });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'merchant_note_updated' }, success: true });
  }

  async removeNote(id: string, noteId: string, actorId: string) {
    await MerchantModel.updateOne({ _id: id, 'notes._id': noteId }, { $set: { 'notes.$.deleted': true } });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'merchant_note_deleted' }, success: true });
  }

  async getTimeline(id: string) {
    const logs = await auditService.query({ target: new Types.ObjectId(id), limit: 50 });
    const eventLabels: Record<string, string> = {
      merchant_created: 'ایجاد پذیرنده',
      merchant_updated: 'بروزرسانی اطلاعات',
      merchant_status_changed: 'تغییر وضعیت',
      merchant_deleted: 'حذف پذیرنده',
      merchant_note_added: 'افزودن یادداشت',
      merchant_note_updated: 'بروزرسانی یادداشت',
      merchant_note_deleted: 'حذف یادداشت',
    };
    return logs.map((log) => ({
      type: (log.metadata as any)?.event ?? log.action,
      title: eventLabels[(log.metadata as any)?.event] ?? log.action,
      at: (log as any).createdAt,
      actor: String(log.actor ?? 'system'),
      metadata: log.metadata,
    }));
  }

  private async ensureUnique(data: any, excludeId?: string): Promise<void> {
    const cfg = getConfig();
    const base: any = excludeId ? { _id: { $ne: new Types.ObjectId(excludeId) }, deletedAt: { $exists: false } } : { deletedAt: { $exists: false } };
    if (data.nationalId && await MerchantModel.exists({ ...base, nationalId: data.nationalId })) {
      throw new Error('شناسه ملی تکراری است.');
    }
    if (!cfg.merchant.allowDuplicateEmail && data.email && await MerchantModel.exists({ ...base, email: data.email })) {
      throw new Error('ایمیل پذیرنده تکراری است.');
    }
    if (data.businessName && await MerchantModel.exists({ ...base, businessName: data.businessName })) {
      throw new Error('نام کسب و کار تکراری است.');
    }
  }
}

export const merchantService = new MerchantService();
