import { Schema, model, HydratedDocument } from 'mongoose';

export interface OrderCounterAttrs {
  key: 'payment_order_id';
  seq: number;
}

export type OrderCounterDocument = HydratedDocument<OrderCounterAttrs>;

const orderCounterSchema = new Schema<OrderCounterAttrs>(
  {
    key: { type: String, required: true, unique: true, default: 'payment_order_id' },
    seq: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export const OrderCounterModel = model<OrderCounterAttrs>('OrderCounter', orderCounterSchema);
