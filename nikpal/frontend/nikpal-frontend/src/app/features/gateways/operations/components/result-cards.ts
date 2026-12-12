import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { OperationResult } from '../operations.models';

@Component({
  selector: 'ops-result-cards',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatIconModule, TranslatePipe],
  template: `
    @if (result) {
      <div class="rc">
        <div class="rc__banner" [class]="'rc__banner--' + result.status">
          <mat-icon>{{ result.status === 'success' ? 'check_circle' : result.status === 'warning' ? 'warning' : 'error' }}</mat-icon>
          <span>{{ 'gateway.ops.result.' + result.status | translate }}</span>
        </div>
        <div class="rc__grid">
          <div class="rc__item"><label>{{ 'gateway.ops.result.httpStatus' | translate }}</label><span>{{ result.httpStatus ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.providerStatusCode' | translate }}</label><span class="rc__mono">{{ result.providerStatusCode ?? '-' }}</span></div>
          <div class="rc__item rc__item--wide"><label>{{ 'gateway.ops.result.providerMessage' | translate }}</label><span>{{ result.providerMessage ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.referenceNumber' | translate }}</label><span class="rc__mono">{{ result.referenceNumber ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.trackingNumber' | translate }}</label><span class="rc__mono">{{ result.trackingNumber ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.rrn' | translate }}</label><span class="rc__mono">{{ result.rrn ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.token' | translate }}</label><span class="rc__mono">{{ result.token ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.transactionKey' | translate }}</label><span class="rc__mono">{{ result.transactionKey ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.responseTime' | translate }}</label><span>{{ result.responseTimeMs ?? '-' }} ms</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.duration' | translate }}</label><span>{{ result.durationMs ?? '-' }} ms</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.requestTimestamp' | translate }}</label><span>{{ result.requestAt ?? '-' }}</span></div>
          <div class="rc__item"><label>{{ 'gateway.ops.result.responseTimestamp' | translate }}</label><span>{{ result.responseAt ?? '-' }}</span></div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .rc__banner { display: flex; align-items: center; gap: 10px; padding: 14px 18px; border-radius: 14px; font-weight: 800; font-size: 1rem; margin-bottom: 16px; }
    .rc__banner mat-icon { font-size: 24px; width: 24px; height: 24px; }
    .rc__banner--success { background: #f0fdf9; color: #16a34a; }
    .rc__banner--warning { background: #fffbeb; color: #d97706; }
    .rc__banner--failed { background: #fef2f2; color: #dc2626; }
    .rc__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
    .rc__item { display: flex; flex-direction: column; gap: 3px; }
    .rc__item--wide { grid-column: 1 / -1; }
    .rc__item label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.03em; color: #94a3b8; font-weight: 600; }
    .rc__item span { font-size: 0.88rem; color: #1e293b; font-weight: 600; word-break: break-all; }
    .rc__mono { font-family: 'Roboto Mono', monospace; font-size: 0.8rem; }
  `]
})
export class OpsResultCards {
  @Input() result: OperationResult | null = null;
}
