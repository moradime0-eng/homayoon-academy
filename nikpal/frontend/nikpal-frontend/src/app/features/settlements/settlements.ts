import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { SmartCurrencyPipe, SmartDatePipe, jalaliToIso } from '../../shared/pipes/smart-date.pipe';
import { SettlementService, SettlementBatch, SettlementSummary } from './settlement.service';
import { PaymentService } from '../payment/payment.service';
import { ConfirmDialog } from './confirm-dialog';
import { FailDialog } from './fail-dialog';
import { DetailDrawer } from './detail-drawer';
import { AppPaginatorIntl } from '../../core/i18n/paginator-intl';

@Component({
  selector: 'app-settlements',
  standalone: true,
  providers: [{ provide: MatPaginatorIntl, useClass: AppPaginatorIntl }],
  imports: [
    CommonModule, FormsModule, TranslatePipe,
    MatPaginatorModule, MatButtonModule,
    MatIconModule, MatCardModule, MatProgressSpinnerModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTooltipModule, MatDialogModule, MatSnackBarModule,
    SmartDatePipe, SmartCurrencyPipe,
  ],
  styles: [`
    :host { display: block; direction: rtl; padding: 24px; max-width: 1200px; margin: 0 auto; }
    .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
    .page-header__left { display: flex; align-items: center; gap: 12px; }
    .page-header h1 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .page-header mat-icon { color: #00a86b; font-size: 32px; width: 32px; height: 32px; }
    .summary-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; margin-bottom: 24px; }
    .summary-card { padding: 18px; border-radius: 16px; border: 1px solid #e8ecf1; display: flex; flex-direction: column; gap: 8px; }
    .summary-card__icon { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; }
    .summary-card__icon mat-icon { font-size: 20px; width: 20px; height: 20px; }
    .summary-card__label { font-size: 0.75rem; color: #64748b; font-weight: 600; }
    .summary-card__value { font-size: 1.3rem; font-weight: 800; color: #0f172a; }
    .summary-card__value.prepared { color: #ea580c; }
    .summary-card__value.processing { color: #2563eb; }
    .summary-card__value.settled { color: #16a34a; }
    .summary-card__value.pending { color: #7c3aed; }
    .filters-bar { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; align-items: center; }
    .filters-bar mat-form-field { min-width: 150px; }
    .filters-bar .range-field { max-width: 150px; }
    .settlement-grid { display: flex; flex-direction: column; gap: 12px; }
    .settlement-card { padding: 18px 20px; border-radius: 16px; border: 1px solid #e8ecf1; transition: box-shadow 0.2s; }
    .settlement-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .settlement-card__top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .settlement-card__merchant { display: flex; align-items: center; gap: 10px; }
    .merchant-avatar { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; color: #fff; font-weight: 700; font-size: 1rem; flex-shrink: 0; }
    .merchant-avatar.m0 { background: linear-gradient(135deg, #0ea5e9, #6366f1); }
    .merchant-avatar.m1 { background: linear-gradient(135deg, #f59e0b, #ef4444); }
    .merchant-avatar.m2 { background: linear-gradient(135deg, #10b981, #06b6d4); }
    .merchant-avatar.m3 { background: linear-gradient(135deg, #8b5cf6, #ec4899); }
    .settlement-card__name { font-weight: 700; color: #0f172a; font-size: 0.95rem; }
    .settlement-card__date { color: #64748b; font-size: 0.78rem; }
    .settlement-card__status { font-size: 0.72rem; font-weight: 700; padding: 4px 12px; border-radius: 999px; }
    .st-PREPARED { background: #fff3e0; color: #e65100; }
    .st-PROCESSING { background: #e3f2fd; color: #1565c0; }
    .st-SETTLED { background: #e8f5e9; color: #2e7d32; }
    .st-FAILED { background: #ffebee; color: #c62828; }
    .st-CANCELLED { background: #f3e5f5; color: #6a1b9a; }
    .settlement-card__meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin-bottom: 12px; }
    .meta-item { display: flex; flex-direction: column; gap: 2px; }
    .meta-item__label { font-size: 0.68rem; color: #94a3b8; font-weight: 600; text-transform: uppercase; }
    .meta-item__value { font-size: 0.9rem; color: #0f172a; font-weight: 600; }
    .meta-item__value.amount { color: #00a86b; font-weight: 800; font-size: 1rem; }
    .meta-item__value.fee { color: #dc2626; font-weight: 600; }
    .meta-item__value.net { color: #16a34a; font-weight: 800; }
    .settlement-card__actions { display: flex; gap: 8px; align-items: center; justify-content: flex-end; border-top: 1px solid #f1f5f9; padding-top: 12px; }
    .settlement-card__actions button { display: flex; align-items: center; gap: 6px; }
    .empty-state { text-align: center; padding: 48px; color: #64748b; }
    .empty-state mat-icon { font-size: 48px; width: 48px; height: 48px; color: #cbd5e1; }
    .empty-state p { margin-top: 16px; }
    .loading { display: flex; justify-content: center; padding: 48px; }
    @media (max-width: 768px) { :host { padding: 16px; } .summary-grid { grid-template-columns: 1fr 1fr; } .settlement-card__meta { grid-template-columns: 1fr 1fr; } }
  `],
  template: `
    <div class="page-header">
      <div class="page-header__left">
        <mat-icon>account_balance</mat-icon>
        <h1>{{ 'settlement.page.title' | translate }}</h1>
      </div>
      <button mat-flat-button color="primary" (click)="runNow()" [disabled]="running()">
        @if (running()) { <mat-spinner diameter="20"></mat-spinner> } @else { <mat-icon>play_arrow</mat-icon> }
        {{ 'settlement.page.runNow' | translate }}
      </button>
    </div>

    @if (!loading()) {
      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-card__icon" style="background:#fff3e0"><mat-icon style="color:#ea580c">pending_actions</mat-icon></div>
          <span class="summary-card__label">{{ 'settlement.page.prepared' | translate }}</span>
          <span class="summary-card__value prepared">{{ summary().prepared | number }}</span>
        </div>
        <div class="summary-card">
          <div class="summary-card__icon" style="background:#e3f2fd"><mat-icon style="color:#2563eb">sync</mat-icon></div>
          <span class="summary-card__label">{{ 'settlement.page.processing' | translate }}</span>
          <span class="summary-card__value processing">{{ summary().processing | number }}</span>
        </div>
        <div class="summary-card">
          <div class="summary-card__icon" style="background:#e8f5e9"><mat-icon style="color:#16a34a">check_circle</mat-icon></div>
          <span class="summary-card__label">{{ 'settlement.page.settledToday' | translate }}</span>
          <span class="summary-card__value settled">{{ summary().settledToday | number }}</span>
        </div>
        <div class="summary-card">
          <div class="summary-card__icon" style="background:#f3e8ff"><mat-icon style="color:#7c3aed">payments</mat-icon></div>
          <span class="summary-card__label">{{ 'settlement.page.pendingAmount' | translate }}</span>
          <span class="summary-card__value pending">{{ summary().pendingAmount | smartCurrency }}</span>
        </div>
      </div>
    }

    <div class="filters-bar">
      <mat-form-field appearance="outline">
        <mat-label>{{ 'settlement.page.merchantFilter' | translate }}</mat-label>
        <mat-select [(ngModel)]="filterMerchant" multiple (selectionChange)="applyFilters()">
          @for (m of merchants(); track m.merchantId) { <mat-option [value]="m.merchantId">{{ m.businessName }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>{{ 'settlement.page.statusFilter' | translate }}</mat-label>
        <mat-select [(ngModel)]="filterStatus" (selectionChange)="applyFilters()">
          <mat-option value="">{{ 'settlement.page.allStatuses' | translate }}</mat-option>
          @for (s of ['PREPARED','PROCESSING','SETTLED','FAILED','CANCELLED']; track s) {
            <mat-option [value]="s">{{ 'settlement.status.' + s | translate }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" class="range-field">
        <mat-label>{{ 'settlement.page.dateFrom' | translate }}</mat-label>
        <input matInput [(ngModel)]="filterDateFrom" placeholder="1405/06/28" (keyup.enter)="applyFilters()" />
        <mat-hint>yyyy/mm/dd</mat-hint>
      </mat-form-field>
      <mat-form-field appearance="outline" class="range-field">
        <mat-label>{{ 'settlement.page.dateTo' | translate }}</mat-label>
        <input matInput [(ngModel)]="filterDateTo" placeholder="1405/06/28" (keyup.enter)="applyFilters()" />
        <mat-hint>yyyy/mm/dd</mat-hint>
      </mat-form-field>
      <button mat-stroked-button (click)="resetFilters()"><mat-icon>refresh</mat-icon> {{ 'common.reset' | translate }}</button>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="40"></mat-spinner></div>
    } @else if (batches().length === 0) {
      <mat-card class="empty-state"><mat-icon>account_balance</mat-icon><p>{{ 'settlement.page.empty' | translate }}</p></mat-card>
    } @else {
      <div class="settlement-grid">
        @for (b of batches(); track b._id; let i = $index) {
          <mat-card class="settlement-card">
            <div class="settlement-card__top">
              <div class="settlement-card__merchant">
                <div class="merchant-avatar m{{ i % 4 }}">{{ getMerchantName(b.merchantId).charAt(0) }}</div>
                <div>
                  <div class="settlement-card__name">{{ getMerchantName(b.merchantId) }}</div>
                  <div class="settlement-card__date">{{ b.businessDate }}</div>
                </div>
              </div>
              <span class="settlement-card__status st-{{ b.status }}">{{ 'settlement.status.' + b.status | translate }}</span>
            </div>
            <div class="settlement-card__meta">
              <div class="meta-item"><span class="meta-item__label">{{ 'settlement.page.colAmount' | translate }}</span><span class="meta-item__value amount">{{ b.amount | smartCurrency }}</span></div>
              <div class="meta-item"><span class="meta-item__label">کارمزد تراکنش‌ها</span><span class="meta-item__value fee">{{ (b.totalTransactionFee || 0) | smartCurrency }}</span></div>
              <div class="meta-item"><span class="meta-item__label">کارمزد تسویه</span><span class="meta-item__value fee">{{ calcFee(b.amount - (b.totalTransactionFee || 0)) | smartCurrency }}</span></div>
              <div class="meta-item"><span class="meta-item__label">خالص قابل تسویه</span><span class="meta-item__value net">{{ calcNet(b) | smartCurrency }}</span></div>
              <div class="meta-item"><span class="meta-item__label">{{ 'settlement.page.colTxCount' | translate }}</span><span class="meta-item__value">{{ b.transactionCount }}</span></div>
              <div class="meta-item"><span class="meta-item__label">{{ 'settlement.page.colCreatedAt' | translate }}</span><span class="meta-item__value">{{ b.createdAt | smartDate:'medium' }}</span></div>
              @if (b.settledAt) { <div class="meta-item"><span class="meta-item__label">{{ 'settlement.page.colSettledAt' | translate }}</span><span class="meta-item__value">{{ b.settledAt | smartDate:'medium' }}</span></div> }
              @if (b.referenceNumber) { <div class="meta-item"><span class="meta-item__label">{{ 'settlement.page.colRef' | translate }}</span><span class="meta-item__value" dir="ltr">{{ b.referenceNumber }}</span></div> }
            </div>
            <div class="settlement-card__actions">
              @if (b.status === 'PREPARED' || b.status === 'PROCESSING') {
                <button mat-flat-button color="primary" (click)="confirmSettlement(b)"><mat-icon>check_circle</mat-icon> {{ 'settlement.page.confirmBtn' | translate }}</button>
                <button mat-stroked-button color="warn" (click)="markFailed(b)"><mat-icon>cancel</mat-icon> {{ 'settlement.page.markFailed' | translate }}</button>
              }
              <button mat-stroked-button (click)="viewDetails(b)"><mat-icon>receipt_long</mat-icon> مشاهده تراکنش‌ها</button>
            </div>
          </mat-card>
        }
      </div>
      <mat-paginator [length]="total()" [pageIndex]="page() - 1" [pageSize]="pageSize()" [pageSizeOptions]="[10, 20, 50]" (page)="onPageChange($event)" showFirstLastButtons dir="rtl" />
    }
  `,
})
export class Settlements implements OnInit {
  private readonly settlementService = inject(SettlementService);
  private readonly paymentService = inject(PaymentService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);

  displayedColumns = ['merchantId', 'businessDate', 'amount', 'transactionCount', 'status', 'createdAt', 'settledAt', 'referenceNumber', 'actions'];
  batches = signal<SettlementBatch[]>([]);
  total = signal(0);
  page = signal(1);
  pageSize = signal(20);
  loading = signal(true);
  running = signal(false);
  summary = signal<SettlementSummary>({ prepared: 0, processing: 0, settledToday: 0, pendingAmount: 0 });
  merchants = signal<{ merchantId: string; businessName: string }[]>([]);

  filterMerchant: string[] = [];
  filterStatus = '';
  filterDateFrom = '';
  filterDateTo = '';
  feePercent = 1.5;
  feeFixed = 0;

  ngOnInit(): void {
    this.restoreState();
    this.loadMerchants();
    this.loadSummary();
    this.loadBatches();
    this.loadFeeSettings();
  }

  private saveState(): void {
    const state = {
      page: this.page(),
      pageSize: this.pageSize(),
      filterMerchant: this.filterMerchant,
      filterStatus: this.filterStatus,
      filterDateFrom: this.filterDateFrom,
      filterDateTo: this.filterDateTo,
    };
    sessionStorage.setItem('settlement-list-state', JSON.stringify(state));
  }

  private restoreState(): void {
    try {
      const raw = sessionStorage.getItem('settlement-list-state');
      if (!raw) return;
      const state = JSON.parse(raw) as {
        page?: number;
        pageSize?: number;
        filterMerchant?: string[];
        filterStatus?: string;
        filterDateFrom?: string;
        filterDateTo?: string;
      };
      if (state.page) this.page.set(state.page);
      if (state.pageSize) this.pageSize.set(state.pageSize);
      this.filterMerchant = state.filterMerchant ?? [];
      this.filterStatus = state.filterStatus ?? '';
      this.filterDateFrom = state.filterDateFrom ?? '';
      this.filterDateTo = state.filterDateTo ?? '';
    } catch {
      sessionStorage.removeItem('settlement-list-state');
    }
  }

  loadFeeSettings(): void {
    this.settlementService.getFeeSettings().subscribe({
      next: (res) => { if (res.data?.feePercent !== undefined) this.feePercent = res.data.feePercent; if (res.data?.feeFixed !== undefined) this.feeFixed = res.data.feeFixed; },
      error: () => {},
    });
  }

  calcFee(amount: number): number {
    return Math.round(amount * this.feePercent / 100) + this.feeFixed;
  }

  calcNet(b: SettlementBatch): number {
    const afterTxFee = Math.max(0, b.amount - (b.totalTransactionFee || 0));
    const settlementFee = this.calcFee(afterTxFee);
    return Math.max(0, afterTxFee - settlementFee);
  }

  loadMerchants(): void {
    this.paymentService.listMerchants().subscribe({
      next: (res) => this.merchants.set(res.data),
      error: () => {},
    });
  }

  loadSummary(): void {
    this.settlementService.summary().subscribe({
      next: (res) => this.summary.set(res.data),
      error: () => {},
    });
  }

  loadBatches(): void {
    this.loading.set(true);
    this.settlementService.list({
      page: this.page(),
      pageSize: this.pageSize(),
      merchantId: this.filterMerchant.length > 0 ? this.filterMerchant.join(',') : undefined,
      status: this.filterStatus || undefined,
      dateFrom: this.filterDateFrom ? (jalaliToIso(this.filterDateFrom) || this.filterDateFrom) : undefined,
      dateTo: this.filterDateTo ? (jalaliToIso(this.filterDateTo) || this.filterDateTo) : undefined,
    }).subscribe({
      next: (res) => {
        this.batches.set(res.data.items);
        this.total.set(res.data.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  getMerchantName(id: string): string {
    return this.merchants().find(m => m.merchantId === id)?.businessName ?? id;
  }

  applyFilters(): void {
    this.page.set(1);
    this.saveState();
    this.loadBatches();
    this.loadSummary();
  }

  resetFilters(): void {
    this.filterMerchant = [];
    this.filterStatus = '';
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.page.set(1);
    this.saveState();
    this.loadBatches();
  }

  onPageChange(event: PageEvent): void {
    this.page.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.saveState();
    this.loadBatches();
  }

  runNow(): void {
    this.running.set(true);
    this.settlementService.runNow().subscribe({
      next: (res) => {
        this.running.set(false);
        const data = res.data;
        if (data.skipped) {
          this.snack.open(this.translate.instant('settlement.page.alreadyPrepared'), '', { duration: 3000, direction: 'rtl' });
        } else {
          this.snack.open(this.translate.instant('settlement.page.runSuccess', { count: data.batches.length }), '', { duration: 5000, direction: 'rtl' });
        }
        this.loadBatches();
        this.loadSummary();
      },
      error: (err) => {
        this.running.set(false);
        this.snack.open(err?.error?.message || this.translate.instant('settlement.page.runError'), '', { duration: 5000, direction: 'rtl' });
      },
    });
  }

  confirmSettlement(batch: SettlementBatch): void {
    const afterTxFee = Math.max(0, batch.amount - (batch.totalTransactionFee || 0));
    const fee = this.calcFee(afterTxFee);
    const net = Math.max(0, afterTxFee - fee);
    const dialogRef = this.dialog.open(ConfirmDialog, {
      data: { batch, merchantName: this.getMerchantName(batch.merchantId), fee, net, feePercent: this.feePercent },
      width: '520px', direction: 'rtl',
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result?.confirmed) {
        this.settlementService.confirm(batch._id, result.referenceNumber, result.actualSettledAmount).subscribe({
          next: () => {
            this.snack.open(this.translate.instant('settlement.page.confirmSuccess'), '', { duration: 3000, direction: 'rtl' });
            this.loadBatches(); this.loadSummary();
          },
          error: (err) => this.snack.open(err?.error?.message || '', '', { duration: 5000, direction: 'rtl' }),
        });
      }
    });
  }

  markFailed(batch: SettlementBatch): void {
    const dialogRef = this.dialog.open(FailDialog, {
      data: { batch, merchantName: this.getMerchantName(batch.merchantId) },
      width: '400px', direction: 'rtl',
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result?.confirmed) {
        this.settlementService.fail(batch._id, result.reason).subscribe({
          next: () => {
            this.snack.open(this.translate.instant('settlement.page.failSuccess'), '', { duration: 3000, direction: 'rtl' });
            this.loadBatches(); this.loadSummary();
          },
          error: (err) => this.snack.open(err?.error?.message || '', '', { duration: 5000, direction: 'rtl' }),
        });
      }
    });
  }

  viewDetails(batch: SettlementBatch): void {
    this.saveState();
    void this.router.navigate(['/admin/settlements', batch._id]);
  }
}
