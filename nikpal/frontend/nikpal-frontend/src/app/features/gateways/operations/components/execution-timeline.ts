import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ExecutionStep } from '../operations.models';

@Component({
  selector: 'ops-execution-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div class="tl">
      @for (step of steps; track step.key) {
        <div class="tl__item" [class]="'tl__item--' + step.status">
          <span class="tl__dot"></span>
          <div class="tl__content">
            <div class="tl__row">
              <strong>{{ step.labelKey | translate }}</strong>
              @if (step.startedAt) { <small>{{ step.startedAt }}</small> }
            </div>
            @if (step.finishedAt && step.startedAt) {
              <small class="tl__dur">{{ duration(step.startedAt, step.finishedAt) }}</small>
            }
            @if (step.detail) { <p class="tl__detail">{{ step.detail }}</p> }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .tl { position: relative; padding-inline-start: 22px; }
    .tl__item { position: relative; padding: 0 0 18px; }
    .tl__item::before { content: ''; position: absolute; inset-inline-start: -22px; top: 6px; bottom: -4px; width: 2px; background: #e2e8f0; }
    .tl__item:last-child::before { display: none; }
    .tl__dot { position: absolute; inset-inline-start: -27px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: #cbd5e1; }
    .tl__item--done .tl__dot { background: #16a34a; }
    .tl__item--running .tl__dot { background: #2563eb; }
    .tl__item--error .tl__dot { background: #dc2626; }
    .tl__row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .tl__row strong { font-size: 0.86rem; color: #0f172a; }
    .tl__row small { color: #94a3b8; font-size: 0.74rem; }
    .tl__dur { color: #64748b; font-size: 0.74rem; }
    .tl__detail { margin: 4px 0 0; font-size: 0.78rem; color: #475569; }
  `]
})
export class OpsExecutionTimeline {
  @Input() steps: ExecutionStep[] = [];

  duration(start: string, end: string): string {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    if (isNaN(s) || isNaN(e)) return '';
    return `${e - s} ms`;
  }
}
