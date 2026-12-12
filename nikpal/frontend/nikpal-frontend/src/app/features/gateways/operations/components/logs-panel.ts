import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { OperationLogEntry } from '../operations.models';

@Component({
  selector: 'ops-logs-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    <div class="lp">
      <div class="lp__bar">
        <span class="lp__title">{{ 'gateway.ops.logs.title' | translate }}</span>
        <button mat-stroked-button (click)="export.emit()">
          <mat-icon>download</mat-icon> {{ 'gateway.ops.logs.export' | translate }}
        </button>
      </div>
      @if (logs.length === 0) {
        <p class="lp__empty">{{ 'gateway.ops.logs.empty' | translate }}</p>
      } @else {
        <div class="lp__list">
          @for (l of logs; track l.id) {
            <div class="lp__item" [class]="'lp__item--' + l.level">
              <span class="lp__src" [class]="'lp__src--' + l.source">{{ 'gateway.ops.logs.' + l.source | translate }}</span>
              <span class="lp__lvl">{{ l.level }}</span>
              <span class="lp__msg">{{ l.message }}</span>
              <small class="lp__time">{{ l.at }}</small>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .lp__bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .lp__title { font-size: 0.95rem; font-weight: 700; color: #0f172a; }
    .lp__empty { color: #94a3b8; font-size: 0.9rem; text-align: center; padding: 20px; }
    .lp__list { font-family: 'Roboto Mono', monospace; font-size: 0.78rem; max-height: 360px; overflow: auto; }
    .lp__item { display: grid; grid-template-columns: 80px 60px 1fr auto; gap: 10px; padding: 7px 0; border-bottom: 1px solid #f1f5f9; align-items: center; }
    .lp__src { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; padding: 2px 6px; border-radius: 6px; text-align: center; }
    .lp__src--backend { background: #e0f2fe; color: #0369a1; }
    .lp__src--provider { background: #ede9fe; color: #6d28d9; }
    .lp__lvl { font-weight: 700; text-transform: uppercase; }
    .lp__item--error .lp__lvl { color: #dc2626; }
    .lp__item--warn .lp__lvl { color: #d97706; }
    .lp__item--info .lp__lvl { color: #0284c7; }
    .lp__item--debug .lp__lvl { color: #64748b; }
    .lp__msg { color: #334155; word-break: break-all; }
    .lp__time { color: #94a3b8; }
  `]
})
export class OpsLogsPanel {
  @Input() logs: OperationLogEntry[] = [];
  @Output() export = new EventEmitter<void>();
}
