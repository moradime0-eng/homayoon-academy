import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <article class="stat-card">
      <div class="stat-card__icon"><mat-icon>{{ icon }}</mat-icon></div>
      <div>
        <p class="stat-card__value">{{ value }}</p>
        <p class="stat-card__label">{{ label }}</p>
      </div>
    </article>
  `,
  styles: [
    `:host { display: block; }`,
    `.stat-card { display: flex; gap: 12px; align-items: center; min-height: 104px; background: rgba(255, 255, 255, 0.94); border: 1px solid #dfe8ee; border-radius: 20px; padding: 16px; box-shadow: 0 10px 28px rgba(15, 23, 42, 0.06); }`,
    `.stat-card__icon { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 16px; background: #e7fbf3; color: #00a86b; }`,
    `.stat-card__icon mat-icon { font-size: 24px; width: 24px; height: 24px; }`,
    `.stat-card__value { margin: 0 0 4px; font-size: 1.22rem; font-weight: 800; color: #14213d; }`,
    `.stat-card__label { margin: 0; color: #64748b; font-size: 0.9rem; }`
  ]
})
export class StatCard {
  @Input() icon = 'analytics';
  @Input() value = '0';
  @Input() label = '';
}
