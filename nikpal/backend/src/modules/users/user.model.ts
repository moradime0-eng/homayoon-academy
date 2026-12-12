import { Schema, model, Types, HydratedDocument } from 'mongoose';

export type UserStatus = 'active' | 'inactive' | 'locked' | 'suspended';

export interface UserAttrs {
  fullName: string;
  email: string;
  mobile: string;
  username: string;
  merchantId?: string;
  passwordHash: string;
  role: Types.ObjectId;
  status: UserStatus;
  avatar?: string;
  twoFactorEnabled: boolean;
  totpSecret?: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  lastLogin?: Date;
  lastLoginIp?: string;
  lastLoginDevice?: string;
  lastLoginBrowser?: string;
  failedLoginCount: number;
  accountLockedUntil?: Date;
  refreshTokenHash?: string;
  passwordChangedAt?: Date;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  emailVerificationTokenHash?: string;
  mobileVerificationTokenHash?: string;
}

export type UserDocument = HydratedDocument<UserAttrs>;

const userSchema = new Schema<UserAttrs>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    mobile: { type: String, required: true, trim: true, unique: true },
    username: { type: String, required: true, trim: true, lowercase: true, unique: true },
    merchantId: { type: String, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: Schema.Types.ObjectId, ref: 'Role', required: true, index: true },
    status: { type: String, enum: ['active', 'inactive', 'locked', 'suspended'], default: 'active', index: true },
    avatar: { type: String, trim: true },
    twoFactorEnabled: { type: Boolean, default: false },
    totpSecret: { type: String, select: false },
    emailVerified: { type: Boolean, default: false },
    mobileVerified: { type: Boolean, default: false },
    lastLogin: { type: Date },
    lastLoginIp: { type: String },
    lastLoginDevice: { type: String },
    lastLoginBrowser: { type: String },
    failedLoginCount: { type: Number, default: 0 },
    accountLockedUntil: { type: Date, index: true },
    refreshTokenHash: { type: String, select: false },
    passwordChangedAt: { type: Date },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date },
    emailVerificationTokenHash: { type: String, select: false },
    mobileVerificationTokenHash: { type: String, select: false },
  },
  { timestamps: true },
);

userSchema.index({ email: 1, status: 1 });
userSchema.index({ username: 1, status: 1 });
userSchema.index({ mobile: 1, status: 1 });
userSchema.index({ role: 1, status: 1 });

userSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.refreshTokenHash;
  delete obj.passwordResetTokenHash;
  delete obj.emailVerificationTokenHash;
  delete obj.mobileVerificationTokenHash;
  delete obj.totpSecret;
  return obj;
};

export const UserModel = model<UserAttrs>('User', userSchema);
