import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PaymentRequestPayload {
  merchantId: string;
  amount: number;
  callbackUrl: string;
  description?: string;
  terminalId?: string;
  sandbox?: boolean;
  idempotencyKey?: string;
  resultRedirectUrl?: string;
}

export interface PaymentRequestResponse {
  authority: string;
  paymentUrl: string;
}

export interface Transaction {
  _id: string;
  merchantId: string;
  gatewayId: string;
  authority: string;
  amount: number;
  fee: number;
  status: string;
  settlementStatus: 'UNSETTLED' | 'SETTLING' | 'SETTLED';
  paymentUrl?: string;
  callbackUrl: string;
  description?: string;
  referenceNumber?: string;
  gatewayTrackingCode?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentEvent {
  _id?: string;
  transactionId: string;
  merchantId?: string;
  terminalId?: string;
  provider?: string;
  eventType: string;
  status?: string;
  providerCode?: string;
  providerMessage?: string;
  errorType?: string;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
  durationMs?: number;
  createdAt?: string;
}

export interface ProviderError {
  category: 'PROVIDER_ERROR' | 'NETWORK_ERROR' | 'SOAP_ERROR' | 'APPLICATION_ERROR' | 'VALIDATION_ERROR' | string;
  code?: string;
  message?: string;
  timestamp?: string;
  durationMs?: number;
}

export interface TransactionListResponse {
  items: Transaction[];
  total: number;
  page: number;
  pageSize: number;
}

export interface GatewayWithTerminals {
  gatewayId: string;
  displayName: string;
  providerCode: string;
  environment: string;
  terminals: { _id: string; terminalName: string; terminalId: string }[];
}

/** Flat terminal entry for the single dropdown. */
export interface TerminalOption {
  terminalId: string; // Mongo _id
  gatewayId: string;
  gatewayDisplayName: string;
  providerCode: string;
  environment: string;
  terminalName: string;
  terminalNumber: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private baseUrl = '/api/v1/payment';

  constructor(private http: HttpClient) {}

  requestPayment(payload: PaymentRequestPayload): Observable<{ data: PaymentRequestResponse }> {
    return this.http.post<{ data: PaymentRequestResponse }>(`${this.baseUrl}/request`, payload);
  }

  listMerchants(): Observable<{ data: { merchantId: string; businessName: string; code: string }[] }> {
    return this.http.get<{ data: { merchantId: string; businessName: string; code: string }[] }>(`${this.baseUrl}/merchants`);
  }

  listGateways(): Observable<{ data: GatewayWithTerminals[] }> {
    return this.http.get<{ data: GatewayWithTerminals[] }>(`${this.baseUrl}/gateways`);
  }

  verifyPayment(authority: string): Observable<{ data: { transaction: Transaction } }> {
    return this.http.post<{ data: { transaction: Transaction } }>(`${this.baseUrl}/verify`, { authority });
  }

  listTransactions(params: {
    page?: number;
    pageSize?: number;
    merchantId?: string;
    gatewayId?: string;
    terminalId?: string;
    status?: string;
    authority?: string;
    amountMin?: number;
    amountMax?: number;
    from?: string;
    to?: string;
  }): Observable<{ data: TransactionListResponse }> {
    const queryParams: any = {};
    if (params.page) queryParams.page = params.page;
    if (params.pageSize) queryParams.pageSize = params.pageSize;
    if (params.merchantId) queryParams.merchantId = params.merchantId;
    if (params.gatewayId) queryParams.gatewayId = params.gatewayId;
    if (params.terminalId) queryParams.terminalId = params.terminalId;
    if (params.status) queryParams.status = params.status;
    if (params.authority) queryParams.authority = params.authority;
    if (params.amountMin !== undefined) queryParams.amountMin = params.amountMin;
    if (params.amountMax !== undefined) queryParams.amountMax = params.amountMax;
    if (params.from) queryParams.from = params.from;
    if (params.to) queryParams.to = params.to;

    return this.http.get<{ data: TransactionListResponse }>(`${this.baseUrl}/transactions`, { params: queryParams });
  }

  getByAuthority(authority: string): Observable<{ data: Transaction }> {
    return this.http.get<{ data: Transaction }>(`${this.baseUrl}/transactions/${authority}`);
  }

  listPaymentEvents(transactionId: string): Observable<{ data: PaymentEvent[] }> {
    return this.http.get<{ data: PaymentEvent[] }>(`${this.baseUrl}/events/${transactionId}`);
  }
}
