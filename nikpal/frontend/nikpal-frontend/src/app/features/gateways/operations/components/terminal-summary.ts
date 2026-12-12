import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { GatewayDto, GatewayTerminal } from '../../gateway.models';
import { GatewayStatusChip } from '../../components/gateway-status-chip';
import { HealthBadge } from '../../components/health-badge';
import { ProviderChip } from '../../components/provider-chip';

@Component({
  selector: 'ops-terminal-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TranslatePipe, MatFormFieldModule, MatSelectModule, MatIconModule, GatewayStatusChip, HealthBadge, ProviderChip],
  template: `
    <div class="sum">
      <div class="sum__head">
        <provider-chip [code]="gateway.providerCode" />
        <gateway-status-chip [status]="gateway.status" [label]="('gateway.status.' + gateway.status) | translate" />
        <health-badge [status]="gateway.healthStatus" [label]="('gateway.health.' + gateway.healthStatus) | translate" />
        @if (terminals.length > 1) {
          <mat-form-field appearance="outline" class="sum__switch">
            <mat-label><mat-icon>router</mat-icon> {{ 'gateway.ops.summary.terminal' | translate }}</mat-label>
            <mat-select [ngModel]="terminal?._id" (ngModelChange)="terminalChange.emit(terminals.find(t => t._id === $event)!)">
              @for (t of terminals; track t._id) {
                <mat-option [value]="t._id">{{ t.terminalName || t.terminalId }} · {{ t.acceptorId }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
      </div>
      <div class="sum__grid">
        <div class="sum__item"><label>{{ 'gateway.ops.summary.gateway' | translate }}</label><span>{{ gateway.displayName }}</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.provider' | translate }}</label><span>{{ gateway.provider }}</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.environment' | translate }}</label><span>{{ 'gateway.environment.' + gateway.environment | translate }}</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.priority' | translate }}</label><span>{{ gateway.priority }}</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.health' | translate }}</label><span>{{ 'gateway.health.' + gateway.healthStatus | translate }}</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.responseTime' | translate }}</label><span>{{ gateway.avgResponseTime | number:'1.0-0' }} ms</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.lastHealthCheck' | translate }}</label><span>{{ lastCheck }}</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.dailyTransactions' | translate }}</label><span>{{ dailyTx | number }}</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.successRate' | translate }}</label><span>{{ gateway.successRate | number:'1.1-1' }}%</span></div>
        <div class="sum__item"><label>{{ 'gateway.ops.summary.failureRate' | translate }}</label><span>{{ gateway.failureRate | number:'1.1-1' }}%</span></div>
        @if (terminal) {
          <div class="sum__item sum__item--wide sum__item--readonly">
            <label>{{ 'gateway.ops.summary.selectedTerminal' | translate }}</label>
            <span>
              <mat-icon class="sum__lock">lock</mat-icon>
              {{ terminal.terminalId }} · {{ terminal.acceptorId }} · {{ terminal.merchantId }} · {{ terminal.psp }}
            </span>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .sum { padding: 18px 20px; border-radius: 18px; border: 1px solid #e8ecf1; background: #fff; }
    .sum__head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
    .sum__switch { margin-bottom: -1.25em; min-width: 220px; }
    .sum__switch mat-icon { font-size: 18px; width: 18px; height: 18px; vertical-align: middle; margin-inline-end: 4px; color: #64748b; }
    .sum__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
    .sum__item { display: flex; flex-direction: column; gap: 3px; }
    .sum__item--wide { grid-column: 1 / -1; }
    .sum__item--readonly { background: #f8fafc; border: 1px dashed #e2e8f0; border-radius: 12px; padding: 10px 12px; }
    .sum__item--readonly span { display: inline-flex; align-items: center; gap: 6px; }
    .sum__lock { font-size: 16px; width: 16px; height: 16px; color: #00a86b; }
    .sum__item label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.03em; color: #94a3b8; font-weight: 600; }
    .sum__item span { font-size: 0.88rem; color: #1e293b; font-weight: 600; word-break: break-all; }
  `]
})
export class OpsTerminalSummary {
  @Input() gateway!: GatewayDto;
  @Input() terminal?: GatewayTerminal;
  @Input() terminals: GatewayTerminal[] = [];
  @Input() lastCheck = '-';
  @Input() dailyTx = 0;
  @Output() terminalChange = new EventEmitter<GatewayTerminal>();
}
