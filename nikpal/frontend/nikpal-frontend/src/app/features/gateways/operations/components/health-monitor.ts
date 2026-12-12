import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { OperationHealth } from '../operations.models';
import { MiniChart, ChartPoint } from '../../components/mini-chart';

@Component({
  selector: 'ops-health-monitor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatIconModule, TranslatePipe, MiniChart],
  template: `
    @if (health) {
      <div class="hm">
        <div class="hm__stats">
          <div class="hm__stat">
            <label>{{ 'gateway.ops.health.currentStatus' | translate }}</label>
            <span class="hm__pill" [class]="'hm__pill--' + health.currentStatus">{{ 'gateway.ops.result.' + health.currentStatus | translate }}</span>
          </div>
          <div class="hm__stat">
            <label>{{ 'gateway.ops.health.avgResponse' | translate }}</label>
            <span>{{ health.avgResponseTimeMs | number:'1.0-0' }} ms</span>
          </div>
          <div class="hm__stat">
            <label>{{ 'gateway.ops.health.availability' | translate }}</label>
            <span>{{ health.availability | number:'1.1-1' }}%</span>
          </div>
          <div class="hm__stat">
            <label>{{ 'gateway.ops.health.successRate' | translate }}</label>
            <span>{{ health.successRate | number:'1.1-1' }}%</span>
          </div>
          <div class="hm__stat">
            <label>{{ 'gateway.ops.health.failures' | translate }}</label>
            <span class="hm__danger">{{ health.failures }}</span>
          </div>
        </div>

        <div class="hm__chart">
          <label>{{ 'gateway.ops.health.responseTrend' | translate }}</label>
          <mini-chart [data]="trend()" [color]="'#00a86b'" [height]="120" />
        </div>

        @if (health.recentErrors.length) {
          <div class="hm__errors">
            <label>{{ 'gateway.ops.health.recentErrors' | translate }}</label>
            @for (e of health.recentErrors; track e.at) {
              <div class="hm__error"><mat-icon>error_outline</mat-icon><span>{{ e.message }}</span><small>{{ e.at }}</small></div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .hm__stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 14px; margin-bottom: 16px; }
    .hm__stat { display: flex; flex-direction: column; gap: 4px; }
    .hm__stat label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.03em; color: #94a3b8; font-weight: 600; }
    .hm__stat span { font-size: 1.1rem; font-weight: 800; color: #0f172a; }
    .hm__danger { color: #dc2626 !important; }
    .hm__pill { font-size: 0.78rem !important; font-weight: 700; padding: 3px 12px; border-radius: 999px; width: fit-content; }
    .hm__pill--success { background: #dcfce7; color: #16a34a; }
    .hm__pill--warning { background: #fef3c7; color: #d97706; }
    .hm__pill--failed { background: #fee2e2; color: #dc2626; }
    .hm__chart label, .hm__errors label { display: block; font-size: 0.78rem; font-weight: 700; color: #334155; margin-bottom: 8px; }
    .hm__errors { margin-top: 16px; }
    .hm__error { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 0.82rem; color: #475569; }
    .hm__error mat-icon { font-size: 18px; width: 18px; height: 18px; color: #dc2626; }
    .hm__error small { margin-inline-start: auto; color: #94a3b8; }
  `]
})
export class OpsHealthMonitor {
  @Input() health: OperationHealth | null = null;

  trend(): ChartPoint[] {
    const errs = this.health?.recentErrors ?? [];
    return errs.slice(0, 12).reverse().map((e, i) => ({ t: String(i), value: 1 }));
  }
}
