import { Schema, model, Types, HydratedDocument } from 'mongoose';

export const DEFAULT_ROLES = ['super_admin', 'admin', 'accountant', 'support', 'merchant'] as const;
export type DefaultRoleKey = (typeof DEFAULT_ROLES)[number];

export interface RoleAttrs {
  key: string;
  name: string;
  description?: string;
  permissions: Types.ObjectId[];
  isSystem: boolean;
  isActive: boolean;
  createdBy?: Types.ObjectId;
}

export type RoleDocument = HydratedDocument<RoleAttrs>;

const roleSchema = new Schema<RoleAttrs>(
  {
    key: { type: String, required: true, trim: true, lowercase: true, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    permissions: [{ type: Schema.Types.ObjectId, ref: 'Permission' }],
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

roleSchema.index({ isActive: 1, key: 1 });

export const RoleModel = model<RoleAttrs>('Role', roleSchema);
