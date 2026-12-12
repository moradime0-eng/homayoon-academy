import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe, SmartDatePipe, jalaliToIso } from '../../shared/pipes/smart-date.pipe';
import { AppPaginatorIntl } from '../../core/i18n/paginator-intl';

interface MerchantSettlementItem {
  _id: string;
  merchantId: string;
  businessDate: string;
  amount: number;
  transactionCount: number;
  status: string;
  createdAt: string;
  settledAt?: string;
}

@Component({
  selector: 'app-merchant-settlements',
  standalone: true,
  providers: [{ provide: MatPaginatorIntl, useClass: AppPaginatorIntl }],
  imports: [CommonModule, FormsModule, TranslatePipe, MatCardModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatMenuModule, MatSelectModule, MatPaginatorModule, SmartCurrencyPipe, SmartDatePipe],
  template: `
    <div class="page-shell">
      <div class="header-row">
        <h1>{{ 'merchant.settlements.title' | translate }}</h1>
        <button mat-stroked-button [matMenuTriggerFor]="exportMenu" [disabled]="exporting()">
          @if (exporting()) {
            <mat-icon class="spin">sync</mat-icon>
          } @else {
            <mat-icon>download</mat-icon>
          }
          {{ 'merchant.settlements.export' | translate }}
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
          <mat-label>{{ 'merchant.settlements.status' | translate }}</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="loadSettlements()">
            <mat-option value="">{{ 'common.all' | translate }}</mat-option>
            <mat-option value="UNSETTLED">{{ 'merchant.settlementStatus.UNSETTLED' | translate }}</mat-option>
            <mat-option value="SETTLING">{{ 'merchant.settlementStatus.SETTLING' | translate }}</mat-option>
            <mat-option value="SETTLED">{{ 'merchant.settlementStatus.SETTLED' | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.fromDate' | translate }}</mat-label>
          <input matInput [(ngModel)]="dateFrom" placeholder="1405/06/28" (keyup.enter)="loadSettlements()" />
          <mat-hint>yyyy/mm/dd</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ 'merchant.transactions.toDate' | translate }}</mat-label>
          <input matInput [(ngModel)]="dateTo" placeholder="1405/06/28" (keyup.enter)="loadSettlements()" />
          <mat-hint>yyyy/mm/dd</mat-hint>
        </mat-form-field>
      </div>

      <mat-card class="table-card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{{ 'merchant.settlements.settlementId' | translate }}</th>
                <th>{{ 'merchant.settlements.businessDate' | translate }}</th>
                <th>{{ 'merchant.settlements.amount' | translate }}</th>
                <th>{{ 'merchant.settlements.transactionCount' | translate }}</th>
                <th>{{ 'merchant.settlements.status' | translate }}</th>
                <th>{{ 'merchant.settlements.createdAt' | translate }}</th>
                <th>{{ 'merchant.settlements.settledAt' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (batch of settlements(); track batch._id) {
                <tr>
                  <td class="mono">{{ batch._id }}</td>
                  <td>{{ batch.businessDate | smartDate:'yyyy/MM/dd' }}</td>
                  <td>{{ batch.amount | smartCurrency }}</td>
                  <td>{{ batch.transactionCount }}</td>
                  <td><span class="status-badge" [ngClass]="'status-' + batch.status">{{ 'merchant.settlementStatus.' + batch.status | translate }}</span></td>
                  <td>{{ batch.createdAt | smartDate:'yyyy/MM/dd HH:mm' }}</td>
                  <td>{{ batch.settledAt ? (batch.settledAt | smartDate:'yyyy/MM/dd HH:mm') : '-' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="empty-state">{{ 'merchant.settlements.noResults' | translate }}</td></tr>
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
    `mat-form-field { min-width:180px; }`,
    `.table-card { border-radius:16px; padding:0; overflow:hidden; }`,
    `.table-wrap { overflow:auto; }`,
    `table { width:100%; border-collapse:collapse; }`,
    `th, td { text-align:start; padding:12px 14px; border-bottom:1px solid #f1f5f9; font-size:0.88rem; }`,
    `th { color:#475569; font-size:0.75rem; font-weight:600; text-transform:uppercase; letter-spacing:0.03em; background:#f8fafc; }`,
    `.mono { font-family:monospace; font-size:0.82rem; direction:ltr; }`,
    `.status-badge { display:inline-flex; padding:4px 12px; border-radius:999px; font-size:0.72rem; font-weight:700; }`,
    `.status-SETTLED { background:#dcfce7; color:#166534; }`,
    `.status-SETTLING, .status-PREPARING { background:#fef3c7; color:#92400e; }`,
    `.status-FAILED, .status-CANCELLED { background:#fee2e2; color:#991b1b; }`,
    `.status-UNSETTLED { background:#e2e8f0; color:#334155; }`,
    `.empty-state { text-align:center; color:#94a3b8; padding:32px; }`,
    `.spin { animation: spin 1s linear infinite; }`,
    `@keyframes spin { to { transform: rotate(360deg); } }`,
  ]
})
export class MerchantSettlements implements OnInit {
  private readonly http = inject(HttpClient);
  readonly settlements = signal<MerchantSettlementItem[]>([]);
  readonly total = signal(0);
  readonly pageSize = signal(20);
  readonly pageIndex = signal(0);
  statusFilter = '';
  dateFrom = '';  // Jalali: yyyy/mm/dd
  dateTo = '';    // Jalali: yyyy/mm/dd

  loadSettlements(): void {
    let params = new HttpParams()
      .set('page', (this.pageIndex() + 1).toString())
      .set('pageSize', this.pageSize().toString());

    if (this.statusFilter) params = params.set('status', this.statusFilter);
    if (this.dateFrom) {
      const iso = jalaliToIso(this.dateFrom);
      if (iso) params = params.set('dateFrom', iso);
    }
    if (this.dateTo) {
      const iso = jalaliToIso(this.dateTo);
      if (iso) params = params.set('dateTo', iso);
    }

    this.http.get<{ data: { items: MerchantSettlementItem[]; total: number; page: number; pageSize: number } }>('/api/v1/merchant/settlements', { params }).subscribe((response) => {
      this.settlements.set(response.data.items ?? []);
      this.total.set(response.data.total ?? 0);
      this.pageSize.set(response.data.pageSize ?? 20);
      this.pageIndex.set((response.data.page ?? 1) - 1);
    });
  }

  pageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageIndex.set(event.pageIndex);
    this.loadSettlements();
  }

  ngOnInit(): void {
    this.loadSettlements();
  }

  exporting = signal(false);

  exportFile(format: 'xlsx' | 'csv'): void {
    this.exporting.set(true);
    const body: any = { format };
    if (this.statusFilter) body.status = this.statusFilter;
    if (this.dateFrom) {
      const iso = jalaliToIso(this.dateFrom);
      if (iso) body.dateFrom = iso;
    }
    if (this.dateTo) {
      const iso = jalaliToIso(this.dateTo);
      if (iso) body.dateTo = iso;
    }

    this.http.post<{ data: { jobId: string } }>('/api/v1/merchant/export/settlements', body).subscribe({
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
