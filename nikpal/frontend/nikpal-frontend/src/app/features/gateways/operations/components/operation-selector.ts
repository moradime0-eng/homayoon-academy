import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe } from '@ngx-translate/core';
import { OperationDef, OperationKind } from '../operations.models';

@Component({
  selector: 'ops-operation-selector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatIconModule, MatTooltipModule, TranslatePipe],
  template: `
    <div class="sel">
      @for (op of operations; track op.kind) {
        <button
          class="sel__item"
          [class.sel__item--active]="op.kind === selected"
          [class.sel__item--disabled]="!op.supported"
          [disabled]="!op.supported"
          [matTooltip]="op.supported ? (op.descriptionKey | translate) : ('gateway.ops.unsupported' | translate)"
          (click)="op.supported && select.emit(op.kind)"
        >
          <mat-icon>{{ op.icon }}</mat-icon>
          <span>{{ op.labelKey | translate }}</span>
          @if (!op.supported) {
            <mat-icon class="sel__lock">lock</mat-icon>
          }
        </button>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .sel { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
    .sel__item {
      display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-radius: 14px;
      border: 1px solid #e2e8f0; background: #fff; cursor: pointer; font-size: 0.85rem; font-weight: 600;
      color: #334155; transition: all 0.15s ease; position: relative;
    }
    .sel__item mat-icon { font-size: 20px; width: 20px; height: 20px; color: #00a86b; }
    .sel__item:hover:not(.sel__item--disabled) { border-color: #00a86b; background: #f0fdf9; }
    .sel__item--active { border-color: #00a86b; background: #00a86b; color: #fff; }
    .sel__item--active mat-icon { color: #fff; }
    .sel__item--disabled { opacity: 0.5; cursor: not-allowed; }
    .sel__lock { position: absolute; top: 6px; inset-inline-end: 6px; font-size: 14px; width: 14px; height: 14px; color: #94a3b8; }
  `]
})
export class OpsOperationSelector {
  @Input() operations: (OperationDef & { supported: boolean })[] = [];
  @Input() selected: OperationKind | null = null;
  @Output() select = new EventEmitter<OperationKind>();
}
