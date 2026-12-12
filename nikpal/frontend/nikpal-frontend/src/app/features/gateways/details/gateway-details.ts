
import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectionStrategy,
  signal
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import {
  MatSnackBar,
  MatSnackBarModule
} from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  MatDialog,
  MatDialogModule
} from '@angular/material/dialog';
import {
  TranslatePipe,
  TranslateService
} from '@ngx-translate/core';
import {
  Subject,
  takeUntil,
  finalize
} from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import {
  GatewayDto,
  GatewayHealthSnapshot,
  GatewayLogEntry,
  GatewayTimelineEntry,
  GatewayNote,
  GatewayAnalytics,
  GatewayTerminal,
  RoutingRule
} from '../gateway.models';

import { GatewayStatusChip } from '../components/gateway-status-chip';
import { ProviderChip } from '../components/provider-chip';
import { HealthBadge } from '../components/health-badge';
import { GatewaySkeleton } from '../components/gateway-skeleton';
import { GatewayConfirmDialog } from '../components/gateway-confirm-dialog';
import {
  MiniChart,
  ChartPoint
} from '../components/mini-chart';
import { GatewayTerminalManager } from '../terminals/gateway-terminal-manager';
import { GatewayNotesPanel } from '../notes/gateway-notes-panel';
import { SmartDatePipe } from '../../../shared/pipes/smart-date.pipe';

type TabKey =
  | 'overview'
  | 'configuration'
  | 'terminals'
  | 'routing'
  | 'settlement'
  | 'health'
  | 'logs'
  | 'analytics'
  | 'notes'
  | 'audit';

@Component({
  selector: 'app-gateway-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterLink,
    TranslatePipe,

    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatMenuModule,
    MatSnackBarModule,
    MatTabsModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatDialogModule,

    GatewayStatusChip,
    ProviderChip,
    HealthBadge,
    GatewaySkeleton,
    MiniChart,
    GatewayTerminalManager,
    GatewayNotesPanel,
    SmartDatePipe
  ],
  templateUrl: './gateway-details.html',
  styleUrl: './gateway-details.scss'
})
export class GatewayDetails implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateway = signal<GatewayDto | null>(null);
  readonly activeTab = signal<TabKey>('overview');

  readonly health = signal<GatewayHealthSnapshot | null>(null);
  readonly logs = signal<GatewayLogEntry[]>([]);
  readonly timeline = signal<GatewayTimelineEntry[]>([]);
  readonly analytics = signal<GatewayAnalytics | null>(null);
  readonly terminals = signal<GatewayTerminal[]>([]);
  readonly routingRules = signal<RoutingRule[]>([]);
  readonly notes = signal<GatewayNote[]>([]);

  readonly revenueSeries = signal<ChartPoint[]>([]);
  readonly txSeries = signal<ChartPoint[]>([]);
  readonly rtSeries = signal<ChartPoint[]>([]);

  readonly testing = signal(false);

  readonly testResult = signal<{
    success: boolean;
    message: string;
    details?: any;
  } | null>(null);

  readonly tabs: TabKey[] = [
    'overview',
    'configuration',
    'terminals',
    'routing',
    'settlement',
    'health',
    'logs',
    'analytics',
    'notes',
    'audit'
  ];

  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading.set(true);

    this.api
      .get(this.id)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (res) => {
          this.gateway.set(res.data.gateway);
        },
        error: (err) => {
          this.snack.open(
            this.api.serverError(err),
            '',
            { duration: 3000 }
          );
        }
      });
  }

  setTab(tab: TabKey): void {
    this.activeTab.set(tab);

    switch (tab) {
      case 'health':
        this.loadHealth();
        break;

      case 'logs':
        this.loadLogs();
        break;

      case 'audit':
        this.loadTimeline();
        break;

      case 'analytics':
        this.loadAnalytics();
        break;

      case 'terminals':
        this.loadTerminals();
        break;

      case 'routing':
        this.loadRouting();
        break;

      case 'notes':
        this.loadNotes();
        break;
    }
  }

  loadHealth(): void {
    this.api.health(this.id).subscribe({
      next: (r) => {
        this.health.set(r.data);
      },
      error: (err) => {
        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  loadLogs(): void {
    this.api.logs(this.id).subscribe({
      next: (r) => {
        this.logs.set(r.data.logs);
      },
      error: (err) => {
        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  loadTimeline(): void {
    this.api.timeline(this.id).subscribe({
      next: (r) => {
        this.timeline.set(r.data.timeline);
      },
      error: (err) => {
        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  loadAnalytics(): void {
    this.analytics.set(null);
    this.revenueSeries.set([]);
    this.txSeries.set([]);
    this.rtSeries.set([]);

    this.api.analytics(this.id).subscribe({
      next: (r) => {
        const data = r.data;

        this.analytics.set(data);
        this.revenueSeries.set(data.revenueSeries ?? []);
        this.txSeries.set(data.transactionSeries ?? []);
        this.rtSeries.set(data.responseTimeSeries ?? []);
      },
      error: (err) => {
        this.analytics.set(null);

        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  loadTerminals(): void {
    this.api.terminals(this.id).subscribe({
      next: (r) => {
        this.terminals.set(r.data.terminals);
      },
      error: (err) => {
        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  loadRouting(): void {
    this.api.routingRules().subscribe({
      next: (r) => {
        this.routingRules.set(r.data.rules);
      },
      error: (err) => {
        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  loadNotes(): void {
    this.api.notes(this.id).subscribe({
      next: (r) => {
        this.notes.set(r.data.notes);
      },
      error: (err) => {
        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  toggleStatus(): void {
    const g = this.gateway();

    if (!g) return;

    const next =
      g.status === 'online'
        ? 'maintenance'
        : 'online';

    this.api.patchStatus(g._id, next).subscribe({
      next: () => {
        this.snack.open(
          this.translate.instant(
            'gateway.details.statusUpdated'
          ),
          '',
          { duration: 2500 }
        );

        this.load();
      },
      error: (err) => {
        this.snack.open(
          this.api.serverError(err),
          '',
          { duration: 3000 }
        );
      }
    });
  }

  confirmDelete(): void {
    const g = this.gateway();

    if (!g) return;

    const ref = this.dialog.open(
      GatewayConfirmDialog,
      {
        data: {
          title: this.translate.instant(
            'gateway.details.deleteTitle'
          ),
          message: this.translate.instant(
            'gateway.details.deleteMessage',
            { name: g.displayName }
          ),
          confirmLabel: this.translate.instant(
            'common.delete'
          ),
          cancelLabel: this.translate.instant(
            'common.cancel'
          ),
          danger: true
        }
      }
    );

    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;

      this.api.remove(g._id).subscribe({
        next: () => {
          this.snack.open(
            this.translate.instant(
              'gateway.details.deleted'
            ),
            '',
            { duration: 2500 }
          );

          this.router.navigate([
            '/admin/gateways'
          ]);
        },
        error: (err) => {
          this.snack.open(
            this.api.serverError(err),
            '',
            { duration: 3000 }
          );
        }
      });
    });
  }

  tabIcon(tab: TabKey): string {
    const icons: Record<TabKey, string> = {
      overview: 'dashboard',
      configuration: 'settings_ethernet',
      terminals: 'router',
      routing: 'alt_route',
      settlement: 'account_balance',
      health: 'monitor_heart',
      logs: 'article',
      analytics: 'insights',
      notes: 'sticky_note_2',
      audit: 'history_edu'
    };

    return icons[tab];
  }

  /** Toggle gateway mode between sandbox and production */
  toggleMode(): void {
    const g = this.gateway();

    if (!g) return;

    const newEnv =
      g.environment === 'sandbox'
        ? 'production'
        : 'sandbox';

    this.api
      .update(
        g._id,
        { environment: newEnv } as any
      )
      .subscribe({
        next: () => {
          this.snack.open(
            this.translate.instant(
              newEnv === 'sandbox'
                ? 'gateway.details.modeSandbox'
                : 'gateway.details.modeProduction'
            ),
            '',
            {
              duration: 3000,
              direction: 'rtl'
            }
          );

          this.load();
        },
        error: (err) => {
          this.snack.open(
            this.api.serverError(err),
            '',
            { duration: 3000 }
          );
        }
      });
  }

  /** Test connection to the gateway */
  testConnection(): void {
    const g = this.gateway();

    if (!g) return;

    this.testing.set(true);
    this.testResult.set(null);

    this.api.testConnection(g._id).subscribe({
      next: (res) => {
        this.testing.set(false);

        this.testResult.set({
          success: true,
          message: this.translate.instant(
            'gateway.details.connectionSuccess'
          ),
          details: res.data
        });
      },
      error: (err) => {
        this.testing.set(false);

        const msg = this.api.serverError(err);

        this.testResult.set({
          success: false,
          message: msg
        });
      }
    });
  }

  avatarColor(name: string): string {
    const palette = [
      '#00a86b',
      '#0284c7',
      '#7c3aed',
      '#c026d3',
      '#ea580c',
      '#0e7490'
    ];

    let h = 0;

    for (let i = 0; i < name.length; i++) {
      h =
        name.charCodeAt(i) +
        ((h << 5) - h);
    }

    return palette[
      Math.abs(h) % palette.length
    ];
  }
}

