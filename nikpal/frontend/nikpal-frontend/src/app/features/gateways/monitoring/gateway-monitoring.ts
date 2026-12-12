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
import { GatewayDto, GatewayHealthSnapshot, ChartPoint } from '../gateway.models';
import { HealthBadge } from '../components/health-badge';
import { MiniChart } from '../components/mini-chart';
import { GatewaySkeleton } from '../components/gateway-skeleton';
import { GatewayEmptyState } from '../components/gateway-empty-state';

@Component({
  selector: 'app-gateway-monitoring',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, FormsModule, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatFormFieldModule, MatSelectModule,
    HealthBadge, MiniChart, GatewaySkeleton, GatewayEmptyState
  ],
  templateUrl: './gateway-monitoring.html',
  styleUrl: './gateway-monitoring.scss'
})
export class GatewayMonitoring implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateways = signal<GatewayDto[]>([]);
  readonly selectedId = signal<string>('');
  readonly health = signal<GatewayHealthSnapshot | null>(null);
  readonly liveSeries = signal<ChartPoint[]>([]);

  private timer?: ReturnType<typeof setInterval>;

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
    if (this.timer) clearInterval(this.timer);
  }

  select(id: string): void {
    this.selectedId.set(id);
    this.api.health(id).subscribe({ next: (r) => this.health.set(r.data) });
    this.seedLive();
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 3000);
  }

  private seedLive(): void {
    const now = Date.now();
    const pts: ChartPoint[] = Array.from({ length: 20 }, (_, i) => ({
      t: new Date(now - (19 - i) * 3000).toISOString(),
      value: Math.round(120 + Math.random() * 80)
    }));
    this.liveSeries.set(pts);
  }

  private tick(): void {
    const pts = [...this.liveSeries()];
    pts.push({ t: new Date().toISOString(), value: Math.round(120 + Math.random() * 80) });
    if (pts.length > 20) pts.shift();
    this.liveSeries.set(pts);
  }
}
