import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil, finalize } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayDashboardSummary, GatewayAlert } from '../gateway.models';
import { GatewayStatCard } from '../components/gateway-stat-card';
import { GatewaySkeleton } from '../components/gateway-skeleton';
import { GatewayEmptyState } from '../components/gateway-empty-state';
import { MiniChart, ChartPoint } from '../components/mini-chart';

@Component({
  selector: 'app-gateway-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatMenuModule, MatTooltipModule,
    GatewayStatCard, GatewaySkeleton, GatewayEmptyState, MiniChart
  ],
  templateUrl: './gateway-dashboard.html',
  styleUrl: './gateway-dashboard.scss'
})
export class GatewayDashboard implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly summary = signal<GatewayDashboardSummary | null>(null);

  readonly transactionsSeries = signal<ChartPoint[]>([]);
  readonly responseTimeSeries = signal<ChartPoint[]>([]);
  readonly failuresSeries = signal<ChartPoint[]>([]);
  readonly successRateSeries = signal<ChartPoint[]>([]);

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
      .dashboard()
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (res) => {
          const data = res.data;
          this.summary.set(data);
          this.transactionsSeries.set(data.transactionsSeries);
          this.responseTimeSeries.set(data.responseTimeSeries);
          this.failuresSeries.set(data.failuresSeries);
          this.successRateSeries.set(data.successRateSeries);
        },
        error: () => {
          this.summary.set(null);
        }
      });
  }

  trackByAlert(_: number, a: GatewayAlert): string {
    return a._id;
  }
}
