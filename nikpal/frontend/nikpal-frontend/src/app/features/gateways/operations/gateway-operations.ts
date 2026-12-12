import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil, finalize } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayDto, GatewayTerminal } from '../gateway.models';
import { getProvider } from '../providers/provider-registry';
import {
  OPERATION_DEFS,
  isOperationSupported
} from './operation-registry';
import {
  ExecutionStep,
  OperationDef,
  OperationExecutionResponse,
  OperationHealth,
  OperationHistoryEntry,
  OperationHistoryQuery,
  OperationKind,
  OperationLogEntry,
  OperationResult
} from './operations.models';
import { PaymentDebugResponse } from '../../payment-debug/payment-debug.models';
import { PaymentDebugDialog } from '../../payment-debug/payment-debug-dialog';
import { OpsTerminalSummary } from './components/terminal-summary';
import { OpsOperationSelector } from './components/operation-selector';
import { OpsOperationParams } from './components/operation-params-form';
import { OpsExecutionProgress } from './components/execution-progress';
import { OpsResultCards } from './components/result-cards';
import { OpsRequestInspector } from './components/request-inspector';
import { OpsExecutionTimeline } from './components/execution-timeline';
import { OpsErrorAnalyzer } from './components/error-analyzer';
import { OpsHistoryTable } from './components/history-table';
import { OpsHealthMonitor } from './components/health-monitor';
import { OpsLogsPanel } from './components/logs-panel';

type TabKey = 'console' | 'history' | 'health' | 'logs';

@Component({
  selector: 'app-gateway-operations',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, TranslatePipe, MatButtonModule, MatIconModule,
    MatCardModule, MatSnackBarModule, MatTabsModule, MatTooltipModule,
    OpsTerminalSummary, OpsOperationSelector, OpsOperationParams, OpsExecutionProgress,
    OpsResultCards, OpsRequestInspector, OpsExecutionTimeline, OpsErrorAnalyzer,
    OpsHistoryTable, OpsHealthMonitor, OpsLogsPanel, MatDialogModule
  ],
  templateUrl: './gateway-operations.html',
  styleUrl: './gateway-operations.scss'
})
export class GatewayOperations implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  private readonly dialog = inject(MatDialog);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly gateway = signal<GatewayDto | null>(null);
  readonly terminals = signal<GatewayTerminal[]>([]);
  readonly terminal = signal<GatewayTerminal | null>(null);
  readonly activeTab = signal<TabKey>('console');

  readonly selectedOp = signal<OperationKind | null>(null);
  readonly executing = signal(false);
  readonly steps = signal<ExecutionStep[]>([]);
  readonly result = signal<OperationResult | null>(null);
  readonly analysis = signal<OperationExecutionResponse['analysis'] | null>(null);
  readonly paymentDebug = signal<PaymentDebugResponse | null>(null);
  readonly debugExpanded = signal(false);
  readonly qrCodeUrl = signal<string | null>(null);

  readonly history = signal<OperationHistoryEntry[]>([]);
  readonly historyQuery = signal<{ q: string; operation: string; result: string }>({ q: '', operation: '', result: '' });
  readonly health = signal<OperationHealth | null>(null);
  readonly logs = signal<OperationLogEntry[]>([]);

  readonly tabs: TabKey[] = ['console', 'history', 'health', 'logs'];

  // Provider-aware operation list with support flags.
  readonly operations = computed(() => {
    const code = this.gateway()?.providerCode ?? '';
    return OPERATION_DEFS.map((op) => ({
      ...op,
      supported: isOperationSupported(op, code)
    }));
  });

  readonly selectedDef = computed<OperationDef | null>(() => {
    const kind = this.selectedOp();
    if (!kind) return null;
    return OPERATION_DEFS.find((o) => o.kind === kind) ?? null;
  });

  readonly operationOptions = OPERATION_DEFS.map((o) => ({ value: o.kind, labelKey: o.labelKey }));

  private id = '';
  private terminalId = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.terminalId = this.route.snapshot.paramMap.get('terminalId') ?? '';
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading.set(true);
    this.api.get(this.id).subscribe({
      next: (res) => {
        this.gateway.set(res.data.gateway);
        this.loading.set(false);
        this.api.terminals(this.id).subscribe({
          next: (r) => {
            const list = r.data.terminals;
            this.terminals.set(list);
            this.terminal.set(list.find((t) => t._id === this.terminalId) ?? list[0] ?? null);
          }
        });
        this.loadHealth();
        this.loadLogs();
        this.loadHistory();
      },
      error: (err) => {
        this.loading.set(false);
        this.snack.open(this.api.serverError(err), '', { duration: 3000 });
      }
    });
  }

  selectOperation(kind: OperationKind): void {
    this.selectedOp.set(kind);
    this.result.set(null);
    this.analysis.set(null);
    this.steps.set([]);
    this.paymentDebug.set(null);
    this.qrCodeUrl.set(null);
    this.debugExpanded.set(false);
  }

  onTerminalChange(t: GatewayTerminal): void {
    this.terminal.set(t);
    this.result.set(null);
    this.analysis.set(null);
    this.steps.set([]);
    this.loadHealth();
    this.loadLogs();
    this.loadHistory();
  }

  execute(paramsComponent: OpsOperationParams): void {
    const op = this.selectedOp();
    if (!op) return;
    const t = this.terminal();
    if (!t) return;
    const payload = paramsComponent.value();
    // The backend resolves the terminal by its DB id and uses the stored,
    // encrypted credentials automatically — the operator never enters them.
    payload['terminalId'] = t._id;
    this.executing.set(true);
    this.result.set(null);
    this.analysis.set(null);
    this.steps.set(this.initialSteps());

    this.api.executeOperation(this.id, op, payload).pipe(
      finalize(() => this.executing.set(false))
    ).subscribe({
      next: (res) => {
        const data = res.data;
        this.steps.set(data.steps);
        this.result.set(data.result);
        this.analysis.set(data.analysis ?? null);

        // Show payment debug dialog for purchase operations with paymentDebug data
        const paymentDebug = (data as any).paymentDebug as PaymentDebugResponse | undefined;
        this.paymentDebug.set(paymentDebug ?? null);
        this.qrCodeUrl.set(null);
        this.debugExpanded.set(false);
        if (paymentDebug && paymentDebug.paymentUrl) {
          this.dialog.open(PaymentDebugDialog, {
            width: '520px',
            maxWidth: '95vw',
            data: paymentDebug,
            disableClose: true,
            direction: 'rtl',
          });
        }

        this.loadHealth();
        this.loadHistory();
        this.loadLogs();
      },
      error: (err) => {
        this.snack.open(this.api.serverError(err), '', { duration: 3000 });
      }
    });
  }

  retry(paramsComponent: OpsOperationParams): void {
    this.execute(paramsComponent);
  }

  onHistoryQuery(q: { q: string; operation: string; result: string }): void {
    this.historyQuery.set(q);
    this.loadHistory();
  }

  exportLogs(): void {
    const blob = new Blob([JSON.stringify(this.logs(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gateway-${this.id}-ops-logs.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  copyPaymentUrl(): void {
    const pd = this.paymentDebug();
    if (!pd) return;
    navigator.clipboard.writeText(pd.paymentUrl).then(() => {
      this.snack.open('لینک کپی شد', '', { duration: 2000, direction: 'rtl' });
    });
  }

  openPaymentUrl(): void {
    const pd = this.paymentDebug();
    if (!pd) return;
    window.open(pd.paymentUrl, '_blank');
  }

  openSandboxUrl(): void {
    const pd = this.paymentDebug();
    if (!pd?.sandboxUrl) return;
    window.open(pd.sandboxUrl, '_blank');
  }

  generateQrCode(): void {
    const pd = this.paymentDebug();
    if (!pd) return;
    // Use a QR code API to generate the QR code
    this.qrCodeUrl.set(`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pd.paymentUrl)}`);
  }

  getDebugValue(key: string): string {
    const pd = this.paymentDebug();
    if (!pd?.debug?.response) return '---';
    const val = (pd.debug.response as Record<string, unknown>)[key];
    return val !== undefined && val !== null ? String(val) : '---';
  }

  private initialSteps(): ExecutionStep[] {
    return [
      { key: 'prepare', labelKey: 'gateway.ops.steps.prepare', status: 'running' },
      { key: 'validate', labelKey: 'gateway.ops.steps.validate', status: 'pending' },
      { key: 'connect', labelKey: 'gateway.ops.steps.connect', status: 'pending' },
      { key: 'call', labelKey: 'gateway.ops.steps.call', status: 'pending' },
      { key: 'wait', labelKey: 'gateway.ops.steps.wait', status: 'pending' },
      { key: 'receive', labelKey: 'gateway.ops.steps.receive', status: 'pending' },
      { key: 'parse', labelKey: 'gateway.ops.steps.parse', status: 'pending' },
      { key: 'finish', labelKey: 'gateway.ops.steps.finish', status: 'pending' }
    ];
  }

  private loadHealth(): void {
    this.api.operationHealth(this.id).subscribe({ next: (r) => this.health.set(r.data) });
  }

  private loadLogs(): void {
    this.api.operationLogs(this.id).subscribe({ next: (r) => this.logs.set(r.data.logs) });
  }

  private loadHistory(): void {
    const q = this.historyQuery();
    const query: OperationHistoryQuery = {
      gatewayId: this.id,
      q: q.q,
      operation: (q.operation || undefined) as OperationKind | '',
      result: (q.result || undefined) as OperationHistoryQuery['result'],
      pageSize: 50
    };
    this.api.operationHistory(query).subscribe({ next: (r) => this.history.set(r.data.items) });
  }

  providerName(): string {
    const code = this.gateway()?.providerCode ?? '';
    return getProvider(code)?.displayName ?? code;
  }

  tabIcon(tab: TabKey): string {
    const icons: Record<TabKey, string> = {
      console: 'terminal',
      history: 'history',
      health: 'monitor_heart',
      logs: 'article'
    };
    return icons[tab];
  }

  close(): void {
    this.router.navigate(['/admin/gateways', this.id]);
  }
}
