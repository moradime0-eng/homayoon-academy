import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { HttpClient, HttpParams } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe, SmartDatePipe, jalaliToIso } from '../../shared/pipes/smart-date.pipe';
import { AppPaginatorIntl } from '../../core/i18n/paginator-intl';

interface MerchantTransactionItem {
  _id: string;
  authority: string;
  merchantOrderId?: string;
  orderId?: string;
  amount: number;
  status: string;
  settlementStatus: string;
  gatewayId: string;
  terminalId?: string;
  createdAt: string;
  referenceNumber?: string;
}

@Component({
  selector: 'app-merchant-transactions',
  standalone: true,
  providers: [{ provide: MatPaginatorIntl, useClass: AppPaginatorIntl }],
  imports: [CommonModule, FormsModule, TranslatePipe, MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatMenuModule, MatSelectModule, MatPaginatorModule, SmartCurrencyPipe, SmartDatePipe],
  template: `
    <div class="page-shell">
      <div class="header-row">
        <h1>{{ 'merchant.transactions.title' | translate }}</h1>
        <button mat-stroked-button [matMenuTriggerFor]="exportMenu" [disabled]="exporting()">
          @if (exporting()) {
            <mat-icon class="spin">sync</mat-icon>
          } @else {
            <mat-icon>download</mat-icon>
          }
          {{ 'merchant.transactions.export' | translate }}
        </button>
        <mat-menu #exportMenu="matMenu">
          <button mat-menu-item (click)="exportFile('xlsx')">
            <mat-icon>table_chart</mat-icon> Excel (.xlsx)
          </button>
          <button mat-menu-item (click)="exportFile('csv')">
            <mat-icon>description</mat-icon> CSV (.csv)
          </button>
        </mat-menu>
      </div>

      <div class="filters">
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.search' | translate }}</mat-label>
          <input matInput [(ngModel)]="searchText" (keyup.enter)="loadTransactions()" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.paymentStatus' | translate }}</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="loadTransactions()">
            <mat-option value="">{{ 'common.all' | translate }}</mat-option>
            <mat-option value="CREATED">{{ 'merchant.transactionStatus.CREATED' | translate }}</mat-option>
            <mat-option value="PAYMENT_REQUESTED">{{ 'merchant.transactionStatus.PAYMENT_REQUESTED' | translate }}</mat-option>
            <mat-option value="REDIRECTED_TO_BANK">{{ 'merchant.transactionStatus.REDIRECTED_TO_BANK' | translate }}</mat-option>
            <mat-option value="CALLBACK_RECEIVED">{{ 'merchant.transactionStatus.CALLBACK_RECEIVED' | translate }}</mat-option>
            <mat-option value="VERIFYING">{{ 'merchant.transactionStatus.VERIFYING' | translate }}</mat-option>
            <mat-option value="SUCCESS">{{ 'merchant.transactionStatus.SUCCESS' | translate }}</mat-option>
            <mat-option value="VERIFIED">{{ 'merchant.transactionStatus.VERIFIED' | translate }}</mat-option>
            <mat-option value="FAILED">{{ 'merchant.transactionStatus.FAILED' | translate }}</mat-option>
            <mat-option value="REQUEST_FAILED">{{ 'merchant.transactionStatus.REQUEST_FAILED' | translate }}</mat-option>
            <mat-option value="VERIFY_FAILED">{{ 'merchant.transactionStatus.VERIFY_FAILED' | translate }}</mat-option>
            <mat-option value="CALLBACK_FAILED">{{ 'merchant.transactionStatus.CALLBACK_FAILED' | translate }}</mat-option>
            <mat-option value="CANCELLED">{{ 'merchant.transactionStatus.CANCELLED' | translate }}</mat-option>
            <mat-option value="EXPIRED">{{ 'merchant.transactionStatus.EXPIRED' | translate }}</mat-option>
            <mat-option value="UNKNOWN">{{ 'merchant.transactionStatus.UNKNOWN' | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.settlementStatus' | translate }}</mat-label>
          <mat-select [(ngModel)]="settlementStatusFilter" (selectionChange)="loadTransactions()">
            <mat-option value="">{{ 'common.all' | translate }}</mat-option>
            <mat-option value="UNSETTLED">{{ 'merchant.settlementStatus.UNSETTLED' | translate }}</mat-option>
            <mat-option value="SETTLING">{{ 'merchant.settlementStatus.SETTLING' | translate }}</mat-option>
            <mat-option value="SETTLED">{{ 'merchant.settlementStatus.SETTLED' | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.minAmount' | translate }}</mat-label>
          <input matInput type="number" [(ngModel)]="amountMin" (keyup.enter)="loadTransactions()" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.maxAmount' | translate }}</mat-label>
          <input matInput type="number" [(ngModel)]="amountMax" (keyup.enter)="loadTransactions()" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.fromDate' | translate }}</mat-label>
          <input matInput [(ngModel)]="dateFrom" placeholder="1405/06/28" (change)="loadTransactions()" />
          <mat-hint>yyyy/mm/dd</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.toDate' | translate }}</mat-label>
          <input matInput [(ngModel)]="dateTo" placeholder="1405/06/28" (change)="loadTransactions()" />
          <mat-hint>yyyy/mm/dd</mat-hint>
        </mat-form-field>
      </div>

      <mat-card class="table-card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{{ 'merchant.transactions.paymentId' | translate }}</th>
                <th>{{ 'merchant.transactions.orderId' | translate }}</th>
                <th>{{ 'merchant.transactions.amount' | translate }}</th>
                <th>{{ 'merchant.transactions.paymentStatus' | translate }}</th>
                <th>{{ 'merchant.transactions.settlementStatus' | translate }}</th>
                <th>{{ 'merchant.transactions.gateway' | translate }}</th>
                <th>{{ 'merchant.transactions.terminal' | translate }}</th>
                <th>{{ 'merchant.transactions.date' | translate }}</th>
                <th>{{ 'merchant.transactions.referenceId' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (tx of transactions(); track tx._id) {
                <tr>
                  <td class="mono">{{ tx.authority }}</td>
                  <td>{{ tx.merchantOrderId || tx.orderId || '-' }}</td>
                  <td>{{ tx.amount | smartCurrency }}</td>
                  <td><span class="status-badge" [ngClass]="'status-' + tx.status">{{ 'merchant.transactionStatus.' + tx.status | translate }}</span></td>
                  <td><span class="status-badge" [ngClass]="'status-' + tx.settlementStatus">{{ 'merchant.settlementStatus.' + tx.settlementStatus | translate }}</span></td>
                  <td>{{ tx.gatewayId }}</td>
                  <td class="mono">{{ tx.terminalId || '-' }}</td>
                  <td>{{ tx.createdAt | smartDate:'medium' }}</td>
                  <td class="mono">{{ tx.referenceNumber || '-' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="9" class="empty-state">{{ 'merchant.transactions.noResults' | translate }}</td></tr>
              }
            </tbody>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageSize]="pageSize()" [pageIndex]="pageIndex()" [pageSizeOptions]="[10,20,50]" (page)="pageChange($event)" showFirstLastButtons />
      </mat-card>
    </div>
  `,
  styles: [
    `:host { display:block; }`,
    `.page-shell { display:flex; flex-direction:column; gap:16px; }`,
    `.header-row h1 { margin:0; font-size:1.6rem; font-weight:800; color:#0f172a; }`,
    `.filters { display:flex; flex-wrap:wrap; gap:12px; align-items:center; }`,
    `mat-form-field { min-width:170px; }`,
    `.table-card { border-radius:16px; padding:0; overflow:hidden; }`,
    `.table-wrap { overflow:auto; }`,
    `table { width:100%; border-collapse:collapse; }`,
    `th, td { text-align:start; padding:12px 14px; border-bottom:1px solid #f1f5f9; font-size:0.88rem; }`,
    `th { color:#475569; font-size:0.75rem; font-weight:600; text-transform:uppercase; letter-spacing:0.03em; background:#f8fafc; }`,
    `.mono { font-family:monospace; font-size:0.82rem; direction:ltr; }`,
    `.status-badge { display:inline-flex; padding:4px 12px; border-radius:999px; font-size:0.72rem; font-weight:700; }`,
    `.status-SUCCESS, .status-SETTLED, .status-VERIFIED { background:#dcfce7; color:#166534; }`,
    `.status-FAILED, .status-VERIFY_FAILED, .status-REQUEST_FAILED, .status-CALLBACK_FAILED, .status-CANCELLED, .status-CANCELED, .status-UNSETTLED, .status-EXPIRED, .status-UNKNOWN { background:#fee2e2; color:#991b1b; }`,
    `.status-PENDING, .status-SETTLING, .status-CREATED, .status-PREPARING, .status-PAYMENT_REQUESTED, .status-REDIRECTED_TO_BANK, .status-CALLBACK_RECEIVED, .status-VERIFYING { background:#fef3c7; color:#92400e; }`,
    `.empty-state { text-align:center; color:#94a3b8; padding:32px; }`,
    `.spin { animation: spin 1s linear infinite; }`,
    `@keyframes spin { to { transform: rotate(360deg); } }`,
  ]
})
export class MerchantTransactions implements OnInit {
  private readonly http = inject(HttpClient);
  readonly transactions = signal<MerchantTransactionItem[]>([]);
  readonly total = signal(0);
  readonly pageSize = signal(20);
  readonly pageIndex = signal(0);
  searchText = '';
  statusFilter = '';
  settlementStatusFilter = '';
  amountMin = '';
  amountMax = '';
  dateFrom = '';  // Jalali format: yyyy/mm/dd
  dateTo = '';    // Jalali format: yyyy/mm/dd

  loadTransactions(): void {
    let params = new HttpParams()
      .set('page', (this.pageIndex() + 1).toString())
      .set('pageSize', this.pageSize().toString());

    if (this.statusFilter) params = params.set('status', this.statusFilter);
    if (this.settlementStatusFilter) params = params.set('settlementStatus', this.settlementStatusFilter);
    if (this.amountMin) params = params.set('amountMin', this.amountMin);
    if (this.amountMax) params = params.set('amountMax', this.amountMax);
    if (this.searchText) {
      params = params.set('orderId', this.searchText).set('paymentId', this.searchText);
    }

    if (this.dateFrom) {
      const iso = jalaliToIso(this.dateFrom);
      if (iso) params = params.set('from', iso);
    }
    if (this.dateTo) {
      const iso = jalaliToIso(this.dateTo);
      if (iso) params = params.set('to', iso);
    }

    this.http.get<{ data: { items: MerchantTransactionItem[]; total: number; page: number; pageSize: number } }>('/api/v1/merchant/transactions', { params }).subscribe((response) => {
      this.transactions.set(response.data.items ?? []);
      this.total.set(response.data.total ?? 0);
      this.pageSize.set(response.data.pageSize ?? 20);
      this.pageIndex.set((response.data.page ?? 1) - 1);
    });
  }

  pageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageIndex.set(event.pageIndex);
    this.loadTransactions();
  }

  ngOnInit(): void {
    this.loadTransactions();
  }

  exporting = signal(false);

  exportFile(format: 'xlsx' | 'csv'): void {
    this.exporting.set(true);
    const body: any = { format };
    if (this.statusFilter) body.status = this.statusFilter;
    if (this.settlementStatusFilter) body.settlementStatus = this.settlementStatusFilter;
    if (this.dateFrom) {
      const iso = jalaliToIso(this.dateFrom);
      if (iso) body.from = iso;
    }
    if (this.dateTo) {
      const iso = jalaliToIso(this.dateTo);
      if (iso) body.to = iso;
    }

    this.http.post<{ data: { jobId: string } }>('/api/v1/merchant/export/transactions', body).subscribe({
      next: (res) => this.pollAndDownload(res.data.jobId),
      error: () => { this.exporting.set(false); },
    });
  }

  private pollAndDownload(jobId: string): void {
    const poll = () => {
      this.http.get<{ data: { status: string; filename?: string } }>(`/api/v1/merchant/export/${jobId}/status`).subscribe({
        next: (res) => {
          if (res.data.status === 'done') {
            window.open(`/api/v1/merchant/export/${jobId}/download`, '_blank');
            this.exporting.set(false);
          } else if (res.data.status === 'error') {
            this.exporting.set(false);
          } else {
            setTimeout(poll, 1500);
          }
        },
        error: () => { this.exporting.set(false); },
      });
    };
    setTimeout(poll, 1000);
  }
}
