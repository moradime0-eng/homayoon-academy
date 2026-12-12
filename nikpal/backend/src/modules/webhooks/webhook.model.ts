import { Schema, model, HydratedDocument, Types } from 'mongoose';

export type WebhookEvent = 'payment.success' | 'payment.failed' | 'payment.pending' | 'settlement.completed';
export type WebhookStatus = 'active' | 'inactive';

export interface WebhookAttrs {
  merchantId: string;
  url: string;
  secret: string;
  events: WebhookEvent[];
  status: WebhookStatus;
  description?: string;
  failureCount: number;
  lastTriggeredAt?: Date;
  lastSuccessAt?: Date;
  lastFailureAt?: Date;
  lastFailureReason?: string;
  createdBy?: Types.ObjectId;
  deletedAt?: Date;
}

export type WebhookDocument = HydratedDocument<WebhookAttrs>;

const webhookSchema = new Schema<WebhookAttrs>(
  {
    merchantId: { type: String, required: true, index: true },
    url: { type: String, required: true, trim: true },
    secret: { type: String, required: true },
    events: [{ type: String, enum: ['payment.success', 'payment.failed', 'payment.pending', 'settlement.completed'], required: true }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    description: { type: String, trim: true },
    failureCount: { type: Number, default: 0 },
    lastTriggeredAt: { type: Date },
    lastSuccessAt: { type: Date },
    lastFailureAt: { type: Date },
    lastFailureReason: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    deletedAt: { type: Date, index: true },
  },
  { timestamps: true },
);

webhookSchema.index({ merchantId: 1, status: 1 });
webhookSchema.index({ merchantId: 1, events: 1 });

export const WebhookModel = model<WebhookAttrs>('Webhook', webhookSchema);

// Webhook delivery log
export interface WebhookDeliveryAttrs {
  webhookId: Types.ObjectId;
  merchantId: string;
  event: WebhookEvent;
  url: string;
  payload: Record<string, unknown>;
  statusCode?: number;
  responseBody?: string;
  error?: string;
  durationMs?: number;
  attempt: number;
  success: boolean;
  createdAt?: Date;
}

export type WebhookDeliveryDocument = HydratedDocument<WebhookDeliveryAttrs>;

const webhookDeliverySchema = new Schema<WebhookDeliveryAttrs>(
  {
    webhookId: { type: Schema.Types.ObjectId, ref: 'Webhook', required: true, index: true },
    merchantId: { type: String, required: true, index: true },
    event: { type: String, required: true },
    url: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    statusCode: { type: Number },
    responseBody: { type: String },
    error: { type: String },
    durationMs: { type: Number },
    attempt: { type: Number, default: 1 },
    success: { type: Boolean, default: false },
  },
  { timestamps: true },
);

webhookDeliverySchema.index({ webhookId: 1, createdAt: -1 });
webhookDeliverySchema.index({ merchantId: 1, createdAt: -1 });

export const WebhookDeliveryModel = model<WebhookDeliveryAttrs>('WebhookDelivery', webhookDeliverySchema);