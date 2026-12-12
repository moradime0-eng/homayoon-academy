import { Schema, model, Types, HydratedDocument } from 'mongoose';

export interface PermissionAttrs {
  key: string;
  name: string;
  description?: string;
  module: string;
  createdBy?: Types.ObjectId;
}

export type PermissionDocument = HydratedDocument<PermissionAttrs>;

const permissionSchema = new Schema<PermissionAttrs>(
  {
    key: { type: String, required: true, trim: true, lowercase: true, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    module: { type: String, required: true, trim: true, lowercase: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

permissionSchema.index({ module: 1, key: 1 });

export const PermissionModel = model<PermissionAttrs>('Permission', permissionSchema);
