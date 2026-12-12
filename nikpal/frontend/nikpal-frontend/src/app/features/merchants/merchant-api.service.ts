import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type MerchantStatus = 'pending' | 'kyc_pending' | 'active' | 'suspended' | 'rejected' | 'archived';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface MerchantDto {
  _id: string;
  merchantId: string;
  code: string;
  businessName: string;
  legalName: string;
  ownerFullName: string;
  nationalId: string;
  registrationNumber: string;
  economicCode?: string;
  contactPerson: string;
  mobile: string;
  email: string;
  website?: string;
  description?: string;
  status: MerchantStatus;
  riskLevel: RiskLevel;
  isSandboxEnabled: boolean;
  isActive: boolean;
  apiKey?: string;
  apiKeyCreatedAt?: string;
  apiKeyLastUsedAt?: string;
  apiKeyActive: boolean;
  apiKeyCount: number;
  webhookCount: number;
  tags: string[];
  createdAt: string;
}

export interface MerchantListResult {
  items: MerchantDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MerchantFormValue {
  businessName: string;
  legalName: string;
  ownerFullName: string;
  nationalId: string;
  registrationNumber: string;
  economicCode?: string;
  contactPerson: string;
  mobile: string;
  email: string;
  website?: string;
  description?: string;
  riskLevel?: RiskLevel;
  tags?: string[];
}

export interface MerchantNote {
  _id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimelineEntry {
  type: string;
  title: string;
  at: string;
  actor: string;
  metadata?: Record<string, unknown>;
}

export interface MerchantApiCredentialsResult {
  merchant: Pick<MerchantDto, '_id' | 'merchantId' | 'businessName' | 'apiKey' | 'apiKeyCreatedAt' | 'apiKeyLastUsedAt' | 'apiKeyActive' | 'apiKeyCount'>;
  apiSecret: string;
}

export interface MerchantAccountDto {
  _id: string;
  merchantId: string;
  username: string;
  status: 'active' | 'inactive' | 'locked' | 'suspended';
  lastLogin?: string | null;
  isActive: boolean;
}

@Injectable({ providedIn: 'root' })
export class MerchantApiService {
  private http = inject(HttpClient);

  list(params: Record<string, string | number | undefined>) {
    let hp = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') hp = hp.set(key, String(value));
    });
    return this.http.get<{ data: MerchantListResult }>('/api/merchants', { params: hp });
  }

  get(id: string) {
    return this.http.get<{ data: { merchant: MerchantDto } }>(`/api/merchants/${id}`);
  }

  create(payload: MerchantFormValue) {
    return this.http.post<{ data: { merchant: MerchantDto } }>('/api/merchants', payload);
  }

  update(id: string, payload: Partial<MerchantFormValue>) {
    return this.http.put<{ data: { merchant: MerchantDto } }>(`/api/merchants/${id}`, payload);
  }

  getAccount(id: string) {
    return this.http.get<{ data: { account: MerchantAccountDto | null } }>(`/api/merchants/${id}/account`);
  }

  createAccount(id: string, payload: { username: string; password: string; confirmPassword: string }) {
    return this.http.post<{ data: { account: MerchantAccountDto } }>(`/api/merchants/${id}/account`, payload);
  }

  changeAccountPassword(id: string, payload: { password: string; confirmPassword: string }) {
    return this.http.patch<{ data: { success: boolean } }>(`/api/merchants/${id}/account/password`, payload);
  }

  toggleAccount(id: string, isActive: boolean) {
    return this.http.patch<{ data: { account: MerchantAccountDto } }>(`/api/merchants/${id}/account/status`, { isActive });
  }

  generateApiCredentials(id: string) {
    return this.http.post<{ data: MerchantApiCredentialsResult }>(`/api/merchants/${id}/api-credentials`, {});
  }

  patchStatus(id: string, status: MerchantStatus, reason?: string) {
    return this.http.patch<{ data: { merchant: MerchantDto } }>(`/api/merchants/${id}/status`, { status, reason });
  }

  remove(id: string) {
    return this.http.delete<{ data: { merchant: MerchantDto } }>(`/api/merchants/${id}`);
  }

  timeline(id: string) {
    return this.http.get<{ data: { timeline: TimelineEntry[] } }>(`/api/merchants/${id}/timeline`);
  }

  listNotes(id: string) {
    return this.http.get<{ data: { notes: MerchantNote[] } }>(`/api/merchants/${id}/notes`);
  }

  addNote(id: string, payload: { title: string; content: string }) {
    return this.http.post<{ data: { id: string } }>(`/api/merchants/${id}/notes`, payload);
  }

  updateNote(id: string, noteId: string, payload: { title?: string; content?: string }) {
    return this.http.put<{ data: any }>(`/api/merchants/${id}/notes/${noteId}`, payload);
  }

  removeNote(id: string, noteId: string) {
    return this.http.delete<{ data: any }>(`/api/merchants/${id}/notes/${noteId}`);
  }
}
