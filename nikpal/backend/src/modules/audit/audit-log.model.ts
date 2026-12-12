import { Schema, model, Types, HydratedDocument } from 'mongoose';

export type AuditAction =
  | 'login'
  | 'logout'
  | 'password_change'
  | 'forgot_password'
  | 'reset_password'
  | 'failed_login'
  | 'account_lock'
  | 'role_change'
  | 'permission_change'
  | 'security_event'
  | 'refresh_token'
  | 'payment_url_created';

export interface AuditLogAttrs {
  action: AuditAction;
  actor?: Types.ObjectId;
  target?: Types.ObjectId;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  success: boolean;
}

export type AuditLogDocument = HydratedDocument<AuditLogAttrs>;

const auditLogSchema = new Schema<AuditLogAttrs>(
  {
    action: { type: String, required: true, index: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    target: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    ip: { type: String },
    userAgent: { type: String },
    metadata: { type: Schema.Types.Mixed },
    success: { type: Boolean, required: true, index: true },
  },
  { timestamps: true },
);

auditLogSchema.index({ createdAt: -1, action: 1 });

export const AuditLogModel = model<AuditLogAttrs>('AuditLog', auditLogSchema);
