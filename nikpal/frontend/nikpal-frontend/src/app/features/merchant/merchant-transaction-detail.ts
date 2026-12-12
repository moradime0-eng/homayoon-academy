import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe, SmartDatePipe } from '../../shared/pipes/smart-date.pipe';

interface TransactionDetail {
  _id: string;
  authority: string;
  merchantOrderId?: string;
  orderId?: string;
  amount: number;
  status: string;
  settlementStatus: string;
  gatewayId: string;
  terminalId?: string;
  callbackUrl: string;
  description?: string;
  referenceNumber?: string;
  gatewayTrackingCode?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-merchant-transaction-detail',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe, SmartCurrencyPipe, SmartDatePipe],
  template: `
    @if (loading()) {
      <div class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
        <p>{{ 'common.loading' | translate }}</p>
      </div>
    } @else if (tx(); as t) {
      <section class="detail-page">
        <div class="detail-header">
          <button mat-icon-button (click)="goBack()">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div>
            <h1>{{ 'merchant.transactionDetail.title' | translate }}</h1>
            <p class="authority">{{ t.authority }}</p>
          </div>
          <span class="status-badge" [ngClass]="'status-' + t.status">
            {{ 'merchant.transactionStatus.' + t.status | translate }}
          </span>
        </div>

        <div class="detail-grid">
          <mat-card class="info-card">
            <div class="card-header">
              <mat-icon>receipt_long</mat-icon>
              <h3>{{ 'merchant.transactionDetail.summary' | translate }}</h3>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.paymentId' | translate }}</label>
                <span class="mono ltr">{{ t.authority }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.orderId' | translate }}</label>
                <span>{{ t.merchantOrderId || t.orderId || '—' }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.amount' | translate }}</label>
                <span class="amount">{{ t.amount | smartCurrency }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.status' | translate }}</label>
                <span class="status-badge" [ngClass]="'status-' + t.status">
                  {{ 'merchant.transactionStatus.' + t.status | translate }}
                </span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.settlementStatus' | translate }}</label>
                <span class="status-badge" [ngClass]="'status-' + t.settlementStatus">
                  {{ 'merchant.settlementStatus.' + t.settlementStatus | translate }}
                </span>
              </div>
              @if (t.description) {
                <div class="info-item full-width">
                  <label>{{ 'merchant.transactionDetail.description' | translate }}</label>
                  <span>{{ t.description }}</span>
                </div>
              }
            </div>
          </mat-card>

          <mat-card class="info-card">
            <div class="card-header">
              <mat-icon>lan</mat-icon>
              <h3>{{ 'merchant.transactionDetail.gatewayInfo' | translate }}</h3>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.gateway' | translate }}</label>
                <span>{{ t.gatewayId }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.terminal' | translate }}</label>
                <span class="mono">{{ t.terminalId || '—' }}</span>
              </div>
              @if (t.referenceNumber) {
                <div class="info-item">
                  <label>{{ 'merchant.transactionDetail.referenceNumber' | translate }}</label>
                  <span class="mono ltr">{{ t.referenceNumber }}</span>
                </div>
              }
              @if (t.gatewayTrackingCode) {
                <div class="info-item">
                  <label>{{ 'merchant.transactionDetail.trackingCode' | translate }}</label>
                  <span class="mono ltr">{{ t.gatewayTrackingCode }}</span>
                </div>
              }
            </div>
          </mat-card>

          <mat-card class="info-card">
            <div class="card-header">
              <mat-icon>schedule</mat-icon>
              <h3>{{ 'merchant.transactionDetail.timeline' | translate }}</h3>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.createdAt' | translate }}</label>
                <span>{{ t.createdAt | smartDate:'medium' }}</span>
              </div>
              @if (t.paidAt) {
                <div class="info-item">
                  <label>{{ 'merchant.transactionDetail.paidAt' | translate }}</label>
                  <span>{{ t.paidAt | smartDate:'medium' }}</span>
                </div>
              }
              <div class="info-item">
                <label>{{ 'merchant.transactionDetail.updatedAt' | translate }}</label>
                <span>{{ t.updatedAt | smartDate:'medium' }}</span>
              </div>
            </div>
          </mat-card>
        </div>

        <div class="detail-actions">
          @if (t.status === 'PENDING' || t.status === 'CREATED' || t.status === 'PAYMENT_REQUESTED') {
            <button mat-flat-button color="primary" (click)="copyPaymentLink()">
              <mat-icon>content_copy</mat-icon>
              {{ 'merchant.transactionDetail.copyPaymentLink' | translate }}
            </button>
          }
          <button mat-stroked-button (click)="goBack()">
            <mat-icon>arrow_forward</mat-icon>
            {{ 'common.back' | translate }}
          </button>
        </div>
      </section>
    } @else {
      <div class="error-state">
        <mat-icon>error_outline</mat-icon>
        <h2>{{ 'merchant.transactionDetail.notFound' | translate }}</h2>
        <button mat-stroked-button (click)="goBack()">{{ 'common.back' | translate }}</button>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .loading-state, .error-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 80px 0; color: #64748b; }
    .error-state mat-icon { font-size: 48px; width: 48px; height: 48px; color: #ef4444; }

    .detail-page { display: flex; flex-direction: column; gap: 24px; max-width: 1000px; }
    .detail-header { display: flex; align-items: center; gap: 16px; padding: 24px 28px; background: white; border-radius: 18px; border: 1px solid #e2e8f0; }
    .detail-header h1 { margin: 0; font-size: 1.3rem; font-weight: 700; color: #0f172a; }
    .authority { margin: 2px 0 0; font-family: monospace; font-size: 0.82rem; color: #64748b; direction: ltr; }

    .detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }

    .info-card { padding: 24px; border-radius: 18px; border: 1px solid #e2e8f0; }
    .card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 20px; }
    .card-header mat-icon { color: #00a86b; font-size: 22px; width: 22px; height: 22px; }
    .card-header h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }

    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .info-item { display: flex; flex-direction: column; gap: 4px; }
    .info-item.full-width { grid-column: 1 / -1; }
    .info-item label { font-size: 0.72rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; }
    .info-item span { font-size: 0.9rem; color: #0f172a; font-weight: 500; }
    .amount { font-weight: 700; color: #00a86b; font-size: 1.05rem; }
    .mono { font-family: monospace; }
    .ltr { direction: ltr; text-align: left; }

    .status-badge { display: inline-flex; padding: 4px 12px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
    .status-SUCCESS, .status-VERIFIED, .status-SETTLED { background: #dcfce7; color: #166534; }
    .status-FAILED, .status-VERIFY_FAILED, .status-REQUEST_FAILED, .status-CANCELLED, .status-CANCELED, .status-UNSETTLED { background: #fee2e2; color: #991b1b; }
    .status-PENDING, .status-CREATED, .status-PAYMENT_REQUESTED, .status-SETTLING, .status-PREPARING { background: #fef3c7; color: #92400e; }

    .detail-actions { display: flex; gap: 12px; justify-content: flex-end; }
    .detail-actions button { border-radius: 12px; }

    @media (max-width: 768px) {
      .detail-grid { grid-template-columns: 1fr; }
      .info-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class MerchantTransactionDetail implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly tx = signal<TransactionDetail | null>(null);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const authority = params.get('authority');
      if (!authority) {
        this.loading.set(false);
        return;
      }
      this.loadTransaction(authority);
    });
  }

  private loadTransaction(authority: string): void {
    this.loading.set(true);
    this.http.get<{ data: TransactionDetail }>(`/api/v1/merchant/transactions/${authority}`).subscribe({
      next: (res) => { this.tx.set(res.data); this.loading.set(false); },
      error: () => { this.tx.set(null); this.loading.set(false); },
    });
  }

  copyPaymentLink(): void {
    const t = this.tx();
    if (t) navigator.clipboard.writeText(t.callbackUrl);
  }

  goBack(): void {
    void this.router.navigateByUrl('/merchant/transactions');
  }
}