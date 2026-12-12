import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';

import { GatewayApiService } from '../gateway-api.service';
import { RoutingRule, RoutingStrategy, RoutingConditionType, GatewayDto } from '../gateway.models';
import { GatewaySkeleton } from '../components/gateway-skeleton';
import { GatewayEmptyState } from '../components/gateway-empty-state';
import { GatewayConfirmDialog } from '../components/gateway-confirm-dialog';

@Component({
  selector: 'app-gateway-routing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, FormsModule, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatSlideToggleModule, MatSnackBarModule, MatDialogModule,
    GatewaySkeleton, GatewayEmptyState
  ],
  templateUrl: './gateway-routing.html',
  styleUrl: './gateway-routing.scss'
})
export class GatewayRouting implements OnInit, OnDestroy {
  private readonly api = inject(GatewayApiService);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly rules = signal<RoutingRule[]>([]);
  readonly gateways = signal<GatewayDto[]>([]);
  readonly editing = signal<RoutingRule | null>(null);

  readonly strategies: RoutingStrategy[] = ['priority', 'weighted', 'round_robin', 'least_response_time', 'least_loaded', 'failover'];
  readonly conditionTypes: RoutingConditionType[] = ['merchant', 'currency', 'amount_min', 'amount_max', 'country', 'time_from', 'time_to', 'method'];

  draft: RoutingRule = this.blank();

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading.set(true);
    this.api.routingRules().subscribe({
      next: (r) => {
        this.rules.set(r.data.rules);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
    this.api.list({ pageSize: 200 }).subscribe({ next: (r) => this.gateways.set(r.data.items) });
  }

  private blank(): RoutingRule {
    return {
      _id: '',
      name: '',
      strategy: 'priority',
      enabled: true,
      priority: 1,
      gatewayIds: [],
      conditions: []
    };
  }

  newRule(): void {
    this.draft = this.blank();
    this.editing.set({ ...this.draft });
  }

  editRule(rule: RoutingRule): void {
    this.draft = { ...rule, gatewayIds: [...rule.gatewayIds], conditions: rule.conditions.map((c) => ({ ...c })) };
    this.editing.set({ ...this.draft });
  }

  cancel(): void {
    this.editing.set(null);
  }

  addCondition(): void {
    this.draft.conditions = [...this.draft.conditions, { type: 'merchant', value: '' }];
  }

  removeCondition(i: number): void {
    this.draft.conditions = this.draft.conditions.filter((_, idx) => idx !== i);
  }

  save(): void {
    const payload = this.draft;
    const req$ = payload._id
      ? this.api.updateRoutingRule(payload._id, payload)
      : this.api.createRoutingRule(payload);
    req$.subscribe({
      next: () => {
        this.snack.open(this.translate.instant('gateway.routing.saved'), '', { duration: 2500 });
        this.editing.set(null);
        this.load();
      },
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }

  toggleEnabled(rule: RoutingRule): void {
    this.api.updateRoutingRule(rule._id, { enabled: !rule.enabled }).subscribe({
      next: () => this.load(),
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }

  remove(rule: RoutingRule): void {
    const ref = this.dialog.open(GatewayConfirmDialog, {
      data: {
        title: this.translate.instant('gateway.routing.deleteTitle'),
        message: this.translate.instant('gateway.routing.deleteMessage', { name: rule.name }),
        confirmLabel: this.translate.instant('common.delete'),
        cancelLabel: this.translate.instant('common.cancel'),
        danger: true
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) {
        this.api.removeRoutingRule(rule._id).subscribe({
          next: () => this.load(),
          error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
        });
      }
    });
  }

  gatewayName(id: string): string {
    return this.gateways().find((g) => g._id === id)?.displayName ?? id;
  }
}
