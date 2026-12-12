import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { PaymentService } from '../payment/payment.service';
import { SettlementBatch, SettlementService } from './settlement.service';
import { ReconciliationDetail } from './reconciliation-detail';
import { AppPaginatorIntl } from '../../core/i18n/paginator-intl';

@Component({
  selector: 'app-settlement-reconciliation',
  standalone: true,
  providers: [{ provide: MatPaginatorIntl, useClass: AppPaginatorIntl }],
  imports: [
    CommonModule, FormsModule, TranslatePipe, MatTableModule, MatPaginatorModule,
    MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatProgressSpinnerModule, MatSelectModule, MatSnackBarModule,
  ],
  styles: [`
    :host { display: block; direction: rtl; padding: 24px; }
    .header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
    .header mat-icon { color: #0f766e; font-size: 32px; width: 32px; height: 32px; }
    h1 { margin: 0; color: #0f172a; font-size: 1.5rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 20px; }
    .filters mat-form-field { min-width: 160px; }
    .table-wrap { overflow: auto; border: 1px solid #e2e8f0; border-radius: 10px; }
    table { width: 100%; min-width: 900px; }
    th { background: #f8fafc; color: #475569; font-weight: 600; white-space: nowrap; }
    td, th { padding: 12px 14px; text-align: right; }
    .amount { font-family: monospace; white-space: nowrap; }
    .difference { color: #b91c1c; font-weight: 700; }
    .matched { color: #15803d; font-weight: 700; }
    .status { display: inline-block; padding: 4px 9px; border-radius: 5px; font-size: .78rem; white-space: nowrap; }
    .status-MATCHED { background: #dcfce7; color: #166534; }
    .status-MISMATCH, .status-PENDING_REVIEW { background: #fee2e2; color: #991b1b; }
    .status-RESOLVED { background: #dbeafe; color: #1d4ed8; }
    .empty, .loading { padding: 52px; text-align: center; color: #64748b; }
  `],
  template: `
    <div class="header"><mat-icon>fact_check</mat-icon><h1>{{ 'reconciliation.title' | translate }}</h1></div>
    <div class="filters">
      <mat-form-field appearance="outline"><mat-label>{{ 'reconciliation.merchant' | translate }}</mat-label>
        <mat-select [(ngModel)]="merchantId" (selectionChange)="applyFilters()"><mat-option value="">{{ 'common.all' | translate }}</mat-option><mat-option *ngFor="let merchant of merchants()" [value]="merchant.merchantId">{{ merchant.businessName }}</mat-option></mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline"><mat-label>{{ 'reconciliation.statusLabel' | translate }}</mat-label>
        <mat-select [(ngModel)]="status" (selectionChange)="applyFilters()"><mat-option value="">{{ 'common.all' | translate }}</mat-option><mat-option value="MATCHED">{{ 'reconciliation.status.MATCHED' | translate }}</mat-option><mat-option value="PENDING_REVIEW">{{ 'reconciliation.status.PENDING_REVIEW' | translate }}</mat-option><mat-option value="RESOLVED">{{ 'reconciliation.status.RESOLVED' | translate }}</mat-option></mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline"><mat-label>{{ 'reconciliation.dateFrom' | translate }}</mat-label><input matInput type="date" [(ngModel)]="dateFrom" (change)="applyFilters()"></mat-form-field>
      <mat-form-field appearance="outline"><mat-label>{{ 'reconciliation.dateTo' | translate }}</mat-label><input matInput type="date" [(ngModel)]="dateTo" (change)="applyFilters()"></mat-form-field>
      <button mat-stroked-button (click)="resetFilters()"><mat-icon>refresh</mat-icon>{{ 'common.reset' | translate }}</button>
    </div>
    @if (loading()) { <div class="loading"><mat-spinner diameter="40"></mat-spinner></div> }
    @else if (!batches().length) { <div class="empty">{{ 'reconciliation.empty' | translate }}</div> }
    @else {
      <div class="table-wrap"><table mat-table [dataSource]="batches()">
        <ng-container matColumnDef="merchant"><th mat-header-cell *matHeaderCellDef>{{ 'reconciliation.merchant' | translate }}</th><td mat-cell *matCellDef="let batch">{{ merchantName(batch.merchantId) }}</td></ng-container>
        <ng-container matColumnDef="expected"><th mat-header-cell *matHeaderCellDef>{{ 'reconciliation.expected' | translate }}</th><td mat-cell *matCellDef="let batch" class="amount">{{ batch.expectedAmount | number }}</td></ng-container>
        <ng-container matColumnDef="actual"><th mat-header-cell *matHeaderCellDef>{{ 'reconciliation.actual' | translate }}</th><td mat-cell *matCellDef="let batch" class="amount">{{ batch.actualSettledAmount | number }}</td></ng-container>
        <ng-container matColumnDef="difference"><th mat-header-cell *matHeaderCellDef>{{ 'reconciliation.discrepancy' | translate }}</th><td mat-cell *matCellDef="let batch" class="amount" [class.difference]="batch.discrepancyAmount !== 0" [class.matched]="batch.discrepancyAmount === 0">{{ batch.discrepancyAmount | number }}</td></ng-container>
        <ng-container matColumnDef="status"><th mat-header-cell *matHeaderCellDef>{{ 'reconciliation.statusLabel' | translate }}</th><td mat-cell *matCellDef="let batch"><span class="status" [ngClass]="'status-' + batch.reconciliationStatus">{{ ('reconciliation.status.' + batch.reconciliationStatus) | translate }}</span></td></ng-container>
        <ng-container matColumnDef="settledAt"><th mat-header-cell *matHeaderCellDef>{{ 'reconciliation.settledAt' | translate }}</th><td mat-cell *matCellDef="let batch">{{ batch.settledAt | date:'yyyy/MM/dd HH:mm' }}</td></ng-container>
        <ng-container matColumnDef="actions"><th mat-header-cell *matHeaderCellDef></th><td mat-cell *matCellDef="let batch"><button mat-icon-button (click)="openDetails(batch)" [attr.aria-label]="'reconciliation.details' | translate"><mat-icon>visibility</mat-icon></button></td></ng-container>
        <tr mat-header-row *matHeaderRowDef="columns"></tr><tr mat-row *matRowDef="let row; columns: columns"></tr>
      </table></div>
      <mat-paginator [length]="total()" [pageSize]="pageSize" [pageSizeOptions]="[10, 20, 50]" (page)="pageChanged($event)" showFirstLastButtons dir="rtl"></mat-paginator>
    }
  `,
})
export class Reconciliation implements OnInit {
  private readonly service = inject(SettlementService);
  private readonly payment = inject(PaymentService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  readonly columns = ['merchant', 'expected', 'actual', 'difference', 'status', 'settledAt', 'actions'];
  readonly batches = signal<SettlementBatch[]>([]);
  readonly merchants = signal<Array<{ merchantId: string; businessName: string }>>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  page = 1;
  pageSize = 20;
  merchantId = '';
  status = '';
  dateFrom = '';
  dateTo = '';

  ngOnInit(): void { this.loadMerchants(); this.load(); }

  loadMerchants(): void { this.payment.listMerchants().subscribe({ next: (response) => this.merchants.set(response.data) }); }

  load(): void {
    this.loading.set(true);
    this.service.listReconciliations({ page: this.page, pageSize: this.pageSize, merchantId: this.merchantId, status: this.status, dateFrom: this.dateFrom, dateTo: this.dateTo }).subscribe({
      next: (response) => { this.batches.set(response.data.items); this.total.set(response.data.total); this.loading.set(false); },
      error: () => { this.loading.set(false); this.snack.open(this.translate.instant('common.serverError'), '', { duration: 3500, direction: 'rtl' }); },
    });
  }

  merchantName(id: string): string { return this.merchants().find((merchant) => merchant.merchantId === id)?.businessName ?? id; }
  applyFilters(): void { this.page = 1; this.load(); }
  resetFilters(): void { this.merchantId = ''; this.status = ''; this.dateFrom = ''; this.dateTo = ''; this.applyFilters(); }
  pageChanged(event: PageEvent): void { this.page = event.pageIndex + 1; this.pageSize = event.pageSize; this.load(); }

  openDetails(batch: SettlementBatch): void {
    this.service.reconciliationDetails(batch._id).subscribe({
      next: (response) => {
        const ref = this.dialog.open(ReconciliationDetail, { width: '760px', maxWidth: '96vw', direction: 'rtl', data: { ...response.data, merchantName: this.merchantName(batch.merchantId) } });
        ref.afterClosed().subscribe((changed) => { if (changed) this.load(); });
      },
      error: () => this.snack.open(this.translate.instant('common.serverError'), '', { duration: 3500, direction: 'rtl' }),
    });
  }
}
