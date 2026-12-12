import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface SettlementBatch {
  _id: string;
  merchantId: string;
  businessDate: string;
  amount: number;
  totalTransactionFee: number;
  transactionCount: number;
  status: 'PREPARED' | 'PROCESSING' | 'SETTLED' | 'FAILED' | 'CANCELLED';
  referenceNumber?: string;
  failureReason?: string;
  createdAt: string;
  processingStartedAt?: string;
  settledAt?: string;
  expectedAmount: number;
  actualSettledAmount?: number;
  discrepancyAmount?: number;
  reconciliationStatus?: 'MATCHED' | 'MISMATCH' | 'PENDING_REVIEW' | 'RESOLVED';
  mismatchReason?: string;
  reviewerNotes?: string;
  reviewResult?: string;
  settledBy?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reconciliationHistory?: Array<{
    action: string;
    actorId: string;
    status: string;
    discrepancyAmount: number;
    note?: string;
    createdAt: string;
  }>;
}

export interface SettlementTransaction {
  _id: string;
  authority: string;
  amount: number;
  fee: number;
  status: string;
  settlementStatus?: string;
  createdAt: string;
  paidAt?: string;
  referenceNumber?: string;
}

export interface SettlementSummary {
  prepared: number;
  processing: number;
  settledToday: number;
  pendingAmount: number;
}

export interface SettlementListResponse {
  items: SettlementBatch[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SettlementRunResult {
  businessDate: string;
  eligibleCount: number;
  merchantCount: number;
  batches: Array<{
    merchantId: string;
    businessName: string;
    transactionCount: number;
    amount: number;
  }>;
  skipped: boolean;
  reason?: string;
}

@Injectable({ providedIn: 'root' })
export class SettlementService {
  private baseUrl = '/api/v1/settlements';

  constructor(private http: HttpClient) {}

  list(params: {
    page?: number;
    pageSize?: number;
    merchantId?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    amountMin?: number;
    amountMax?: number;
  }): Observable<{ data: SettlementListResponse }> {
    const qp: any = {};
    if (params.page) qp.page = params.page;
    if (params.pageSize) qp.pageSize = params.pageSize;
    if (params.merchantId) qp.merchantId = params.merchantId;
    if (params.status) qp.status = params.status;
    if (params.dateFrom) qp.dateFrom = params.dateFrom;
    if (params.dateTo) qp.dateTo = params.dateTo;
    if (params.amountMin !== undefined) qp.amountMin = params.amountMin;
    if (params.amountMax !== undefined) qp.amountMax = params.amountMax;
    return this.http.get<{ data: SettlementListResponse }>(this.baseUrl, { params: qp });
  }

  getById(id: string): Observable<{ data: SettlementBatch }> {
    return this.http.get<{ data: SettlementBatch }>(`${this.baseUrl}/${id}`);
  }

  getTransactions(id: string): Observable<{ data: { transactions: SettlementTransaction[]; totalAmount: number; totalFee: number; totalNet: number; count: number } }> {
    return this.http.get<{ data: { transactions: SettlementTransaction[]; totalAmount: number; totalFee: number; totalNet: number; count: number } }>(`${this.baseUrl}/${id}/transactions`);
  }

  summary(): Observable<{ data: SettlementSummary }> {
    return this.http.get<{ data: SettlementSummary }>(`${this.baseUrl}/summary`);
  }

  runNow(): Observable<{ data: SettlementRunResult }> {
    return this.http.post<{ data: SettlementRunResult }>(`${this.baseUrl}/run`, {});
  }

  confirm(id: string, referenceNumber?: string, actualSettledAmount?: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/${id}/confirm`, {
      referenceNumber: referenceNumber || undefined,
      actualSettledAmount,
    });
  }

  fail(id: string, reason?: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/${id}/fail`, {
      reason: reason || undefined,
    });
  }

  listReconciliations(params: {
    page?: number;
    pageSize?: number;
    merchantId?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Observable<{ data: SettlementListResponse }> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') httpParams = httpParams.set(key, String(value));
    });
    return this.http.get<{ data: SettlementListResponse }>(`${this.baseUrl}/reconciliation`, { params: httpParams });
  }

  reconciliationDetails(id: string): Observable<{ data: { batch: SettlementBatch; transactions: SettlementTransaction[] } }> {
    return this.http.get<{ data: { batch: SettlementBatch; transactions: SettlementTransaction[] } }>(`${this.baseUrl}/reconciliation/${id}`);
  }

  resolveReconciliation(id: string, input: { mismatchReason?: string; reviewerNotes?: string; reviewResult: string }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/reconciliation/${id}/resolve`, input);
  }

  getFeeSettings(): Observable<{ data: { feePercent: number; feeFixed: number } }> {
    return this.http.get<{ data: { feePercent: number; feeFixed: number } }>(`${this.baseUrl}/fee-settings`);
  }
}
