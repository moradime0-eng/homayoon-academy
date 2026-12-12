import { Schema, model, HydratedDocument, Types } from 'mongoose';

export type MerchantStatus = 'pending' | 'kyc_pending' | 'active' | 'suspended' | 'rejected' | 'archived';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface MerchantNote {
  _id?: Types.ObjectId;
  title: string;
  content: string;
  author: Types.ObjectId;
  deleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface MerchantAttrs {
  merchantId: string; // immutable internal id (uuid-like or ObjectId as string)
  code: string; // NKP-00000001 (public ID)
  businessName: string;
  legalName?: string;
  ownerFullName: string;
  nationalId?: string;
  registrationNumber?: string;
  economicCode?: string;
  contactPerson: string;
  mobile: string;
  email?: string;
  website?: string;
  description?: string;
  logo?: {
    key: string;
    url: string;
    size: number;
    contentType?: string;
    width?: number;
    height?: number;
  };
  status: MerchantStatus;
  riskLevel: RiskLevel;
  isSandboxEnabled: boolean;
  isActive: boolean;
  apiKey?: string;
  apiSecretHash?: string;
  apiKeyCreatedAt?: Date;
  apiKeyLastUsedAt?: Date;
  apiKeyActive: boolean;
  feeProfile?: Types.ObjectId | string;
  settlementProfile?: Types.ObjectId | string;
  settlementIban?: string;
  settlementBankName?: string;
  settlementAccountHolder?: string;
  defaultGatewayId?: string;
  defaultTerminalId?: string;
  assignedTerminals?: string[]; // _id of GatewayTerminal documents
  terminalRoutingMode?: 'all' | 'assigned'; // 'all' = use all active terminals, 'assigned' = only assignedTerminals
  apiKeyCount: number;
  webhookCount: number;
  notes: MerchantNote[];
  tags: string[];
  metadata?: Record<string, any>;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  deletedAt?: Date;
}

export type MerchantDocument = HydratedDocument<MerchantAttrs>;

const noteSchema = new Schema<MerchantNote>({
  title: { type: String, required: true },
  content: { type: String, required: true },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  deleted: { type: Boolean, default: false },
}, { timestamps: true, _id: true });

const merchantSchema = new Schema<MerchantAttrs>({
  merchantId: { type: String, required: true, unique: true, index: true },
  code: { type: String, required: true, unique: true, index: true },
  businessName: { type: String, required: true, index: true },
  legalName: { type: String, default: '' },
  ownerFullName: { type: String, required: true },
  nationalId: { type: String, index: true, sparse: true },
  registrationNumber: { type: String, default: '' },
  economicCode: { type: String },
  contactPerson: { type: String, required: true },
  mobile: { type: String, required: true, index: true },
  email: { type: String, index: true, sparse: true },
  website: { type: String },
  description: { type: String },
  logo: {
    key: String,
    url: String,
    size: Number,
    contentType: String,
    width: Number,
    height: Number,
  },
  status: { type: String, enum: ['pending','kyc_pending','active','suspended','rejected','archived'], default: 'pending', index: true },
  riskLevel: { type: String, enum: ['low','medium','high','critical'], default: 'low', index: true },
  isSandboxEnabled: { type: Boolean, default: false },
  isActive: { type: Boolean, default: false, index: true },
  apiKey: { type: String, unique: true, sparse: true, index: true },
  apiSecretHash: { type: String, select: false },
  apiKeyCreatedAt: { type: Date },
  apiKeyLastUsedAt: { type: Date },
  apiKeyActive: { type: Boolean, default: false, index: true },
  feeProfile: { type: Schema.Types.ObjectId, ref: 'FeeProfile' },
  settlementProfile: { type: Schema.Types.ObjectId, ref: 'SettlementProfile' },
  settlementIban: { type: String, trim: true },
  settlementBankName: { type: String, trim: true },
  settlementAccountHolder: { type: String, trim: true },
  defaultGatewayId: { type: String },
  defaultTerminalId: { type: String },
  assignedTerminals: { type: [String], default: [] },
  terminalRoutingMode: { type: String, enum: ['all', 'assigned'], default: 'all' },
  apiKeyCount: { type: Number, default: 0 },
  webhookCount: { type: Number, default: 0 },
  notes: { type: [noteSchema], default: [] },
  tags: { type: [String], default: [] },
  metadata: { type: Schema.Types.Mixed },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  deletedAt: { type: Date, index: true },
}, { timestamps: true });

merchantSchema.index({ businessName: 1, nationalId: 1 });
merchantSchema.index({ tags: 1 });
merchantSchema.index({ createdAt: -1 });
merchantSchema.index({ deletedAt: 1 });

export const MerchantModel = model<MerchantAttrs>('Merchant', merchantSchema);
