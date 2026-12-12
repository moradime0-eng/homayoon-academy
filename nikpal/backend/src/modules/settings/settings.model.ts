import { Schema, model, HydratedDocument } from 'mongoose';

export interface SettingsAttrs {
  defaultLanguage: string;
  defaultCurrency: string;
  timeZone: string;
  settlementHour: string; // HH:mm
  settlementEnabled: boolean;
  maintenanceMode: boolean;
  passwordPolicy: string; // key of defined policy
  sessionTimeoutMinutes: number;
  maxFailedLogins: number;
  defaultFeeMethod: string;
  defaultGatewayTimeoutMs: number;
  notificationPreferences: Record<string, any>;
  // Settlement fee
  feePercent: number;
  feeFixed: number;
  // Developer settings
  developerMode: boolean;
  paymentDebug: boolean;
  showPaymentUrl: boolean;
  showGatewayRequests: boolean;
  showGatewayResponses: boolean;
  enableSandboxViewer: boolean;
}

export type SettingsDocument = HydratedDocument<SettingsAttrs>;

const settingsSchema = new Schema<SettingsAttrs>(
  {
    defaultLanguage: { type: String, default: 'fa' },
    defaultCurrency: { type: String, default: 'IRR' },
    timeZone: { type: String, default: 'Asia/Tehran' },
    settlementHour: { type: String, default: '02:00' },
    settlementEnabled: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    passwordPolicy: { type: String, default: 'strong' },
    sessionTimeoutMinutes: { type: Number, default: 60 },
    maxFailedLogins: { type: Number, default: 5 },
    defaultFeeMethod: { type: String, default: 'standard' },
    defaultGatewayTimeoutMs: { type: Number, default: 30000 },
    notificationPreferences: { type: Schema.Types.Mixed, default: {} },
    // Settlement fee
    feePercent: { type: Number, default: 1.5, min: 0, max: 100 },
    feeFixed: { type: Number, default: 0, min: 0 },
    // Developer settings
    developerMode: { type: Boolean, default: false },
    paymentDebug: { type: Boolean, default: false },
    showPaymentUrl: { type: Boolean, default: false },
    showGatewayRequests: { type: Boolean, default: false },
    showGatewayResponses: { type: Boolean, default: false },
    enableSandboxViewer: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const SettingsModel = model<SettingsAttrs>('Settings', settingsSchema);
