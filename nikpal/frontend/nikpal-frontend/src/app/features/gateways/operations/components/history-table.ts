import { Component, Input, Output, EventEmitter, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe } from '@ngx-translate/core';
import { OperationHistoryEntry } from '../operations.models';

@Component({
  selector: 'ops-history-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, MatSnackBarModule, MatTooltipModule, TranslatePipe],
  template: `
    <div class="ht">
      <div class="ht__filters">
        <mat-form-field appearance="outline" class="ht__search">
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [ngModel]="query().q" (ngModelChange)="onQuery('q', $event)" [placeholder]="'gateway.ops.history.search' | translate" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="ht__sel">
          <mat-select [ngModel]="query().operation" (ngModelChange)="onQuery('operation', $event)" [placeholder]="'gateway.ops.history.operation' | translate">
            <mat-option value="">{{ 'gateway.ops.history.all' | translate }}</mat-option>
            @for (op of operationOptions; track op.value) {
              <mat-option [value]="op.value">{{ op.labelKey | translate }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="ht__sel">
          <mat-select [ngModel]="query().result" (ngModelChange)="onQuery('result', $event)" [placeholder]="'gateway.ops.history.result' | translate">
            <mat-option value="">{{ 'gateway.ops.history.all' | translate }}</mat-option>
            <mat-option value="success">{{ 'gateway.ops.result.success' | translate }}</mat-option>
            <mat-option value="warning">{{ 'gateway.ops.result.warning' | translate }}</mat-option>
            <mat-option value="failed">{{ 'gateway.ops.result.failed' | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      @if (entries.length === 0) {
        <p class="ht__empty">{{ 'gateway.ops.history.empty' | translate }}</p>
      } @else {
        <div class="ht__table">
          <div class="ht__head">
            <span>{{ 'gateway.ops.history.operation' | translate }}</span>
            <span>{{ 'gateway.ops.history.result' | translate }}</span>
            <span>{{ 'gateway.ops.history.operator' | translate }}</span>
            <span>{{ 'gateway.ops.history.date' | translate }}</span>
            <span>{{ 'gateway.ops.history.duration' | translate }}</span>
            <span>لینک درگاه</span>
          </div>
          @for (e of entries; track e.id) {
            <div class="ht__row">
              <span class="ht__op">{{ e.operationLabelKey | translate }}</span>
              <span class="ht__badge" [class]="'ht__badge--' + e.status">{{ 'gateway.ops.result.' + e.status | translate }}</span>
              <span>{{ e.operator }}</span>
              <span>{{ e.executedAt }}</span>
              <span>{{ e.durationMs ?? '-' }} ms</span>
              <span class="ht__url">
                @if (e.paymentUrl) {
                  <button mat-icon-button (click)="copyUrl(e.paymentUrl!)" matTooltip="کپی لینک">
                    <mat-icon>content_copy</mat-icon>
                  </button>
                  <button mat-icon-button (click)="openUrl(e.paymentUrl!)" matTooltip="باز کردن درگاه">
                    <mat-icon>open_in_new</mat-icon>
                  </button>
                } @else {
                  <span class="ht__url-na">---</span>
                }
              </span>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .ht__filters { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
    .ht__search { flex: 1; min-width: 200px; }
    .ht__sel { min-width: 160px; }
    .ht__empty { color: #94a3b8; font-size: 0.9rem; text-align: center; padding: 24px; }
    .ht__table { display: flex; flex-direction: column; }
    .ht__head, .ht__row { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1.2fr 0.8fr 0.8fr; gap: 10px; padding: 10px 12px; align-items: center; }
    .ht__head { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.03em; color: #94a3b8; font-weight: 700; border-bottom: 1px solid #e8ecf1; }
    .ht__row { font-size: 0.84rem; color: #334155; border-bottom: 1px solid #f1f5f9; }
    .ht__op { font-weight: 600; }
    .ht__badge { justify-self: start; font-size: 0.72rem; font-weight: 700; padding: 2px 10px; border-radius: 999px; }
    .ht__badge--success { background: #dcfce7; color: #16a34a; }
    .ht__badge--warning { background: #fef3c7; color: #d97706; }
    .ht__badge--failed { background: #fee2e2; color: #dc2626; }
    .ht__url { display: flex; gap: 2px; align-items: center; }
    .ht__url button { width: 28px; height: 28px; line-height: 28px; }
    .ht__url button mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .ht__url-na { color: #94a3b8; font-size: 0.8rem; }
    @media (max-width: 768px) { .ht__head, .ht__row { grid-template-columns: 1fr 1fr; } }
  `]
})
export class OpsHistoryTable {
  @Input() entries: OperationHistoryEntry[] = [];
  @Input() operationOptions: { value: string; labelKey: string }[] = [];
  @Input() query = signal<{ q: string; operation: string; result: string }>({ q: '', operation: '', result: '' });
  @Output() queryChange = new EventEmitter<{ q: string; operation: string; result: string }>();

  private snack = inject(MatSnackBar);

  onQuery(key: 'q' | 'operation' | 'result', value: string): void {
    const next = { ...this.query(), [key]: value };
    this.query.set(next);
    this.queryChange.emit(next);
  }

  copyUrl(url: string): void {
    navigator.clipboard.writeText(url).then(() => {
      this.snack.open('لینک کپی شد', '', { duration: 2000, direction: 'rtl' });
    });
  }

  openUrl(url: string): void {
    window.open(url, '_blank');
  }
}
