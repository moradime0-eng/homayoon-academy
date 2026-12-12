import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-badge" [class]="variant">
      {{ label }}
    </span>
  `,
  styles: [
    `:host { display: inline-block; }`,
    `.status-badge { display: inline-flex; align-items: center; padding: 6px 10px; border-radius: 999px; font-size: 0.85rem; font-weight: 600; }`,
    `.success { background: #ecfdf5; color: #16a34a; }`,
    `.warning { background: #fffbeb; color: #d97706; }`,
    `.neutral { background: #f1f5f9; color: #475569; }`
  ]
})
export class StatusBadge {
  @Input() label = '';
  @Input() variant: 'success' | 'warning' | 'neutral' = 'neutral';
}
