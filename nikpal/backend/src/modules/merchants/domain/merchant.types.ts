export type MerchantStatus = 'pending' | 'kyc_pending' | 'active' | 'suspended' | 'rejected' | 'archived';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface MerchantProps {
  merchantCode: string;
  businessName: string;
  legalName: string;
  ownerFullName: string;
  nationalId: string;
  registrationNumber?: string;
  economicCode?: string;
  email: string;
  mobile: string;
  contactPerson: string;
  website?: string;
  description?: string;
  logo?: { key: string; url: string; size: number; contentType?: string; width?: number; height?: number };
  status: MerchantStatus;
  riskLevel: RiskLevel;
  isSandboxEnabled: boolean;
  isActive: boolean;
  tags: string[];
  metadata?: Record<string, unknown>;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export interface MerchantSnapshot extends MerchantProps { id: string }
