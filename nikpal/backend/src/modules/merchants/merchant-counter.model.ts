import { Schema, model, HydratedDocument } from 'mongoose';

export interface MerchantCounterAttrs {
  key: 'merchant_code';
  seq: number;
}

export type MerchantCounterDocument = HydratedDocument<MerchantCounterAttrs>;

const merchantCounterSchema = new Schema<MerchantCounterAttrs>(
  {
    key: { type: String, required: true, unique: true, default: 'merchant_code' },
    seq: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export const MerchantCounterModel = model<MerchantCounterAttrs>('MerchantCounter', merchantCounterSchema);
