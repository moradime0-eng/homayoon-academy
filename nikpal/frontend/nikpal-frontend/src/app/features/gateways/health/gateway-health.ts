import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayDto, GatewayHealthSnapshot } from '../gateway.models';
import { GatewayStatusChip } from '../components/gateway-status-chip';
import { HealthBadge } from '../components/health-badge';
import { ProviderChip } from '../components/provider-chip';
import { GatewaySkeleton } from '../components/gateway-skeleton';
import { GatewayEmptyState } from '../components/gateway-empty-state';
import { SmartDatePipe } from '../../../shared/pipes/smart-date.pipe';

@Component({
  selector: 'app-gateway-health',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatSnackBarModule,
    GatewayStatusChip, HealthBadge, ProviderChip, GatewaySkeleton, GatewayEmptyState, SmartDatePipe
  ],
  templateUrl: './gateway-health.html',
  styleUrl: './gateway-health.scss'
})
export class GatewayHealth implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateways = signal<GatewayDto[]>([]);
  readonly healthMap = signal<Record<string, GatewayHealthSnapshot>>({});

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading.set(true);
    this.api.list({ pageSize: 200 }).subscribe({
      next: (res) => {
        this.gateways.set(res.data.items);
        this.loading.set(false);
        res.data.items.forEach((g) => this.loadHealth(g._id));
      },
      error: () => {
        this.loading.set(false);
        this.snack.open(this.translate.instant('gateway.health.loadError'), '', { duration: 3000 });
      }
    });
  }

  private loadHealth(id: string): void {
    this.api.health(id).subscribe({
      next: (r) => {
        const map = { ...this.healthMap() };
        map[id] = r.data;
        this.healthMap.set(map);
      }
    });
  }

  health(id: string): GatewayHealthSnapshot | undefined {
    return this.healthMap()[id];
  }
}
