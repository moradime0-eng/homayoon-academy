import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { ExecutionStep } from '../operations.models';

@Component({
  selector: 'ops-execution-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatIconModule, TranslatePipe],
  template: `
    <div class="prg">
      @for (step of steps; track step.key) {
        <div class="prg__step" [class]="'prg__step--' + step.status">
          <div class="prg__icon">
            @switch (step.status) {
              @case ('running') { <span class="prg__spinner"></span> }
              @case ('done') { <mat-icon>check_circle</mat-icon> }
              @case ('error') { <mat-icon>error</mat-icon> }
              @case ('skipped') { <mat-icon>remove_circle</mat-icon> }
              @default { <span class="prg__dot"></span> }
            }
          </div>
          <div class="prg__body">
            <span class="prg__label">{{ step.labelKey | translate }}</span>
            @if (step.detail) { <small class="prg__detail">{{ step.detail }}</small> }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .prg { display: flex; flex-direction: column; gap: 2px; }
    .prg__step { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; }
    .prg__step--running { background: #eff6ff; }
    .prg__step--done { background: #f0fdf9; }
    .prg__step--error { background: #fef2f2; }
    .prg__icon { display: grid; place-items: center; width: 22px; height: 22px; }
    .prg__icon mat-icon { font-size: 20px; width: 20px; height: 20px; }
    .prg__step--done .prg__icon mat-icon { color: #16a34a; }
    .prg__step--error .prg__icon mat-icon { color: #dc2626; }
    .prg__step--skipped .prg__icon mat-icon { color: #94a3b8; }
    .prg__dot { width: 10px; height: 10px; border-radius: 50%; background: #cbd5e1; }
    .prg__spinner { width: 16px; height: 16px; border: 2px solid #bfdbfe; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .prg__body { display: flex; flex-direction: column; }
    .prg__label { font-size: 0.85rem; font-weight: 600; color: #334155; }
    .prg__step--running .prg__label { color: #2563eb; }
    .prg__detail { font-size: 0.74rem; color: #94a3b8; }
  `]
})
export class OpsExecutionProgress {
  @Input() steps: ExecutionStep[] = [];
}
