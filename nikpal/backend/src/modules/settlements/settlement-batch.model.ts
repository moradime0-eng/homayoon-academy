import { Schema, model, HydratedDocument, Types } from 'mongoose';

export type BatchStatus = 'PREPARED' | 'PROCESSING' | 'SETTLED' | 'FAILED' | 'CANCELLED';
export type ReconciliationStatus = 'MATCHED' | 'MISMATCH' | 'PENDING_REVIEW' | 'RESOLVED';

export interface ReconciliationHistoryEntry {
  action: 'SETTLEMENT_CONFIRMED' | 'REVIEW_RESOLVED';
  actorId: Types.ObjectId;
  status: ReconciliationStatus;
  discrepancyAmount: number;
  note?: string;
  createdAt: Date;
}

export interface SettlementBatchAttrs {
  merchantId: string;
  businessDate: string; // 'YYYY-MM-DD' in business timezone
  amount: number;
  totalTransactionFee: number;
  transactionCount: number;
  status: BatchStatus;
  referenceNumber?: string;
  failureReason?: string;
  expectedAmount: number;
  actualSettledAmount?: number;
  discrepancyAmount?: number;
  reconciliationStatus?: ReconciliationStatus;
  mismatchReason?: string;
  reviewerNotes?: string;
  reviewResult?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  settledBy?: Types.ObjectId;
  reconciliationHistory?: ReconciliationHistoryEntry[];
  createdAt?: Date;
  processingStartedAt?: Date;
  settledAt?: Date;
}

export type SettlementBatchDocument = HydratedDocument<SettlementBatchAttrs>;

const settlementBatchSchema = new Schema<SettlementBatchAttrs>(
  {
    merchantId: { type: String, required: true, index: true },
    businessDate: { type: String, required: true }, // 'YYYY-MM-DD'
    amount: { type: Number, required: true, min: 0 },
    totalTransactionFee: { type: Number, default: 0, min: 0 },
    transactionCount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['PREPARED', 'PROCESSING', 'SETTLED', 'FAILED', 'CANCELLED'],
      default: 'PREPARED',
      index: true,
    },
    referenceNumber: { type: String },
    failureReason: { type: String },
    expectedAmount: { type: Number, required: true, min: 0 },
    actualSettledAmount: { type: Number, min: 0 },
    discrepancyAmount: { type: Number },
    reconciliationStatus: {
      type: String,
      enum: ['MATCHED', 'MISMATCH', 'PENDING_REVIEW', 'RESOLVED'],
      index: true,
    },
    mismatchReason: { type: String, trim: true },
    reviewerNotes: { type: String, trim: true },
    reviewResult: { type: String, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    settledBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reconciliationHistory: [
      {
        action: { type: String, enum: ['SETTLEMENT_CONFIRMED', 'REVIEW_RESOLVED'], required: true },
        actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        status: { type: String, enum: ['MATCHED', 'MISMATCH', 'PENDING_REVIEW', 'RESOLVED'], required: true },
        discrepancyAmount: { type: Number, required: true },
        note: { type: String, trim: true },
        createdAt: { type: Date, required: true },
      },
    ],
    processingStartedAt: { type: Date },
    settledAt: { type: Date },
  },
  { timestamps: true },
);

settlementBatchSchema.pre('validate', function setExpectedAmount() {
  if (this.isNew || this.isModified('amount')) this.expectedAmount = this.amount;
});

// Multiple runs per business day are valid when new or previously failed
// transactions become eligible.
settlementBatchSchema.index({ merchantId: 1, businessDate: 1 });
settlementBatchSchema.index({ status: 1, createdAt: 1 });

export const SettlementBatchModel = model<SettlementBatchAttrs>(
  'SettlementBatch',
  settlementBatchSchema,
);
