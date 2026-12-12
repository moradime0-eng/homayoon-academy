import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'merchant-status-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class]="'chip--' + status">{{ label }}</span>`,
  styles: [`
    :host { display: inline-flex; }
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .chip--active { background: #dcfce7; color: #166534; }
    .chip--pending { background: #fef3c7; color: #92400e; }
    .chip--kyc_pending { background: #ede9fe; color: #5b21b6; }
    .chip--suspended { background: #ffedd5; color: #9a3412; }
    .chip--rejected { background: #fee2e2; color: #991b1b; }
    .chip--archived { background: #e2e8f0; color: #475569; }
  `]
})
export class MerchantStatusChip {
  @Input() status: string = 'pending';
  @Input() label: string = '';
}