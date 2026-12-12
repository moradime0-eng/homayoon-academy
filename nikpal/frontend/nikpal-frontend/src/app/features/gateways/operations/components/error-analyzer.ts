import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorAnalysis } from '../operations.models';

@Component({
  selector: 'ops-error-analyzer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    @if (analysis) {
      <div class="ea">
        <div class="ea__head">
          <mat-icon>error_outline</mat-icon>
          <span>{{ 'gateway.ops.error.title' | translate }}</span>
        </div>
        <div class="ea__row">
          <label>{{ 'gateway.ops.error.human' | translate }}</label>
          <p>{{ analysis.humanFriendly }}</p>
        </div>
        <div class="ea__row">
          <label>{{ 'gateway.ops.error.technical' | translate }}</label>
          <p class="ea__mono">{{ analysis.technical }}</p>
        </div>
        <div class="ea__row">
          <label>{{ 'gateway.ops.error.reason' | translate }}</label>
          <p>{{ analysis.possibleReason }}</p>
        </div>
        <div class="ea__row">
          <label>{{ 'gateway.ops.error.solution' | translate }}</label>
          <p>{{ analysis.recommendedSolution }}</p>
        </div>
        <div class="ea__actions">
          <button mat-flat-button color="primary" (click)="retry.emit()">
            <mat-icon>replay</mat-icon> {{ 'gateway.ops.error.retry' | translate }}
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .ea { padding: 18px 20px; border-radius: 18px; border: 1px solid #fecaca; background: #fef2f2; }
    .ea__head { display: flex; align-items: center; gap: 8px; font-weight: 800; color: #dc2626; margin-bottom: 14px; }
    .ea__head mat-icon { font-size: 22px; width: 22px; height: 22px; }
    .ea__row { margin-bottom: 12px; }
    .ea__row label { display: block; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.03em; color: #b91c1c; font-weight: 700; margin-bottom: 4px; }
    .ea__row p { margin: 0; font-size: 0.86rem; color: #7f1d1d; line-height: 1.5; }
    .ea__mono { font-family: 'Roboto Mono', monospace; font-size: 0.78rem; }
    .ea__actions { margin-top: 6px; }
  `]
})
export class OpsErrorAnalyzer {
  @Input() analysis: ErrorAnalysis | null = null;
  @Output() retry = new EventEmitter<void>();
}
