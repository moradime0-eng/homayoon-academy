import { Schema, model, HydratedDocument } from 'mongoose';

export type TransactionStatus =
  | 'CREATED'
  | 'PAYMENT_REQUESTED'
  | 'REDIRECTED_TO_BANK'
  | 'CALLBACK_RECEIVED'
  | 'VERIFYING'
  | 'VERIFIED'
  | 'SUCCESS'
  | 'REQUEST_FAILED'
  | 'CALLBACK_FAILED'
  | 'VERIFY_FAILED'
  | 'CANCELLED'
  | 'CANCELED'
  | 'EXPIRED'
  | 'UNKNOWN'
  | 'PENDING'
  | 'FAILED';
export type SettlementStatus = 'UNSETTLED' | 'SETTLING' | 'SETTLED';

export interface TransactionAttrs {
  merchantId: string;
  gatewayId: string;
  terminalId?: string;
  authority: string;
  /** Merchant-owned order identifier; distinct from the provider bank orderId. */
  merchantOrderId?: string;
  /** Numeric provider orderId (e.g. Mellat orderId). Unique per payment request. */
  orderId?: string;
  idempotencyKey?: string;
  amount: number;
  fee: number;
  status: TransactionStatus;
  settlementStatus: SettlementStatus;
  settlementBatchId?: string;
  paymentUrl?: string;
  callbackUrl: string;
  resultRedirectUrl?: string;
  description?: string;
  referenceNumber?: string;
  gatewayTrackingCode?: string;
  paidAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export type TransactionDocument = HydratedDocument<TransactionAttrs>;

const transactionSchema = new Schema<TransactionAttrs>(
  {
    merchantId: { type: String, required: true, index: true },
    gatewayId: { type: String, required: true, index: true },
    terminalId: { type: String, index: true },
    authority: { type: String, required: true, unique: true, index: true },
    merchantOrderId: { type: String, index: true },
    orderId: { type: String, index: true },
    idempotencyKey: { type: String, index: true },
    amount: { type: Number, required: true, min: 0 },
    fee: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: [
        'CREATED',
        'PAYMENT_REQUESTED',
        'REDIRECTED_TO_BANK',
        'CALLBACK_RECEIVED',
        'VERIFYING',
        'VERIFIED',
        'SUCCESS',
        'REQUEST_FAILED',
        'CALLBACK_FAILED',
        'VERIFY_FAILED',
        'CANCELLED',
        'CANCELED',
        'EXPIRED',
        'UNKNOWN',
        'PENDING',
        'FAILED',
      ],
      default: 'CREATED',
      index: true,
    },
    settlementStatus: {
      type: String,
      enum: ['UNSETTLED', 'SETTLING', 'SETTLED'],
      default: 'UNSETTLED',
      index: true,
    },
    settlementBatchId: { type: String, index: true },
    paymentUrl: { type: String },
    callbackUrl: { type: String, required: true },
    resultRedirectUrl: { type: String },
    description: { type: String },
    referenceNumber: { type: String, index: true },
    gatewayTrackingCode: { type: String },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

// Compound indexes for settlement queries
transactionSchema.index({ settlementStatus: 1, createdAt: 1 });
transactionSchema.index({ merchantId: 1, settlementStatus: 1 });
transactionSchema.index({ settlementBatchId: 1 });
transactionSchema.index({ orderId: 1 }, { unique: true, sparse: true });
transactionSchema.index({ merchantId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

export const TransactionModel = model<TransactionAttrs>('Transaction', transactionSchema);
