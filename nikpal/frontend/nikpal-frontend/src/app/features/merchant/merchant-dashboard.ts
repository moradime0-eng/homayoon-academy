import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe, SmartDatePipe, SmartNumberPipe } from '../../shared/pipes/smart-date.pipe';

interface MerchantDashboardSummary {
  availableForSettlement: number;
  settledAmount: number;
  successfulTransactions: number;
  failedTransactions: number;
}

interface MerchantDashboardTransaction {
  _id: string;
  merchantId: string;
  authority: string;
  merchantOrderId?: string;
  amount: number;
  status: string;
  settlementStatus: string;
  gatewayId: string;
  createdAt: string;
}

@Component({
  selector: 'app-merchant-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, MatCardModule, MatButtonModule, MatButtonToggleModule, MatIconModule, RouterLink, TranslatePipe, SmartCurrencyPipe, SmartNumberPipe, SmartDatePipe],
  template: `
    <section class="page-shell">
      <div class="header-row">
        <div>
          <p class="eyebrow">{{ 'merchant.dashboard.eyebrow' | translate }}</p>
          <h1>{{ 'merchant.dashboard.title' | translate }}</h1>
        </div>
        <mat-button-toggle-group [value]="period()" (change)="onPeriodChange($event.value)" class="period-toggle">
          <mat-button-toggle value="today">{{ 'merchant.dashboard.today' | translate }}</mat-button-toggle>
          <mat-button-toggle value="week">{{ 'merchant.dashboard.thisWeek' | translate }}</mat-button-toggle>
          <mat-button-toggle value="month">{{ 'merchant.dashboard.thisMonth' | translate }}</mat-button-toggle>
          <mat-button-toggle value="year">{{ 'merchant.dashboard.thisYear' | translate }}</mat-button-toggle>
          <mat-button-toggle value="all">{{ 'merchant.dashboard.allTime' | translate }}</mat-button-toggle>
        </mat-button-toggle-group>
      </div>

      <div class="stats-grid">
        <mat-card class="stat-card">
          <div class="stat-card__icon available"><mat-icon>account_balance_wallet</mat-icon></div>
          <div class="stat-card__body">
            <div class="stat-card__label">{{ 'merchant.dashboard.availableForSettlement' | translate }}</div>
            <div class="stat-card__value">{{ summary().availableForSettlement | smartCurrency }}</div>
          </div>
        </mat-card>
        <mat-card class="stat-card">
          <div class="stat-card__icon settled"><mat-icon>check_circle</mat-icon></div>
          <div class="stat-card__body">
            <div class="stat-card__label">{{ 'merchant.dashboard.settledAmount' | translate }}</div>
            <div class="stat-card__value">{{ summary().settledAmount | smartCurrency }}</div>
          </div>
        </mat-card>
        <mat-card class="stat-card">
          <div class="stat-card__icon success"><mat-icon>trending_up</mat-icon></div>
          <div class="stat-card__body">
            <div class="stat-card__label">{{ 'merchant.dashboard.successfulTransactions' | translate }}</div>
            <div class="stat-card__value">{{ summary().successfulTransactions | smartNumber }}</div>
          </div>
        </mat-card>
        <mat-card class="stat-card">
          <div class="stat-card__icon failed"><mat-icon>trending_down</mat-icon></div>
          <div class="stat-card__body">
            <div class="stat-card__label">{{ 'merchant.dashboard.failedTransactions' | translate }}</div>
            <div class="stat-card__value">{{ summary().failedTransactions | smartNumber }}</div>
          </div>
        </mat-card>
      </div>

      <div class="table-panel">
        <div class="table-panel__header">
          <h2>{{ 'merchant.dashboard.recentTransactions' | translate }}</h2>
          <div class="actions">
            <button mat-stroked-button routerLink="/merchant/transactions">
              <mat-icon>list</mat-icon> {{ 'merchant.dashboard.viewAllTransactions' | translate }}
            </button>
            <button mat-stroked-button routerLink="/merchant/settlements">
              <mat-icon>account_balance</mat-icon> {{ 'merchant.dashboard.viewSettlements' | translate }}
            </button>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>{{ 'merchant.dashboard.paymentId' | translate }}</th>
              <th>{{ 'merchant.dashboard.orderId' | translate }}</th>
              <th>{{ 'merchant.dashboard.amount' | translate }}</th>
              <th>{{ 'merchant.dashboard.status' | translate }}</th>
              <th>{{ 'merchant.dashboard.date' | translate }}</th>
              <th>{{ 'merchant.dashboard.gateway' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (tx of transactions(); track tx._id) {
              <tr>
                <td class="mono">{{ tx.authority }}</td>
                <td>{{ tx.merchantOrderId || '-' }}</td>
                <td>{{ tx.amount | smartCurrency }}</td>
                <td><span class="status-badge" [ngClass]="'status-' + tx.status">{{ 'merchant.transactionStatus.' + tx.status | translate }}</span></td>
                <td>{{ tx.createdAt | smartDate:'yyyy/MM/dd HH:mm' }}</td>
                <td>{{ tx.gatewayId }}</td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="empty-state">{{ 'merchant.dashboard.noTransactions' | translate }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [
    `:host { display:block; }`,
    `.page-shell { display:flex; flex-direction:column; gap:24px; }`,
    `.header-row { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; }`,
    `.period-toggle { border-radius:12px; overflow:hidden; }`,
    `::ng-deep .period-toggle .mat-button-toggle { font-size:0.8rem; }`,
    `::ng-deep .period-toggle .mat-button-toggle-checked { background:#00a86b; color:white; }`,
    `.eyebrow { margin:0 0 4px; color:#64748b; font-size:0.78rem; font-weight:600; letter-spacing:0.05em; text-transform:uppercase; }`,
    `h1 { margin:0; font-size:1.6rem; font-weight:800; color:#0f172a; }`,
    `.stats-grid { display:grid; grid-template-columns:repeat(4, minmax(200px,1fr)); gap:16px; }`,
    `.stat-card { display:flex; align-items:center; gap:16px; padding:20px; border-radius:16px; border:1px solid #e2e8f0; transition:all 0.2s; }`,
    `.stat-card:hover { box-shadow:0 8px 25px -5px rgba(0,0,0,0.08); }`,
    `.stat-card__icon { width:48px; height:48px; border-radius:14px; display:grid; place-items:center; flex-shrink:0; }`,
    `.stat-card__icon mat-icon { color:white; font-size:24px; }`,
    `.stat-card__icon.available { background:linear-gradient(135deg,#0ea5e9,#0284c7); }`,
    `.stat-card__icon.settled { background:linear-gradient(135deg,#10b981,#059669); }`,
    `.stat-card__icon.success { background:linear-gradient(135deg,#6366f1,#4f46e5); }`,
    `.stat-card__icon.failed { background:linear-gradient(135deg,#ef4444,#dc2626); }`,
    `.stat-card__label { color:#64748b; font-size:0.78rem; font-weight:500; margin-bottom:6px; }`,
    `.stat-card__value { font-size:1.25rem; font-weight:800; color:#0f172a; }`,
    `.table-panel { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:20px; }`,
    `.table-panel__header { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:16px; }`,
    `.table-panel__header h2 { margin:0; font-size:1.1rem; font-weight:700; }`,
    `.actions { display:flex; gap:8px; flex-wrap:wrap; }`,
    `table { width:100%; border-collapse:collapse; }`,
    `th, td { padding:12px 10px; border-bottom:1px solid #f1f5f9; text-align:start; font-size:0.88rem; }`,
    `th { color:#475569; font-size:0.78rem; font-weight:600; text-transform:uppercase; letter-spacing:0.03em; }`,
    `.mono { font-family:monospace; font-size:0.82rem; direction:ltr; }`,
    `.status-badge { display:inline-flex; align-items:center; padding:4px 12px; border-radius:999px; font-size:0.72rem; font-weight:700; }`,
    `.status-SUCCESS, .status-VERIFIED { background:#dcfce7; color:#166534; }`,
    `.status-FAILED, .status-VERIFY_FAILED, .status-REQUEST_FAILED, .status-CALLBACK_FAILED, .status-CANCELLED, .status-CANCELED, .status-EXPIRED, .status-UNKNOWN { background:#fee2e2; color:#991b1b; }`,
    `.status-PENDING, .status-CREATED, .status-PAYMENT_REQUESTED, .status-REDIRECTED_TO_BANK, .status-CALLBACK_RECEIVED, .status-VERIFYING { background:#fef3c7; color:#92400e; }`,
    `.empty-state { text-align:center; color:#94a3b8; padding:32px; }`,
    `@media (max-width: 900px) { .stats-grid { grid-template-columns:repeat(2, minmax(160px,1fr)); } .table-panel__header { flex-direction:column; align-items:flex-start; } }`,
    `@media (max-width: 560px) { .stats-grid { grid-template-columns:1fr; } }`,
  ]
})
export class MerchantDashboard implements OnInit {
  private readonly http = inject(HttpClient);
  readonly summary = signal<MerchantDashboardSummary>({ availableForSettlement: 0, settledAmount: 0, successfulTransactions: 0, failedTransactions: 0 });
  readonly transactions = signal<MerchantDashboardTransaction[]>([]);
  readonly period = signal('today');

  ngOnInit(): void {
    this.loadDashboard();
  }

  onPeriodChange(value: string): void {
    this.period.set(value);
    this.loadDashboard();
  }

  private loadDashboard(): void {
    this.http.get<{ data: { summary: MerchantDashboardSummary; transactions: MerchantDashboardTransaction[]; period: string } }>('/api/v1/merchant/dashboard', { params: { period: this.period() } }).subscribe({
      next: (response) => {
        this.summary.set(response.data.summary ?? this.summary());
        this.transactions.set(response.data.transactions ?? []);
      },
      error: () => {},
    });
  }
}
