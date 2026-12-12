import { Schema, model, HydratedDocument, Types } from 'mongoose';

export type NotificationType = 'payment.success' | 'payment.failed' | 'settlement.completed' | 'system' | 'info';
export type NotificationStatus = 'unread' | 'read';

export interface NotificationAttrs {
  merchantId: string;
  userId?: string;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
  status: NotificationStatus;
  createdAt?: Date;
  readAt?: Date;
}

export type NotificationDocument = HydratedDocument<NotificationAttrs>;

const notificationSchema = new Schema<NotificationAttrs>(
  {
    merchantId: { type: String, required: true, index: true },
    userId: { type: String },
    type: { type: String, enum: ['payment.success', 'payment.failed', 'settlement.completed', 'system', 'info'], required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed },
    status: { type: String, enum: ['unread', 'read'], default: 'unread', index: true },
    readAt: { type: Date },
  },
  { timestamps: true },
);

notificationSchema.index({ merchantId: 1, status: 1, createdAt: -1 });

export const NotificationModel = model<NotificationAttrs>('Notification', notificationSchema);