import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil, finalize } from 'rxjs';

import { MerchantApiService, MerchantDto } from '../merchant-api.service';
import { SmartDatePipe } from '../../../shared/pipes/smart-date.pipe';
import { AppPaginatorIntl } from '../../../core/i18n/paginator-intl';
import { MerchantStatCard } from '../components/merchant-stat-card';
import { MerchantStatusChip } from '../components/merchant-status-chip';
import { MerchantRiskChip } from '../components/merchant-risk-chip';
import { MerchantToolbar } from '../components/merchant-toolbar';
import { MerchantEmptyState } from '../components/merchant-empty-state';
import { MerchantSkeleton } from '../components/merchant-skeleton';
import { MerchantConfirmDialog } from '../components/merchant-confirm-dialog';

@Component({
  selector: 'app-merchant-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: MatPaginatorIntl, useClass: AppPaginatorIntl }],
  imports: [
    CommonModule, FormsModule, RouterLink, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatMenuModule,
    MatPaginatorModule, MatSnackBarModule, MatTooltipModule, MatDialogModule,
    MerchantStatCard, MerchantStatusChip, MerchantRiskChip,
    MerchantToolbar, MerchantEmptyState, MerchantSkeleton,
    SmartDatePipe
  ],
  template: `
    <section class="page">
      <!-- Header -->
      <header class="page-header">
        <div>
          <p class="eyebrow">{{ 'merchant.list.eyebrow' | translate }}</p>
          <h1>{{ 'merchant.list.title' | translate }}</h1>
          <p class="subtitle">{{ 'merchant.list.subtitle' | translate }}</p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="load()">
            <mat-icon>refresh</mat-icon>
            {{ 'merchant.list.refresh' | translate }}
          </button>
          <button mat-flat-button color="primary" [routerLink]="['/admin/merchants/new']">
            <mat-icon>add</mat-icon>
            {{ 'merchant.list.newMerchant' | translate }}
          </button>
        </div>
      </header>

      <!-- Stats -->
      <div class="stats-row">
        <merchant-stat-card icon="store" [value]="total() | number" [label]="'merchant.stats.total' | translate" iconBg="#ecfdf5" iconColor="#00a86b" />
        <merchant-stat-card icon="check_circle" [value]="activeCount() | number" [label]="'merchant.stats.active' | translate" iconBg="#dcfce7" iconColor="#16a34a" />
        <merchant-stat-card icon="pending" [value]="pendingCount() | number" [label]="'merchant.stats.pending' | translate" iconBg="#fef3c7" iconColor="#d97706" />
        <merchant-stat-card icon="block" [value]="suspendedCount() | number" [label]="'merchant.stats.suspended' | translate" iconBg="#ffedd5" iconColor="#ea580c" />
      </div>

      <!-- Toolbar -->
      <merchant-toolbar
        [search]="filters.q"
        [status]="filters.status"
        [risk]="filters.risk"
        [total]="total()"
        [searchPlaceholder]="'merchant.list.searchPlaceholder' | translate"
        [statusLabel]="'merchant.list.statusFilter' | translate"
        [riskLabel]="'merchant.list.riskFilter' | translate"
        (searchChange)="onSearch($event)"
        (statusChange)="onStatusFilter($event)"
        (riskChange)="onRiskFilter($event)"
        (onRefresh)="load()"
      />

      <!-- Loading -->
      <div class="loading-grid" *ngIf="loading()">
        <merchant-skeleton height="104px" *ngFor="let _ of [1,2,3,4]"></merchant-skeleton>
        <merchant-skeleton height="220px" *ngFor="let _ of [1,2,3,4,5,6]"></merchant-skeleton>
      </div>

      <!-- Empty -->
      <merchant-empty-state
        *ngIf="!loading() && merchants().length === 0"
        icon="store"
        [title]="'merchant.list.emptyTitle' | translate"
        [description]="hasFilters() ? ('merchant.list.emptyFilterDesc' | translate) : ('merchant.list.emptyNoFilterDesc' | translate)"
      >
        <button mat-flat-button color="primary" [routerLink]="['/admin/merchants/new']" *ngIf="!hasFilters()">
          <mat-icon>add</mat-icon>
          {{ 'merchant.list.createFirst' | translate }}
        </button>
      </merchant-empty-state>

      <!-- Desktop Table -->
      <mat-card class="table-card" *ngIf="!loading() && merchants().length > 0">
        <div class="table-wrap">
          <table class="merchants-table">
            <thead>
              <tr>
                <th>{{ 'merchant.list.tableMerchant' | translate }}</th>
                <th>{{ 'merchant.list.tableOwner' | translate }}</th>
                <th>{{ 'merchant.list.tableStatus' | translate }}</th>
                <th>{{ 'merchant.list.tableRisk' | translate }}</th>
                <th>{{ 'merchant.list.tableCreated' | translate }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let m of merchants()" class="table-row" [routerLink]="['/admin/merchants', m._id]">
                <td>
                  <div class="cell-merchant">
                    <div class="avatar" [style.background]="avatarColor(m.businessName)">
                      {{ m.businessName.charAt(0).toUpperCase() }}
                    </div>
                    <div>
                      <strong>{{ m.businessName }}</strong>
                      <span>{{ m.code }}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="cell-owner">
                    <span>{{ m.ownerFullName }}</span>
                    <small>{{ m.contactPerson }}</small>
                  </div>
                </td>
                <td>
                  <merchant-status-chip [status]="m.status" [label]="statusLabel(m.status)" />
                </td>
                <td>
                  <merchant-risk-chip [level]="m.riskLevel" [label]="riskLabel(m.riskLevel)" />
                </td>
                <td class="cell-date">{{ m.createdAt | smartDate:'yyyy/MM/dd' }}</td>
                <td (click)="$event.stopPropagation()">
                  <button mat-icon-button [matMenuTriggerFor]="rowMenu" [attr.aria-label]="'common.actions' | translate">
                    <mat-icon>more_vert</mat-icon>
                  </button>
                  <mat-menu #rowMenu="matMenu">

                    <button mat-menu-item [routerLink]="['/admin/merchants', m._id]">
                      <mat-icon>visibility</mat-icon> {{ 'merchant.list.view' | translate }}
                    </button>
                    <button mat-menu-item [routerLink]="['/admin/merchants', m._id, 'edit']">
                      <mat-icon>edit</mat-icon> {{ 'merchant.list.edit' | translate }}
                    </button>
                    <button mat-menu-item (click)="toggleStatus(m)">
                      <mat-icon>{{ m.status === 'active' ? 'block' : 'check_circle' }}</mat-icon>
                      {{ m.status === 'active' ? ('merchant.list.suspend' | translate) : ('merchant.list.activate' | translate) }}
                    </button>
                    <button mat-menu-item (click)="confirmDelete(m)" class="danger">
                      <mat-icon color="warn">delete</mat-icon> {{ 'merchant.list.delete' | translate }}
                    </button>
                  </mat-menu>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <mat-paginator
          [length]="total()"
          [pageIndex]="page() - 1"
          [pageSize]="pageSize()"
          [pageSizeOptions]="[10, 20, 50]"
          (page)="onPage($event)"
        />
      </mat-card>

      <!-- Mobile Cards -->
      <div class="mobile-cards" *ngIf="!loading() && merchants().length > 0">
        <mat-card class="mob-card" *ngFor="let m of merchants()" [routerLink]="['/admin/merchants', m._id]">
          <div class="mob-card__top">
            <div class="cell-merchant">
              <div class="avatar" [style.background]="avatarColor(m.businessName)">
                {{ m.businessName.charAt(0).toUpperCase() }}
              </div>
              <div>
                <strong>{{ m.businessName }}</strong>
                <span>{{ m.code }}</span>
              </div>
            </div>
            <button mat-icon-button [matMenuTriggerFor]="mobMenu" (click)="$event.stopPropagation()" [attr.aria-label]="'common.actions' | translate">
              <mat-icon>more_vert</mat-icon>
            </button>
            <mat-menu #mobMenu="matMenu">
              <button mat-menu-item [routerLink]="['/admin/merchants', m._id]"><mat-icon>visibility</mat-icon> {{ 'merchant.list.view' | translate }}</button>
              <button mat-menu-item [routerLink]="['/admin/merchants', m._id, 'edit']"><mat-icon>edit</mat-icon> {{ 'merchant.list.edit' | translate }}</button>
              <button mat-menu-item (click)="toggleStatus(m)"><mat-icon>swap_horiz</mat-icon> {{ 'merchant.list.toggleStatus' | translate }}</button>
              <button mat-menu-item (click)="confirmDelete(m)"><mat-icon color="warn">delete</mat-icon> {{ 'merchant.list.delete' | translate }}</button>
            </mat-menu>
          </div>
          <div class="mob-card__meta">
            <div><small>{{ 'common.owner' | translate }}</small><span>{{ m.ownerFullName }}</span></div>
            <div><small>{{ 'common.contact' | translate }}</small><span>{{ m.contactPerson }}</span></div>
            <div><small>{{ 'common.status' | translate }}</small><merchant-status-chip [status]="m.status" [label]="statusLabel(m.status)" /></div>
            <div><small>{{ 'common.risk' | translate }}</small><merchant-risk-chip [level]="m.riskLevel" [label]="riskLabel(m.riskLevel)" /></div>
          </div>
          <div class="mob-card__footer">
            <mat-icon>calendar_today</mat-icon>
            <span>{{ m.createdAt | smartDate:'yyyy/MM/dd' }}</span>
          </div>
        </mat-card>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .page {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      max-width: 1440px;
      margin: 0 auto;
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
    }
    .eyebrow {
      margin: 0 0 2px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #00a86b;
    }
    .page-header h1 { margin: 0; font-size: 1.6rem; font-weight: 800; color: #0f172a; }
    .subtitle { margin: 4px 0 0; color: #64748b; font-size: 0.9rem; }
    .header-actions { display: flex; gap: 8px; }
    .stats-row {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
    }
    .loading-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
    }
    .table-card { border-radius: 16px; overflow: hidden; border: 1px solid #e8ecf1; }
    .table-wrap { overflow-x: auto; }
    .merchants-table {
      width: 100%;
      border-collapse: collapse;
      background: #fff;
    }
    .merchants-table th {
      text-align: start;
      padding: 14px 20px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      background: #f8fafc;
      border-bottom: 1px solid #e8ecf1;
    }
    .merchants-table td {
      padding: 14px 20px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }
    .table-row { cursor: pointer; transition: background 0.15s; }
    .table-row:hover { background: #f8fafc; }
    .cell-merchant { display: flex; align-items: center; gap: 12px; }
    .avatar {
      width: 40px; height: 40px; border-radius: 12px;
      display: grid; place-items: center;
      color: #fff; font-weight: 700; font-size: 1rem; flex-shrink: 0;
    }
    .cell-merchant strong { display: block; color: #0f172a; font-size: 0.9rem; }
    .cell-merchant span { color: #94a3b8; font-size: 0.78rem; }
    .cell-owner { display: flex; flex-direction: column; gap: 2px; }
    .cell-owner span { color: #0f172a; font-weight: 600; font-size: 0.88rem; }
    .cell-owner small { color: #94a3b8; font-size: 0.78rem; }
    .cell-date { color: #64748b; font-size: 0.85rem; white-space: nowrap; }
    .danger mat-icon { color: #dc2626; }

    .mobile-cards { display: none; flex-direction: column; gap: 12px; }
    .mob-card {
      border-radius: 16px; padding: 16px; cursor: pointer;
      border: 1px solid #e8ecf1; transition: all 0.15s;
    }
    .mob-card:hover { border-color: #00a86b; box-shadow: 0 4px 16px rgba(0,168,107,0.08); }
    .mob-card__top { display: flex; justify-content: space-between; align-items: flex-start; }
    .mob-card__meta {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 10px; margin-top: 14px;
    }
    .mob-card__meta div { display: flex; flex-direction: column; gap: 2px; }
    .mob-card__meta small { color: #94a3b8; font-size: 0.7rem; }
    .mob-card__meta span { color: #0f172a; font-size: 0.82rem; font-weight: 600; }
    .mob-card__footer {
      display: flex; align-items: center; gap: 6px;
      margin-top: 14px; padding-top: 12px;
      border-top: 1px solid #f1f5f9;
      color: #94a3b8; font-size: 0.78rem;
    }
    .mob-card__footer mat-icon { font-size: 16px; width: 16px; height: 16px; }

    @media (max-width: 900px) {
      .page { padding: 16px; gap: 14px; }
      .stats-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .loading-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .table-card { display: none; }
      .mobile-cards { display: flex; }
    }
    @media (max-width: 500px) {
      .stats-row { grid-template-columns: 1fr; }
      .loading-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class MerchantList implements OnInit, OnDestroy {
  private api = inject(MerchantApiService);
  private snack = inject(MatSnackBar);
  private translate = inject(TranslateService);
  private dialog = inject(MatDialog);
  private destroy$ = new Subject<void>();

  merchants = signal<MerchantDto[]>([]);
  total = signal(0);
  page = signal(1);
  pageSize = signal(10);
  loading = signal(false);

  filters = { q: '', status: '', risk: '' };
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  activeCount = computed(() => this.merchants().filter(m => m.status === 'active').length);
  pendingCount = computed(() => this.merchants().filter(m => m.status === 'pending' || m.status === 'kyc_pending').length);
  suspendedCount = computed(() => this.merchants().filter(m => m.status === 'suspended').length);
  hasFilters = computed(() => !!(this.filters.q || this.filters.status || this.filters.risk));

  ngOnInit(): void { this.load(); }
  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  load(): void {
    this.loading.set(true);
    this.api.list({
      page: this.page(),
      pageSize: this.pageSize(),
      q: this.filters.q || undefined,
      status: this.filters.status || undefined,
      riskLevel: this.filters.risk || undefined
    }).pipe(takeUntil(this.destroy$), finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.merchants.set(res.data.items ?? []);
          this.total.set(res.data.total ?? 0);
          this.page.set(res.data.page ?? 1);
          this.pageSize.set(res.data.pageSize ?? 10);
        },
        error: () => {
          this.snack.open(
            this.translate.instant('merchant.list.loadError'),
            this.translate.instant('common.close'),
            { duration: 4000 }
          );
        }
      });
  }

  onSearch(q: string): void {
    this.filters.q = q;
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => { this.page.set(1); this.load(); }, 300);
  }

  onStatusFilter(s: string): void { this.filters.status = s; this.page.set(1); this.load(); }
  onRiskFilter(r: string): void { this.filters.risk = r; this.page.set(1); this.load(); }

  onPage(e: PageEvent): void {
    this.page.set(e.pageIndex + 1);
    this.pageSize.set(e.pageSize);
    this.load();
  }

  toggleStatus(m: MerchantDto): void {
    const newStatus = m.status === 'active' ? 'suspended' : 'active';
    this.api.patchStatus(m._id, newStatus).subscribe({
      next: () => {
        this.snack.open(this.translate.instant('merchant.list.statusUpdated'), undefined, { duration: 3000 });
        this.load();
      },
      error: () => this.snack.open(this.translate.instant('merchant.list.statusUpdateError'), undefined, { duration: 4000 })
    });
  }

  confirmDelete(m: MerchantDto): void {
    this.dialog.open(MerchantConfirmDialog, {
      width: '420px',
      data: {
        title: this.translate.instant('merchant.list.deleteTitle'),
        message: this.translate.instant('merchant.list.deleteMessage', { name: m.businessName }),
        confirmLabel: this.translate.instant('merchant.list.deleteConfirm'),
        cancelLabel: this.translate.instant('merchant.list.deleteCancel'),
        danger: true
      }
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.api.remove(m._id).subscribe({
        next: () => {
          this.snack.open(this.translate.instant('merchant.list.deleted'), undefined, { duration: 3000 });
          this.load();
        },
        error: () => this.snack.open(this.translate.instant('merchant.list.deleteError'), undefined, { duration: 4000 })
      });
    });
  }

  statusLabel(s: string): string {
    return this.translate.instant(`merchant.status.${s}`);
  }

  riskLabel(r: string): string {
    return this.translate.instant(`merchant.risk.${r}`);
  }

  avatarColor(name: string): string {
    const colors = ['#00a86b','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#06b6d4','#ec4899','#84cc16'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }
}