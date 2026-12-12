import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayDto, GatewayAnalytics as GatewayAnalyticsData, ChartPoint } from '../gateway.models';
import { MiniChart } from '../components/mini-chart';
import { GatewaySkeleton } from '../components/gateway-skeleton';
import { GatewayEmptyState } from '../components/gateway-empty-state';

@Component({
  selector: 'app-gateway-analytics',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, FormsModule, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatFormFieldModule, MatSelectModule,
    MiniChart, GatewaySkeleton, GatewayEmptyState
  ],
  templateUrl: './gateway-analytics.html',
  styleUrl: './gateway-analytics.scss'
})
export class GatewayAnalytics implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateways = signal<GatewayDto[]>([]);
  readonly selectedId = signal<string>('');
  readonly analytics = signal<GatewayAnalyticsData | null>(null);

  readonly revenueSeries = signal<ChartPoint[]>([]);
  readonly txSeries = signal<ChartPoint[]>([]);
  readonly rtSeries = signal<ChartPoint[]>([]);
  readonly peakSeries = signal<ChartPoint[]>([]);

  // Reactive label maps so failure reasons / providers update on language switch.
  readonly failureLabels = signal<Record<string, string>>({});
  readonly providerLabels = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.api.list({ pageSize: 200 }).subscribe({
      next: (res) => {
        this.gateways.set(res.data.items);
        this.loading.set(false);
        if (res.data.items.length) {
          this.selectedId.set(res.data.items[0]._id);
          this.select(res.data.items[0]._id);
        }
      },
      error: () => this.loading.set(false)
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  select(id: string): void {
    this.selectedId.set(id);
    this.api.analytics(id).subscribe({
      next: (r) => {
        this.analytics.set(r.data);
        this.revenueSeries.set(r.data.revenueSeries);
        this.txSeries.set(r.data.transactionSeries);
        this.rtSeries.set(r.data.responseTimeSeries);
        this.peakSeries.set(r.data.peakHours.map((p) => ({ t: String(p.hour), value: p.count })));
        const fl: Record<string, string> = {};
        (r.data.failureReasons ?? []).forEach((f) => (fl[f.reason] = this.translate.instant('gateway.analytics.failureReason.' + f.reason)));
        this.failureLabels.set(fl);
        const pl: Record<string, string> = {};
        (r.data.providerComparison ?? []).forEach((p) => (pl[p.provider] = this.translate.instant('gateway.analytics.provider.' + p.provider)));
        this.providerLabels.set(pl);
      }
    });
  }

  failureLabel(reason: string): string {
    return this.failureLabels()[reason] ?? reason;
  }
  providerLabel(code: string): string {
    return this.providerLabels()[code] ?? code;
  }
}
