import argon2 from 'argon2';
import { Types } from 'mongoose';
import { auditService } from '../audit/audit.service';
import { RoleModel } from '../roles/role.model';
import { UserModel } from '../users/user.model';
import { validatePasswordPolicy } from '../security/password-policy';
import { AuthError } from './auth.service';
import { UserAgentInfo } from './auth.types';
import { BootstrapStateModel } from './bootstrap-state.model';

export interface InitialSetupInput {
  fullName: string;
  email: string;
  mobile: string;
  username: string;
  password: string;
  passwordConfirmation: string;
  context: UserAgentInfo;
}

export class BootstrapService {
  async isInitialized(): Promise<boolean> {
    const role = await RoleModel.findOne({ key: 'super_admin' });
    if (!role) {
      return false;
    }

    return Boolean(await UserModel.exists({ role: role._id }));
  }

  async createInitialSuperAdmin(input: InitialSetupInput): Promise<void> {
    if (input.password !== input.passwordConfirmation) {
      throw new AuthError(422, 'تکرار رمز عبور با رمز عبور مطابقت ندارد.');
    }

    if (!validatePasswordPolicy(input.password)) {
      throw new AuthError(422, 'رمز عبور با سیاست امنیتی مطابقت ندارد.');
    }

    const alreadyInitialized = await this.isInitialized();
    if (alreadyInitialized) {
      throw new AuthError(409, 'راه‌اندازی اولیه قبلاً انجام شده است.');
    }

    // Acquire a lightweight lock without relying on findOneAndUpdate return typing
    const now = new Date();
    await BootstrapStateModel.updateOne(
      { key: 'initial_setup', initialized: false, $or: [{ lockedAt: { $exists: false } }, { lockedAt: { $lt: new Date(now.getTime() - 10_000) } }] },
      { $setOnInsert: { key: 'initial_setup', initialized: false }, $set: { lockedAt: now } },
      { upsert: true },
    ).exec();

    const state = await BootstrapStateModel.findOne({ key: 'initial_setup' }).lean().exec();
    if (!state || state.initialized) {
      throw new AuthError(409, 'راه‌اندازی اولیه قبلاً انجام شده است.');
    }
    if (state.lockedAt && state.lockedAt > new Date(now.getTime() - 10_000)) {
      // Lock is fresh (held by this or another process); proceed for this process
    }

    try {
      const superAdminRole = await this.ensureSuperAdminRole();
      const existingSuperAdmin = await UserModel.findOne({ role: superAdminRole._id });
      if (existingSuperAdmin) {
        await BootstrapStateModel.updateOne({ key: 'initial_setup' }, { initialized: true, initializedAt: new Date(), $unset: { lockedAt: 1 } });
        throw new AuthError(409, 'راه‌اندازی اولیه قبلاً انجام شده است.');
      }

      const duplicate = await UserModel.findOne({
        $or: [
          { email: input.email.toLowerCase().trim() },
          { username: input.username.toLowerCase().trim() },
          { mobile: input.mobile.trim() },
        ],
      });

      if (duplicate) {
        throw new AuthError(409, 'کاربری با این مشخصات وجود دارد.');
      }

      const user = await UserModel.create({
        fullName: input.fullName.trim(),
        email: input.email.toLowerCase().trim(),
        mobile: input.mobile.trim(),
        username: input.username.toLowerCase().trim(),
        passwordHash: await argon2.hash(input.password),
        role: superAdminRole._id,
        status: 'active',
        emailVerified: true,
        mobileVerified: true,
        twoFactorEnabled: false,
        failedLoginCount: 0,
        passwordChangedAt: new Date(),
      });

      await BootstrapStateModel.updateOne({ key: 'initial_setup' }, { initialized: true, initializedAt: new Date(), $unset: { lockedAt: 1 } });
      await auditService.record({
        action: 'security_event',
        actor: user._id as Types.ObjectId,
        target: user._id as Types.ObjectId,
        ip: input.context.ip,
        userAgent: input.context.userAgent,
        metadata: { event: 'initial_super_admin_created' },
        success: true,
      });
    } catch (error) {
      if (!(error instanceof AuthError && error.statusCode === 409)) {
        await BootstrapStateModel.updateOne({ key: 'initial_setup', initialized: false }, { $unset: { lockedAt: 1 } });
      }
      throw error;
    }
  }

  private async ensureSuperAdminRole() {
    const existing = await RoleModel.findOne({ key: 'super_admin' });
    if (existing) {
      return existing;
    }

    const role = await RoleModel.create({
      key: 'super_admin',
      name: 'Super Admin',
      description: 'Initial system owner with full administrative authority.',
      permissions: [],
      isSystem: true,
      isActive: true,
    });

    return role;
  }
}

export const bootstrapService = new BootstrapService();
