import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'merchant-risk-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class]="'chip--' + level">{{ label }}</span>`,
  styles: [`
    :host { display: inline-flex; }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .chip--low { background: #dcfce7; color: #166534; }
    .chip--medium { background: #fef3c7; color: #92400e; }
    .chip--high { background: #fee2e2; color: #991b1b; }
    .chip--critical { background: #fce7f3; color: #9d174d; }
  `]
})
export class MerchantRiskChip {
  @Input() level: string = 'low';
  @Input() label: string = '';
}