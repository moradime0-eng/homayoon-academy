import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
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
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { PaymentService, Transaction, GatewayWithTerminals } from '../payment/payment.service';
import { TransactionDetailDialog } from '../payment/transaction-detail-dialog';
import { AppPaginatorIntl } from '../../core/i18n/paginator-intl';
import { SmartDatePipe } from '../../shared/pipes/smart-date.pipe';
import { todayJalali, jalaliToIso } from '../../shared/pipes/smart-date.pipe';

@Component({
  selector: 'app-transactions',
  standalone: true,
  providers: [{ provide: MatPaginatorIntl, useClass: AppPaginatorIntl }],
  imports: [
    CommonModule, FormsModule, TranslatePipe,
    MatTableModule, MatPaginatorModule, MatButtonModule,
    MatIconModule, MatCardModule, MatProgressSpinnerModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTooltipModule, MatDialogModule, MatSnackBarModule,
    SmartDatePipe,
  ],
  styles: [`
    :host { display: block; direction: rtl; padding: 24px; }
    .page-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 24px; flex-wrap: wrap; gap: 12px;
    }
    .page-header__left { display: flex; align-items: center; gap: 12px; }
    .page-header h1 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .page-header mat-icon { color: #00a86b; font-size: 32px; width: 32px; height: 32px; }

    .filters-bar {
      display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; align-items: center;
    }
    .filters-bar mat-form-field { min-width: 160px; }
    .filters-bar mat-form-field.wide { min-width: 240px; }
    .filters-bar .range-field { max-width: 160px; }
    .search-field { min-width: 240px !important; }

    .multiselect-field { min-width: 220px; }

    .table-card { border-radius: 16px; overflow: hidden; }
    table { width: 100%; direction: rtl; }
    th { background: #f8fafc; font-weight: 600; color: #475569; padding: 12px 16px; text-align: right; font-family: 'Vazirmatn', sans-serif; }
    td { padding: 12px 16px; color: #1e293b; font-family: 'Vazirmatn', sans-serif; }
    .status-chip { font-size: 0.75rem; font-weight: 600; padding: 4px 12px; border-radius: 20px; white-space: nowrap; }
    .settlement-chip { font-size: 0.72rem; font-weight: 600; padding: 4px 10px; border-radius: 20px; white-space: nowrap; }
    .st-UNSETTLED { background: #fef3c7; color: #92400e; }
    .st-SETTLING { background: #e0f2fe; color: #0369a1; }
    .st-SETTLED { background: #dcfce7; color: #166534; }
    .status-SUCCESS, .status-VERIFIED { background: #dcfce7; color: #166534; }
    .status-FAILED, .status-REQUEST_FAILED, .status-VERIFY_FAILED, .status-CALLBACK_FAILED, .status-CANCELLED, .status-CANCELED, .status-EXPIRED, .status-UNKNOWN { background: #fee2e2; color: #991b1b; }
    .status-CREATED, .status-PENDING, .status-PAYMENT_REQUESTED, .status-REDIRECTED_TO_BANK, .status-CALLBACK_RECEIVED, .status-VERIFYING { background: #fef3c7; color: #92400e; }
    .amount-cell { font-weight: 700; font-family: 'Vazirmatn', sans-serif; font-size: 0.95rem; color: #0f172a; letter-spacing: -0.02em; }
    .fee-cell { font-weight: 600; font-family: 'Vazirmatn', sans-serif; font-size: 0.85rem; color: #b45309; }
    .net-cell { font-weight: 700; font-family: 'Vazirmatn', sans-serif; font-size: 0.9rem; color: #166534; }
    .authority-cell { font-family: monospace; font-size: 0.85rem; }
    .actions-cell { white-space: nowrap; }
    .actions-cell button { min-width: 0; padding: 0 8px; }
    .empty-state { text-align: center; padding: 48px; color: #64748b; }
    .empty-state mat-icon { font-size: 48px; width: 48px; height: 48px; color: #cbd5e1; }
    .empty-state p { margin-top: 16px; }
    .loading { display: flex; justify-content: center; padding: 48px; }
    .summary-bar {
      display: flex; gap: 20px; margin-bottom: 16px; padding: 12px 16px;
      background: #f8fafc; border-radius: 12px; border: 1px solid #e8ecf1;
      flex-wrap: wrap;
    }
    .summary-item { display: flex; flex-direction: column; gap: 2px; }
    .summary-item small { font-size: 0.7rem; color: #94a3b8; text-transform: uppercase; }
    .summary-item span { font-size: 0.9rem; font-weight: 700; color: #0f172a; }
    .summary-item span.success { color: #16a34a; }
    .summary-item span.failed { color: #dc2626; }
    .summary-item span.pending { color: #ea580c; }
  `],
  template: `
    <div class="page-header">
      <div class="page-header__left">
        <mat-icon>payments</mat-icon>
        <h1>{{ 'payment.list.title' | translate }}</h1>
      </div>
      <button mat-flat-button color="primary" (click)="goToCreate()">
        <mat-icon>add</mat-icon> {{ 'payment.list.newPayment' | translate }}
      </button>
    </div>

    <!-- Filters -->
    <div class="filters-bar">
      <mat-form-field appearance="outline" class="search-field wide">
        <mat-label>{{ 'payment.list.searchAuthority' | translate }}</mat-label>
        <input matInput [(ngModel)]="searchAuthority" (keyup.enter)="applyFilters()" placeholder="شناسه تراکنش..." />
        <button mat-icon-button matSuffix (click)="applyFilters()" [matTooltip]="'common.search' | translate">
          <mat-icon>search</mat-icon>
        </button>
      </mat-form-field>

      <!-- Merchant multiselect with search -->
      <mat-form-field appearance="outline" class="multiselect-field">
        <mat-label>{{ 'payment.list.merchantFilter' | translate }}</mat-label>
        <mat-select [(ngModel)]="selectedMerchantIds" multiple (selectionChange)="onMerchantFilterChange()" [compareWith]="compareById" panelWidth="300px">
          <mat-option disabled class="search-in-panel">
            <input matInput placeholder="جستجو..." [(ngModel)]="merchantSearch" (ngModelChange)="onMerchantSearchChange()" (click)="$event.stopPropagation()" style="width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.85rem;direction:rtl" />
          </mat-option>
          @for (m of filteredMerchants(); track m.merchantId) {
            <mat-option [value]="m.merchantId">
              {{ m.businessName }} <span style="font-size:0.7rem;color:#94a3b8;margin-inline-start:4px">({{ m.code }})</span>
            </mat-option>
          }
        </mat-select>
      </mat-form-field>

      <!-- Gateway multiselect with search -->
      <mat-form-field appearance="outline" class="multiselect-field">
        <mat-label>{{ 'payment.list.gatewayFilter' | translate }}</mat-label>
        <mat-select [(ngModel)]="selectedGatewayIds" multiple (selectionChange)="onGatewayFilterChange()" [compareWith]="compareById" panelWidth="300px">
          <mat-option disabled class="search-in-panel">
            <input matInput placeholder="جستجو..." [(ngModel)]="gatewaySearch" (ngModelChange)="onGatewaySearchChange()" (click)="$event.stopPropagation()" style="width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.85rem;direction:rtl" />
          </mat-option>
          @for (g of filteredGateways(); track g.gatewayId) {
            <mat-option [value]="g.gatewayId">
              {{ g.displayName }} <span style="font-size:0.7rem;color:#94a3b8;margin-inline-start:4px">({{ g.providerCode }})</span>
            </mat-option>
          }
        </mat-select>
      </mat-form-field>

      <!-- Terminal multiselect with search -->
      <mat-form-field appearance="outline" class="multiselect-field">
        <mat-label>{{ 'payment.list.terminalFilter' | translate }}</mat-label>
        <mat-select [(ngModel)]="selectedTerminalIds" multiple (selectionChange)="onTerminalFilterChange()" [compareWith]="compareById" panelWidth="300px">
          <mat-option disabled class="search-in-panel">
            <input matInput placeholder="جستجو..." [(ngModel)]="terminalSearch" (ngModelChange)="onTerminalSearchChange()" (click)="$event.stopPropagation()" style="width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.85rem;direction:rtl" />
          </mat-option>
          @for (t of filteredTerminals(); track t.terminalId) {
            <mat-option [value]="t.terminalId">
              {{ t.terminalName || t.terminalNumber }} <span style="font-size:0.7rem;color:#94a3b8;margin-inline-start:4px">({{ t.gatewayDisplayName }})</span>
            </mat-option>
          }
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline" class="range-field">
        <mat-label>{{ 'payment.list.amountMin' | translate }}</mat-label>
        <input matInput type="number" [(ngModel)]="filterAmountMin" (keyup.enter)="applyFilters()" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="range-field">
        <mat-label>{{ 'payment.list.amountMax' | translate }}</mat-label>
        <input matInput type="number" [(ngModel)]="filterAmountMax" (keyup.enter)="applyFilters()" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="range-field">
        <mat-label>{{ 'payment.list.fromDate' | translate }}</mat-label>
        <input matInput [(ngModel)]="filterFrom" (keyup.enter)="applyFilters()" placeholder="1405/01/01" dir="ltr" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="range-field">
        <mat-label>{{ 'payment.list.toDate' | translate }}</mat-label>
        <input matInput [(ngModel)]="filterTo" (keyup.enter)="applyFilters()" placeholder="1405/06/31" dir="ltr" />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>{{ 'payment.list.statusFilter' | translate }}</mat-label>
        <mat-select [(ngModel)]="filterStatus" (selectionChange)="applyFilters()">
          <mat-option value="">{{ 'payment.list.allStatuses' | translate }}</mat-option>
          <mat-option value="CREATED">{{ 'payment.status.CREATED' | translate }}</mat-option>
          <mat-option value="PAYMENT_REQUESTED">{{ 'payment.status.PAYMENT_REQUESTED' | translate }}</mat-option>
          <mat-option value="REDIRECTED_TO_BANK">{{ 'payment.status.REDIRECTED_TO_BANK' | translate }}</mat-option>
          <mat-option value="CALLBACK_RECEIVED">{{ 'payment.status.CALLBACK_RECEIVED' | translate }}</mat-option>
          <mat-option value="VERIFYING">{{ 'payment.status.VERIFYING' | translate }}</mat-option>
          <mat-option value="VERIFIED">{{ 'payment.status.VERIFIED' | translate }}</mat-option>
          <mat-option value="SUCCESS">{{ 'payment.status.SUCCESS' | translate }}</mat-option>
          <mat-option value="REQUEST_FAILED">{{ 'payment.status.REQUEST_FAILED' | translate }}</mat-option>
          <mat-option value="VERIFY_FAILED">{{ 'payment.status.VERIFY_FAILED' | translate }}</mat-option>
          <mat-option value="CALLBACK_FAILED">{{ 'payment.status.CALLBACK_FAILED' | translate }}</mat-option>
          <mat-option value="CANCELLED">{{ 'payment.status.CANCELLED' | translate }}</mat-option>
          <mat-option value="EXPIRED">{{ 'payment.status.EXPIRED' | translate }}</mat-option>
          <mat-option value="UNKNOWN">{{ 'payment.status.UNKNOWN' | translate }}</mat-option>
        </mat-select>
      </mat-form-field>

      <button mat-stroked-button (click)="resetFilters()">
        <mat-icon>refresh</mat-icon> {{ 'common.reset' | translate }}
      </button>
    </div>

    <!-- Summary -->
    @if (!loading() && transactions().length > 0) {
      <div class="summary-bar">
        <div class="summary-item">
          <small>{{ 'payment.list.total' | translate }}</small>
          <span>{{ total() | number }}</span>
        </div>
        <div class="summary-item">
          <small>{{ 'payment.list.successCount' | translate }}</small>
          <span class="success">{{ successCount() | number }}</span>
        </div>
        <div class="summary-item">
          <small>{{ 'payment.list.failedCount' | translate }}</small>
          <span class="failed">{{ failedCount() | number }}</span>
        </div>
        <div class="summary-item">
          <small>{{ 'payment.list.pendingCount' | translate }}</small>
          <span class="pending">{{ pendingCount() | number }}</span>
        </div>
        <div class="summary-item">
          <small>جمع مبلغ تراکنش‌ها</small>
          <span>{{ totalAmount() | number }} {{ 'common.rial' | translate }}</span>
        </div>
        <div class="summary-item">
          <small>جمع کارمزد</small>
          <span style="color: #b45309;">{{ totalFee() | number }} {{ 'common.rial' | translate }}</span>
        </div>
        <div class="summary-item">
          <small>جمع خالص</small>
          <span class="success">{{ totalNet() | number }} {{ 'common.rial' | translate }}</span>
        </div>
      </div>
    }

    @if (loading()) {
      <div class="loading">
        <mat-spinner diameter="40"></mat-spinner>
      </div>
    } @else if (transactions().length === 0) {
      <mat-card class="empty-state">
        <mat-icon>receipt_long</mat-icon>
        <p>{{ 'payment.list.empty' | translate }}</p>
        <button mat-flat-button color="primary" (click)="goToCreate()" style="margin-top: 16px;">
          <mat-icon>add</mat-icon> {{ 'payment.list.newPayment' | translate }}
        </button>
      </mat-card>
    } @else {
      <mat-card class="table-card">
        <table mat-table [dataSource]="transactions()">
          <ng-container matColumnDef="authority">
            <th mat-header-cell *matHeaderCellDef>{{ 'payment.list.colAuthority' | translate }}</th>
            <td mat-cell *matCellDef="let tx" class="authority-cell">{{ tx.authority }}</td>
          </ng-container>

          <ng-container matColumnDef="merchantId">
            <th mat-header-cell *matHeaderCellDef>{{ 'payment.list.colMerchant' | translate }}</th>
            <td mat-cell *matCellDef="let tx">{{ getMerchantName(tx.merchantId) }}</td>
          </ng-container>

          <ng-container matColumnDef="gatewayId">
            <th mat-header-cell *matHeaderCellDef>{{ 'payment.list.colGateway' | translate }}</th>
            <td mat-cell *matCellDef="let tx">{{ getGatewayName(tx.gatewayId) }}</td>
          </ng-container>

          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef>{{ 'payment.list.colAmount' | translate }}</th>
            <td mat-cell *matCellDef="let tx" class="amount-cell">{{ tx.amount | number }} {{ 'common.rial' | translate }}</td>
          </ng-container>

          <ng-container matColumnDef="fee">
            <th mat-header-cell *matHeaderCellDef>کارمزد</th>
            <td mat-cell *matCellDef="let tx" class="fee-cell">{{ (tx.fee || 0) | number }} {{ 'common.rial' | translate }}</td>
          </ng-container>

          <ng-container matColumnDef="net">
            <th mat-header-cell *matHeaderCellDef>خالص</th>
            <td mat-cell *matCellDef="let tx" class="net-cell">{{ (tx.amount - (tx.fee || 0) > 0 ? tx.amount - (tx.fee || 0) : 0) | number }} {{ 'common.rial' | translate }}</td>
          </ng-container>

          <ng-container matColumnDef="settlementStatus">
            <th mat-header-cell *matHeaderCellDef>وضعیت تسویه</th>
            <td mat-cell *matCellDef="let tx">
              <span class="settlement-chip st-{{ tx.settlementStatus }}">{{ 'settlement.status.' + tx.settlementStatus | translate }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>{{ 'payment.list.colStatus' | translate }}</th>
            <td mat-cell *matCellDef="let tx">
              <span class="status-chip" [ngClass]="'status-' + tx.status">{{ 'payment.status.' + tx.status | translate }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="createdAt">
            <th mat-header-cell *matHeaderCellDef>{{ 'payment.list.colCreatedAt' | translate }}</th>
            <td mat-cell *matCellDef="let tx">{{ tx.createdAt | smartDate:'medium' }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let tx" class="actions-cell">
              <button mat-icon-button [matTooltip]="'payment.list.viewDetails' | translate" (click)="viewDetail(tx)">
                <mat-icon>visibility</mat-icon>
              </button>
              @if (tx.status === 'SUCCESS') {
                <button mat-icon-button color="primary" [matTooltip]="'payment.list.verify' | translate" (click)="verify(tx)">
                  <mat-icon>verified</mat-icon>
                </button>
              }
              @if (tx.paymentUrl && (tx.status === 'CREATED' || tx.status === 'PENDING')) {
                <button mat-icon-button [matTooltip]="'payment.list.copyLink' | translate" (click)="copyLink(tx)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              }
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <mat-paginator
          [length]="total()"
          [pageSize]="pageSize()"
          [pageSizeOptions]="[10, 20, 50]"
          (page)="onPageChange($event)"
          showFirstLastButtons
          dir="rtl"
        />
      </mat-card>
    }
  `,
})
export class Transactions implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  displayedColumns = ['authority', 'merchantId', 'gatewayId', 'amount', 'fee', 'net', 'status', 'settlementStatus', 'createdAt', 'actions'];
  transactions = signal<Transaction[]>([]);
  total = signal(0);
  successCount = signal(0);
  failedCount = signal(0);
  pendingCount = signal(0);
  totalAmount = signal(0);
  totalFee = signal(0);
  totalNet = signal(0);
  page = signal(1);
  pageSize = signal(20);
  loading = signal(true);

  // Gateway & terminal dropdown data
  allGateways = signal<GatewayWithTerminals[]>([]);
  selectedGatewayIds: string[] = [];
  selectedTerminalIds: string[] = [];
  gatewaySearch = '';
  terminalSearch = '';

  // Merchant dropdown data
  allMerchants = signal<{ merchantId: string; businessName: string; code: string }[]>([]);
  selectedMerchantIds: string[] = [];
  merchantSearch = '';

  /** Derived: flat list of terminal options from the selected gateways (or all if none selected). */
  readonly terminalOptions = computed(() => {
    const gateways = this.selectedGatewayIds.length > 0
      ? this.allGateways().filter(g => this.selectedGatewayIds.includes(g.gatewayId))
      : this.allGateways();
    const options: { terminalId: string; terminalName: string; terminalNumber: string; gatewayDisplayName: string }[] = [];
    for (const g of gateways) {
      for (const t of g.terminals) {
        options.push({
          terminalId: t._id,
          gatewayDisplayName: g.displayName,
          terminalName: t.terminalName,
          terminalNumber: t.terminalId,
        });
      }
    }
    return options;
  });

  /** Filtered gateways based on search text */
  readonly filteredGateways = computed(() => {
    const q = this.gatewaySearch.toLowerCase();
    if (!q) return this.allGateways();
    return this.allGateways().filter(g =>
      g.displayName.toLowerCase().includes(q) || g.providerCode.toLowerCase().includes(q)
    );
  });

  /** Filtered terminals based on search text */
  readonly filteredTerminals = computed(() => {
    const q = this.terminalSearch.toLowerCase();
    const opts = this.terminalOptions();
    if (!q) return opts;
    return opts.filter(t =>
      t.terminalName.toLowerCase().includes(q) ||
      t.terminalNumber.toLowerCase().includes(q) ||
      t.gatewayDisplayName.toLowerCase().includes(q)
    );
  });

  readonly allGatewaysSelected = computed(() =>
    this.filteredGateways().length > 0 && this.filteredGateways().every(g => this.selectedGatewayIds.includes(g.gatewayId))
  );

  readonly allTerminalsSelected = computed(() =>
    this.filteredTerminals().length > 0 && this.filteredTerminals().every(t => this.selectedTerminalIds.includes(t.terminalId))
  );

  searchAuthority = '';
  filterAmountMin: number | null = null;
  filterAmountMax: number | null = null;
  filterFrom = '';
  filterTo = '';
  filterStatus = '';

  ngOnInit(): void {
    this.loadGateways();
    this.loadMerchants();
    this.loadTransactions();
  }

  loadGateways(): void {
    this.paymentService.listGateways().subscribe({
      next: (res) => this.allGateways.set(res.data),
      error: () => {},
    });
  }

  loadMerchants(): void {
    this.paymentService.listMerchants().subscribe({
      next: (res) => this.allMerchants.set(res.data),
      error: () => {},
    });
  }

  /** Filtered merchants based on search text */
  readonly filteredMerchants = computed(() => {
    const q = this.merchantSearch.toLowerCase();
    if (!q) return this.allMerchants();
    return this.allMerchants().filter(m =>
      m.businessName.toLowerCase().includes(q) || m.code.toLowerCase().includes(q) || m.merchantId.toLowerCase().includes(q)
    );
  });

  getGatewayName(gatewayId: string): string {
    const g = this.allGateways().find(x => x.gatewayId === gatewayId);
    return g?.displayName ?? gatewayId;
  }

  getMerchantName(merchantId: string): string {
    const m = this.allMerchants().find(x => x.merchantId === merchantId);
    return m?.businessName ?? merchantId;
  }

  compareById(a: string, b: string): boolean { return a === b; }

  // ── Merchant filter helpers ──
  onMerchantSearchChange(): void { /* reactive via computed */ }

  onMerchantFilterChange(): void {
    this.applyFilters();
  }

  // ── Gateway filter helpers ──
  onGatewaySearchChange(): void { /* reactive via computed */ }

  onGatewayFilterChange(): void {
    // When gateway selection changes, prune terminal selection to only terminals that still belong to selected gateways
    const validTerminalIds = new Set(this.terminalOptions().map(t => t.terminalId));
    this.selectedTerminalIds = this.selectedTerminalIds.filter(id => validTerminalIds.has(id));
    this.applyFilters();
  }

  // ── Terminal filter helpers ──
  onTerminalSearchChange(): void { /* reactive via computed */ }

  onTerminalFilterChange(): void {
    this.applyFilters();
  }

  loadTransactions(): void {
    this.loading.set(true);
    this.paymentService.listTransactions({
      page: this.page(),
      pageSize: this.pageSize(),
      status: this.filterStatus || undefined,
      authority: this.searchAuthority || undefined,
      merchantId: this.selectedMerchantIds.length > 0 ? this.selectedMerchantIds.join(',') : undefined,
      gatewayId: this.selectedGatewayIds.length > 0 ? this.selectedGatewayIds.join(',') : undefined,
      terminalId: this.selectedTerminalIds.length > 0 ? this.selectedTerminalIds.join(',') : undefined,
      amountMin: this.filterAmountMin ?? undefined,
      amountMax: this.filterAmountMax ?? undefined,
      from: this.filterFrom ? (jalaliToIso(this.filterFrom) || this.filterFrom) : undefined,
      to: this.filterTo ? (jalaliToIso(this.filterTo) || this.filterTo) : undefined,
    }).subscribe({
      next: (res) => {
        this.transactions.set(res.data.items);
        this.total.set(res.data.total);
        this.computeSummary(res.data.items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  computeSummary(items: Transaction[]): void {
    let success = 0, failed = 0, pending = 0, sumAmount = 0, sumFee = 0;
    for (const tx of items) {
      if (tx.status === 'SUCCESS' || tx.status === 'VERIFIED') success++;
      else if (tx.status === 'FAILED' || tx.status === 'CANCELED') failed++;
      else if (tx.status === 'PENDING' || tx.status === 'CREATED') pending++;
      sumAmount += tx.amount || 0;
      sumFee += tx.fee || 0;
    }
    this.successCount.set(success);
    this.failedCount.set(failed);
    this.pendingCount.set(pending);
    this.totalAmount.set(sumAmount);
    this.totalFee.set(sumFee);
    this.totalNet.set(Math.max(0, sumAmount - sumFee));
  }

  applyFilters(): void {
    this.page.set(1);
    this.loadTransactions();
  }

  resetFilters(): void {
    this.searchAuthority = '';
    this.selectedMerchantIds = [];
    this.merchantSearch = '';
    this.selectedGatewayIds = [];
    this.selectedTerminalIds = [];
    this.gatewaySearch = '';
    this.terminalSearch = '';
    this.filterAmountMin = null;
    this.filterAmountMax = null;
    this.filterFrom = '';
    this.filterTo = '';
    this.filterStatus = '';
    this.page.set(1);
    this.loadTransactions();
  }

  onPageChange(event: PageEvent): void {
    this.page.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadTransactions();
  }

  goToCreate(): void {
    this.router.navigate(['/admin/payments/new']);
  }

  viewDetail(tx: Transaction): void {
    const dialogRef = this.dialog.open(TransactionDetailDialog, {
      data: { transaction: tx },
      width: '560px',
      direction: 'rtl',
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.action === 'verify') {
        this.verify(tx);
      }
    });
  }

  verify(tx: Transaction): void {
    this.paymentService.verifyPayment(tx.authority).subscribe({
      next: () => {
        this.snack.open(this.translate.instant('payment.list.verifySuccess'), '', {
          duration: 3000, direction: 'rtl',
        });
        this.loadTransactions();
      },
      error: (err) => {
        const msg = err?.error?.message || this.translate.instant('payment.list.verifyError');
        this.snack.open(msg, '', { duration: 5000, direction: 'rtl' });
      }
    });
  }

  copyLink(tx: Transaction): void {
    if (tx.paymentUrl) {
      navigator.clipboard.writeText(tx.paymentUrl).then(() => {
        this.snack.open(this.translate.instant('payment.list.linkCopied'), '', {
          duration: 2000, direction: 'rtl',
        });
      });
    }
  }
}
