import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HealthStatus } from '../gateway.models';

@Component({
  selector: 'health-badge',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="health-badge" [class]="'health--' + status"><span class="pulse"></span>{{ label }}</span>`,
  styles: [`
    :host { display: inline-flex; }
    .health-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .pulse {
      width: 8px; height: 8px; border-radius: 50%;
      background: currentColor;
      box-shadow: 0 0 0 0 currentColor;
      animation: pulse 1.8s infinite;
    }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(22,163,74,0.5); }
      70% { box-shadow: 0 0 0 6px rgba(22,163,74,0); }
      100% { box-shadow: 0 0 0 0 rgba(22,163,74,0); }
    }
    .health--online { background: #dcfce7; color: #166534; }
    .health--offline { background: #fee2e2; color: #991b1b; }
    .health--maintenance { background: #fef3c7; color: #92400e; }
    .health--degraded { background: #ffedd5; color: #9a3412; }
  `]
})
export class HealthBadge {
  @Input() status: HealthStatus = 'online';
  @Input() label = '';
}
