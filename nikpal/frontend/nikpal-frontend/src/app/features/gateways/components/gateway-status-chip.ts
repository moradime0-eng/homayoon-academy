import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GatewayStatus } from '../gateway.models';

@Component({
  selector: 'gateway-status-chip',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class]="'chip--' + status"><span class="dot"></span>{{ label }}</span>`,
  styles: [`
    :host { display: inline-flex; }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
    .chip--online { background: #dcfce7; color: #166534; }
    .chip--offline { background: #fee2e2; color: #991b1b; }
    .chip--maintenance { background: #fef3c7; color: #92400e; }
    .chip--degraded { background: #ffedd5; color: #9a3412; }
  `]
})
export class GatewayStatusChip {
  @Input() status: GatewayStatus = 'online';
  @Input() label = '';
}
