import { MerchantModel } from '../merchants/merchant.model';
import { RoleModel } from '../roles/role.model';
import { MerchantCounterModel } from '../merchants/merchant-counter.model';
import crypto from 'crypto';
import argon2 from 'argon2';
import { UAParser } from 'ua-parser-js';
import { Types } from 'mongoose';
import { getConfig } from '../../platform/config/config';
import { auditService } from '../audit/audit.service';
import { UserDocument, UserModel } from '../users/user.model';
import { mailService } from '../mail/mail.service';
import { validatePasswordPolicy } from '../security/password-policy';
import { tokenService } from './token.service';
import { TokenPair, UserAgentInfo } from './auth.types';

export class AuthError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
  }
}

export interface LoginInput {
  identifier: string;
  password: string;
  totpCode?: string;
  context: UserAgentInfo;
}

export class AuthService {
  async login(input: LoginInput): Promise<{ user: UserDocument; tokens: TokenPair }> {
    const identifier = input.identifier.toLowerCase().trim();
    const user = await UserModel.findOne({
      $or: [{ email: identifier }, { username: identifier }, { mobile: input.identifier.trim() }],
    }).select('+passwordHash +refreshTokenHash +totpSecret');

    if (!user) {
      await auditService.record({ action: 'failed_login', ip: input.context.ip, userAgent: input.context.userAgent, success: false });
      throw new AuthError(401, 'نام کاربری یا رمز عبور اشتباه است.');
    }

    if (this.isLocked(user)) {
      await auditService.record({ action: 'account_lock', target: user._id as Types.ObjectId, ip: input.context.ip, userAgent: input.context.userAgent, success: false });
      throw new AuthError(423, 'حساب کاربری به صورت موقت قفل شده است.');
    }

    if (user.status !== 'active') {
      throw new AuthError(403, 'حساب کاربری فعال نیست.');
    }

    const passwordValid = await argon2.verify(user.passwordHash, input.password);
    if (!passwordValid) {
      await this.registerFailedLogin(user, input.context);
      throw new AuthError(401, 'نام کاربری یا رمز عبور اشتباه است.');
    }

    const cfg = getConfig();
    if (cfg.security.enableTotp && user.twoFactorEnabled && user.totpSecret) {
      const { totpProvider } = await import('../otp/otp.service.js');
      if (!input.totpCode || !totpProvider.verify(input.totpCode, user.totpSecret)) {
        await auditService.record({ action: 'security_event', actor: user._id as Types.ObjectId, target: user._id as Types.ObjectId, ip: input.context.ip, userAgent: input.context.userAgent, metadata: { reason: 'invalid_totp' }, success: false });
        throw new AuthError(401, 'کد امنیتی معتبر نیست.');
      }
    }

    const roleId = user.role.toString();
    const tokens = tokenService.signTokenPair({ sub: user.id, role: roleId });
    user.refreshTokenHash = await argon2.hash(tokens.refreshToken);
    user.failedLoginCount = 0;
    user.accountLockedUntil = undefined;
    user.lastLogin = new Date();
    user.lastLoginIp = input.context.ip;
    user.lastLoginBrowser = this.parseBrowser(input.context.userAgent);
    user.lastLoginDevice = this.parseDevice(input.context.userAgent);
    await user.save();

    await auditService.record({ action: 'login', actor: user._id as Types.ObjectId, target: user._id as Types.ObjectId, ip: input.context.ip, userAgent: input.context.userAgent, success: true });
    return { user, tokens };
  }

  async logout(userId: string, context: UserAgentInfo): Promise<void> {
    await UserModel.findByIdAndUpdate(userId, { $unset: { refreshTokenHash: 1 } });
    await auditService.record({ action: 'logout', actor: new Types.ObjectId(userId), target: new Types.ObjectId(userId), ip: context.ip, userAgent: context.userAgent, success: true });
  }

  async refresh(refreshToken: string, context: UserAgentInfo): Promise<TokenPair> {
    const payload = tokenService.verifyRefreshToken(refreshToken);
    const user = await UserModel.findById(payload.sub).select('+refreshTokenHash');
    if (!user || !user.refreshTokenHash || user.status !== 'active') {
      throw new AuthError(401, 'نشست معتبر نیست.');
    }

    const valid = await argon2.verify(user.refreshTokenHash, refreshToken);
    if (!valid) {
      await auditService.record({ action: 'security_event', actor: user._id as Types.ObjectId, target: user._id as Types.ObjectId, ip: context.ip, userAgent: context.userAgent, metadata: { reason: 'refresh_reuse_or_invalid' }, success: false });
      throw new AuthError(401, 'نشست معتبر نیست.');
    }

    const tokens = tokenService.signTokenPair({ sub: user.id, role: user.role.toString() });
    user.refreshTokenHash = await argon2.hash(tokens.refreshToken);
    await user.save();
    await auditService.record({ action: 'refresh_token', actor: user._id as Types.ObjectId, target: user._id as Types.ObjectId, ip: context.ip, userAgent: context.userAgent, success: true });
    return tokens;
  }

  async changePassword(userId: string, currentPassword: string, nextPassword: string, context: UserAgentInfo): Promise<void> {
    if (!validatePasswordPolicy(nextPassword)) {
      throw new AuthError(422, 'رمز عبور جدید با سیاست امنیتی مطابقت ندارد.');
    }

    const user = await UserModel.findById(userId).select('+passwordHash');
    if (!user) {
      throw new AuthError(404, 'کاربر یافت نشد.');
    }

    const valid = await argon2.verify(user.passwordHash, currentPassword);
    if (!valid) {
      throw new AuthError(401, 'رمز عبور فعلی اشتباه است.');
    }

    user.passwordHash = await argon2.hash(nextPassword);
    user.passwordChangedAt = new Date();
    user.refreshTokenHash = undefined;
    await user.save();
    await auditService.record({ action: 'password_change', actor: user._id as Types.ObjectId, target: user._id as Types.ObjectId, ip: context.ip, userAgent: context.userAgent, success: true });
  }

  async forgotPassword(identifier: string, context: UserAgentInfo): Promise<void> {
    const normalized = identifier.toLowerCase().trim();
    const user = await UserModel.findOne({ $or: [{ email: normalized }, { username: normalized }, { mobile: identifier.trim() }] }).select('+passwordResetTokenHash');
    if (!user) {
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = await argon2.hash(rawToken);
    const cfg = getConfig();
    user.passwordResetExpiresAt = new Date(Date.now() + cfg.security.passwordResetMinutes * 60 * 1000);
    await user.save();
    await mailService.send({ to: user.email, subject: 'بازیابی رمز عبور نیک‌پال', body: `کد بازیابی: ${rawToken}` });
    await auditService.record({ action: 'forgot_password', target: user._id as Types.ObjectId, ip: context.ip, userAgent: context.userAgent, success: true });
  }

  async resetPassword(identifier: string, token: string, nextPassword: string, context: UserAgentInfo): Promise<void> {
    if (!validatePasswordPolicy(nextPassword)) {
      throw new AuthError(422, 'رمز عبور جدید با سیاست امنیتی مطابقت ندارد.');
    }

    const normalized = identifier.toLowerCase().trim();
    const user = await UserModel.findOne({ $or: [{ email: normalized }, { username: normalized }, { mobile: identifier.trim() }] }).select('+passwordResetTokenHash +passwordHash');
    if (!user || !user.passwordResetTokenHash || !user.passwordResetExpiresAt || user.passwordResetExpiresAt < new Date()) {
      throw new AuthError(400, 'درخواست بازیابی معتبر نیست.');
    }

    const valid = await argon2.verify(user.passwordResetTokenHash, token);
    if (!valid) {
      throw new AuthError(400, 'درخواست بازیابی معتبر نیست.');
    }

    user.passwordHash = await argon2.hash(nextPassword);
    user.passwordChangedAt = new Date();
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.refreshTokenHash = undefined;
    await user.save();
    await auditService.record({ action: 'reset_password', target: user._id as Types.ObjectId, ip: context.ip, userAgent: context.userAgent, success: true });
  }

  async getMe(userId: string): Promise<UserDocument> {
    const user = await UserModel.findById(userId).populate('role');
    if (!user) {
      throw new AuthError(404, 'کاربر یافت نشد.');
    }
    return user;
  }

  private async registerFailedLogin(user: UserDocument, context: UserAgentInfo): Promise<void> {
    user.failedLoginCount += 1;
    const cfg = getConfig();
    if (user.failedLoginCount >= cfg.security.maxFailedLogins) {
      user.accountLockedUntil = new Date(Date.now() + cfg.security.accountLockMinutes * 60 * 1000);
      user.status = 'locked';
      await auditService.record({ action: 'account_lock', target: user._id as Types.ObjectId, ip: context.ip, userAgent: context.userAgent, success: true });
    }

    await user.save();
    await auditService.record({ action: 'failed_login', target: user._id as Types.ObjectId, ip: context.ip, userAgent: context.userAgent, success: false });
  }

  private isLocked(user: UserDocument): boolean {
    if (!user.accountLockedUntil) {
      return false;
    }

    if (user.accountLockedUntil <= new Date()) {
      user.status = 'active';
      user.accountLockedUntil = undefined;
      user.failedLoginCount = 0;
      void user.save();
      return false;
    }

    return true;
  }

  private parseBrowser(userAgent?: string): string | undefined {
    if (!userAgent) return undefined;
    const parser = new UAParser(userAgent);
    const browser = parser.getBrowser();
    return [browser.name, browser.version].filter(Boolean).join(' ');
  }

  private parseDevice(userAgent?: string): string | undefined {
    if (!userAgent) return undefined;
    const parser = new UAParser(userAgent);
    const device = parser.getDevice();
    return [device.vendor, device.model, device.type || 'desktop'].filter(Boolean).join(' ');
  }

  async merchantRegister(input: {
    businessName: string;
    ownerFullName: string;
    nationalId?: string;
    mobile: string;
    email?: string;
    username: string;
    password: string;
    context: UserAgentInfo;
  }): Promise<{ user: any; merchant: any }> {
      const normalizedUsername = input.username.trim().toLowerCase();

    // Check unique username
    const exists = await UserModel.exists({ username: normalizedUsername });
    if (exists) throw new AuthError(409, 'این نام کاربری قبلاً ثبت شده است.');

    // Check unique mobile
    const mobileExists = await UserModel.exists({ mobile: input.mobile.trim() });
    if (mobileExists) throw new AuthError(409, 'این شماره موبایل قبلاً ثبت شده است.');

    // Generate merchant code
    const cfg = getConfig();
    const counter = await MerchantCounterModel.findOneAndUpdate(
      { key: 'merchant_code' },
      { $inc: { seq: 1 }, $setOnInsert: { key: 'merchant_code' } },
      { upsert: true, new: true },
    );
    const pad = (n: number, w: number) => { const s = n.toString(); return s.length >= w ? s : '0'.repeat(w - s.length) + s; };
    const code = `${cfg.merchant.codePrefix}${pad(counter.seq, cfg.merchant.codePadLength)}`;
    const merchantId = new Types.ObjectId().toString();

    // Create merchant
    const merchant = await MerchantModel.create({
      merchantId,
      code,
      businessName: input.businessName.trim(),
      ownerFullName: input.ownerFullName.trim(),
      nationalId: input.nationalId?.trim(),
      mobile: input.mobile.trim(),
      email: input.email?.trim(),
      contactPerson: input.ownerFullName.trim(),
      status: 'pending',
      riskLevel: 'low',
      isActive: false,
      isSandboxEnabled: true,
      tags: [],
      metadata: { source: 'self-registration' },
      apiKeyCount: 0,
      webhookCount: 0,
      createdBy: new Types.ObjectId(),
    });

    // Ensure merchant role exists
    let merchantRole = await RoleModel.findOne({ key: 'merchant' });
    if (!merchantRole) {
      merchantRole = await RoleModel.create({
        key: 'merchant',
        name: 'Merchant',
        description: 'Merchant portal account',
        permissions: [],
        isSystem: true,
        isActive: true,
      });
    }

    // Create user account
    const user = await UserModel.create({
      fullName: input.ownerFullName.trim(),
      email: input.email?.trim(),
      mobile: input.mobile.trim(),
      username: normalizedUsername,
      passwordHash: await argon2.hash(input.password),
      merchantId,
      role: merchantRole._id,
      status: 'active',
      twoFactorEnabled: false,
      emailVerified: false,
      mobileVerified: false,
      failedLoginCount: 0,
    });

    // Audit
    await auditService.record({
      action: 'security_event',
      target: merchant._id as Types.ObjectId,
      ip: input.context.ip,
      userAgent: input.context.userAgent,
      metadata: { event: 'merchant_self_registered', username: normalizedUsername, businessName: input.businessName },
      success: true,
    });

    const safeUser: any = user.toObject ? user.toObject() : user;
    delete safeUser.passwordHash;
    delete safeUser.refreshTokenHash;

    return { user: safeUser, merchant: { _id: merchant._id, merchantId: merchant.merchantId, code: merchant.code, businessName: merchant.businessName, status: merchant.status } };
  }
}

export const authService = new AuthService();
