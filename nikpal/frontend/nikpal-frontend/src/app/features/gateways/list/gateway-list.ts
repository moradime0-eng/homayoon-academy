import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil, finalize } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayDto, GatewayFilter, GatewayStatus } from '../gateway.models';
import { GatewayStatusChip } from '../components/gateway-status-chip';
import { ProviderChip } from '../components/provider-chip';
import { HealthBadge } from '../components/health-badge';
import { GatewayToolbar } from '../components/gateway-toolbar';
import { GatewaySkeleton } from '../components/gateway-skeleton';
import { GatewayEmptyState } from '../components/gateway-empty-state';
import { GatewayConfirmDialog } from '../components/gateway-confirm-dialog';
import { AppPaginatorIntl } from '../../../core/i18n/paginator-intl';

@Component({
  selector: 'app-gateway-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: MatPaginatorIntl, useClass: AppPaginatorIntl }],
  imports: [
    CommonModule, FormsModule, RouterLink, TranslatePipe,
    MatButtonModule, MatCardModule, MatCheckboxModule, MatIconModule, MatMenuModule,
    MatPaginatorModule, MatSnackBarModule, MatTooltipModule, MatDialogModule,
    GatewayStatusChip, ProviderChip, HealthBadge, GatewayToolbar, GatewaySkeleton, GatewayEmptyState
  ],
  templateUrl: './gateway-list.html',
  styleUrl: './gateway-list.scss'
})
export class GatewayList implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateways = signal<GatewayDto[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly selected = signal<Set<string>>(new Set());

  readonly filters: GatewayFilter = {
    q: '',
    status: '',
    health: '',
    environment: '',
    sort: 'priority'
  };

  readonly hasFilters = computed(
    () => !!(this.filters.q || this.filters.status || this.filters.health || this.filters.environment)
  );

  readonly allSelected = computed(() => {
    const sel = this.selected();
    return this.gateways().length > 0 && this.gateways().every((g) => sel.has(g._id));
  });

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading.set(true);
    this.api
      .list({
        ...this.filters,
        page: this.page(),
        pageSize: this.pageSize()
      })
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (res) => {
          this.gateways.set(res.data.items);
          this.total.set(res.data.total);
        },
        error: () => {
          this.snack.open(this.translate.instant('gateway.list.loadError'), '', { duration: 3000 });
        }
      });
  }

  onSearch(v: string): void {
    this.filters.q = v;
    this.page.set(1);
    this.load();
  }

  onStatusFilter(v: string): void {
    this.filters.status = v as GatewayStatus | '';
    this.page.set(1);
    this.load();
  }

  onHealthFilter(v: string): void {
    this.filters.health = v as GatewayFilter['health'];
    this.page.set(1);
    this.load();
  }

  onEnvFilter(v: string): void {
    this.filters.environment = v as GatewayFilter['environment'];
    this.page.set(1);
    this.load();
  }

  onPage(e: PageEvent): void {
    this.page.set(e.pageIndex + 1);
    this.pageSize.set(e.pageSize);
    this.load();
  }

  toggleSelect(id: string): void {
    const next = new Set(this.selected());
    next.has(id) ? next.delete(id) : next.add(id);
    this.selected.set(next);
  }

  toggleAll(): void {
    const next = new Set(this.selected());
    if (this.allSelected()) {
      this.gateways().forEach((g) => next.delete(g._id));
    } else {
      this.gateways().forEach((g) => next.add(g._id));
    }
    this.selected.set(next);
  }

  clearSelection(): void {
    this.selected.set(new Set());
  }

  bulkEnable(): void {
    const ids = [...this.selected()];
    this.snack.open(this.translate.instant('gateway.list.bulkEnableMsg', { count: ids.length }), '', { duration: 3000 });
    this.selected.set(new Set());
  }

  bulkDisable(): void {
    const ids = [...this.selected()];
    this.snack.open(this.translate.instant('gateway.list.bulkDisableMsg', { count: ids.length }), '', { duration: 3000 });
    this.selected.set(new Set());
  }

  bulkExport(): void {
    this.snack.open(this.translate.instant('gateway.list.exportStarted'), '', { duration: 3000 });
  }

  toggleStatus(g: GatewayDto): void {
    const next = g.status === 'online' ? 'maintenance' : 'online';
    this.api.patchStatus(g._id, next).subscribe({
      next: () => {
        this.snack.open(this.translate.instant('gateway.list.statusUpdated'), '', { duration: 2500 });
        this.load();
      },
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }

  confirmDelete(g: GatewayDto): void {
    const ref = this.dialog.open(GatewayConfirmDialog, {
      data: {
        title: this.translate.instant('gateway.list.deleteTitle'),
        message: this.translate.instant('gateway.list.deleteMessage', { name: g.displayName }),
        confirmLabel: this.translate.instant('common.delete'),
        cancelLabel: this.translate.instant('common.cancel'),
        danger: true
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) {
        this.api.remove(g._id).subscribe({
          next: () => {
            this.snack.open(this.translate.instant('gateway.list.deleted'), '', { duration: 2500 });
            this.load();
          },
          error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
        });
      }
    });
  }

  avatarColor(name: string): string {
    const palette = ['#00a86b', '#0284c7', '#7c3aed', '#c026d3', '#ea580c', '#0e7490'];
    let h = 0;
    for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
    return palette[Math.abs(h) % palette.length];
  }
}
