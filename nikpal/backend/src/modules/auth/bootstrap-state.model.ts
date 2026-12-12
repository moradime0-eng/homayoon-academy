import { Schema, model, HydratedDocument } from 'mongoose';

export interface BootstrapStateAttrs {
  key: 'initial_setup';
  initialized: boolean;
  lockedAt?: Date;
  initializedAt?: Date;
}

export type BootstrapStateDocument = HydratedDocument<BootstrapStateAttrs>;

const bootstrapStateSchema = new Schema<BootstrapStateAttrs>(
  {
    key: { type: String, required: true, unique: true, default: 'initial_setup' },
    initialized: { type: Boolean, default: false, index: true },
    lockedAt: { type: Date },
    initializedAt: { type: Date },
  },
  { timestamps: true },
);

export const BootstrapStateModel = model<BootstrapStateAttrs>('BootstrapState', bootstrapStateSchema);
