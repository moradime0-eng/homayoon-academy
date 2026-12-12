import { Schema, model, HydratedDocument, Types } from 'mongoose';

export type GatewayStatus = 'online' | 'offline' | 'maintenance' | 'degraded';
export type GatewayEnvironment = 'production' | 'sandbox';
export type GatewayType = 'psp' | 'bank' | 'aggregator' | 'card' | 'wallet';
export type RoutingStrategy =
  | 'priority'
  | 'weighted'
  | 'round_robin'
  | 'least_response_time'
  | 'least_loaded'
  | 'failover';
export type HealthStatus = 'online' | 'offline' | 'maintenance' | 'degraded';
export type FeeModel = 'flat' | 'percent' | 'percent_plus_flat' | 'tiered';
export type TerminalStatus = 'active' | 'inactive' | 'suspended' | 'pending';
export type PaymentMethod =
  | 'card'
  | 'card_to_card'
  | 'iban'
  | 'wallet'
  | 'qr'
  | 'installment'
  | 'direct_debit';

export interface GatewayNote {
  _id?: Types.ObjectId;
  title: string;
  content: string;
  author: Types.ObjectId;
  deleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface GatewayTerminalAttrs {
  gatewayId: string;
  terminalId?: string;
  terminalName: string;
  acceptorId: string;
  merchantId: string;
  bankTerminalCode: string;
  psp: string;
  status: TerminalStatus;
  priority: number;
  weight: number;
  dailyLimit: number;
  successRate: number;
  responseTime: number;
  /** Provider-specific credentials (username/password/etc.), encrypted at rest as a string. */
  credentials?: string;
  /** Provider-specific non-sensitive configuration. */
  config?: Record<string, any>;
  deletedAt?: Date;
  createdAt?: Date;
}

export interface GatewayAttrs {
  gatewayId: string; // immutable internal id
  code: string; // public code e.g. GW-000001
  name: string;
  displayName: string;
  provider: string;
  providerCode: string;
  type: GatewayType;
  environment: GatewayEnvironment;
  status: GatewayStatus;
  priority: number;
  weight: number;
  routingStrategy: RoutingStrategy;
  merchantAssignment: string[];
  supportedCurrencies: string[];
  supportedMethods: PaymentMethod[];
  settlementAccount: string;
  merchantAccount: string;
  terminalIds: string[];
  terminalCount: number;
  apiEndpoint: string;
  verifyEndpoint: string;
  refundEndpoint: string;
  healthStatus: HealthStatus;
  successRate: number;
  failureRate: number;
  avgResponseTime: number;
  timeout: number;
  dailyLimit: number;
  monthlyLimit: number;
  maxTransaction: number;
  minTransaction: number;
  feeModel: FeeModel;
  feePercentage: number;
  feeFixed: number;
  settlementDelay: number;
  notes: GatewayNote[];
  metadata?: Record<string, any>;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  deletedAt?: Date;
}

export type GatewayDocument = HydratedDocument<GatewayAttrs>;
export type GatewayTerminalDocument = HydratedDocument<GatewayTerminalAttrs>;

const noteSchema = new Schema<GatewayNote>({
  title: { type: String, required: true },
  content: { type: String, required: true },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  deleted: { type: Boolean, default: false },
}, { timestamps: true, _id: true });

const terminalSchema = new Schema<GatewayTerminalAttrs>({
  gatewayId: { type: String, required: true, index: true },
  terminalId: { type: String, default: '' },
  terminalName: { type: String, default: '' },
  acceptorId: { type: String, default: '' },
  merchantId: { type: String, default: '' },
  bankTerminalCode: { type: String, default: '' },
  psp: { type: String, required: true },
  status: { type: String, enum: ['active', 'inactive', 'suspended', 'pending'], default: 'active' },
  priority: { type: Number, default: 1 },
  weight: { type: Number, default: 1 },
  dailyLimit: { type: Number, default: 0 },
  successRate: { type: Number, default: 0 },
  responseTime: { type: Number, default: 0 },
  credentials: { type: Schema.Types.Mixed },
  config: { type: Schema.Types.Mixed },
  deletedAt: { type: Date },
}, { timestamps: true, _id: true });

const gatewaySchema = new Schema<GatewayAttrs>({
  gatewayId: { type: String, required: true, unique: true, index: true },
  code: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, index: true },
  displayName: { type: String, required: true },
  provider: { type: String, required: true },
  providerCode: { type: String, required: true, index: true },
  type: { type: String, enum: ['psp', 'bank', 'aggregator', 'card', 'wallet'], default: 'psp' },
  environment: { type: String, enum: ['production', 'sandbox'], default: 'production' },
  status: { type: String, enum: ['online', 'offline', 'maintenance', 'degraded'], default: 'offline' },
  priority: { type: Number, default: 1 },
  weight: { type: Number, default: 1 },
  routingStrategy: { type: String, enum: ['priority', 'weighted', 'round_robin', 'least_response_time', 'least_loaded', 'failover'], default: 'priority' },
  merchantAssignment: { type: [String], default: [] },
  supportedCurrencies: { type: [String], default: ['IRR'] },
  supportedMethods: {
    type: [String],
    enum: ['card', 'card_to_card', 'iban', 'wallet', 'qr', 'installment', 'direct_debit'],
    default: ['card'],
  },
  settlementAccount: { type: String, default: '' },
  merchantAccount: { type: String, default: '' },
  terminalIds: { type: [String], default: [] },
  terminalCount: { type: Number, default: 0 },
  apiEndpoint: { type: String, default: '' },
  verifyEndpoint: { type: String, default: '' },
  refundEndpoint: { type: String, default: '' },
  healthStatus: { type: String, enum: ['online', 'offline', 'maintenance', 'degraded'], default: 'offline' },
  successRate: { type: Number, default: 0 },
  failureRate: { type: Number, default: 0 },
  avgResponseTime: { type: Number, default: 0 },
  timeout: { type: Number, default: 30000 },
  dailyLimit: { type: Number, default: 0 },
  monthlyLimit: { type: Number, default: 0 },
  maxTransaction: { type: Number, default: 0 },
  minTransaction: { type: Number, default: 0 },
  feeModel: { type: String, enum: ['flat', 'percent', 'percent_plus_flat', 'tiered'], default: 'percent' },
  feePercentage: { type: Number, default: 0, min: 0, max: 100 },
  feeFixed: { type: Number, default: 0, min: 0 },
  settlementDelay: { type: Number, default: 24 },
  notes: { type: [noteSchema], default: [] },
  metadata: { type: Schema.Types.Mixed },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  deletedAt: { type: Date },
}, { timestamps: true });

export const GatewayModel = model<GatewayAttrs>('Gateway', gatewaySchema);
export const GatewayTerminalModel = model<GatewayTerminalAttrs>('GatewayTerminal', terminalSchema);
