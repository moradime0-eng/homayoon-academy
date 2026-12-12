import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'merchant-stat-card',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="stat-card" [class.accent]="accent">
      <div class="stat-card__icon" [style.background]="iconBg" [style.color]="iconColor">
        <mat-icon>{{ icon }}</mat-icon>
      </div>
      <div class="stat-card__body">
        <span class="stat-card__value">{{ value }}</span>
        <span class="stat-card__label">{{ label }}</span>
      </div>
      @if (trend !== undefined) {
        <div class="stat-card__trend">
          <mat-icon class="trend-icon" [class.up]="trend! > 0" [class.down]="trend! < 0">
            {{ trend! > 0 ? 'trending_up' : 'trending_down' }}
          </mat-icon>
          <span>{{ trend! > 0 ? '+' : '' }}{{ trend }}%</span>
        </div>
      }
    </article>
  `,
  styles: [`
    :host { display: block; }
    .stat-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px 20px;
      background: #fff;
      border: 1px solid #e8ecf1;
      border-radius: 16px;
      transition: all 0.2s ease;
      cursor: default;
    }
    .stat-card:hover {
      border-color: #cbd5e1;
      box-shadow: 0 4px 16px rgba(0,0,0,0.04);
      transform: translateY(-1px);
    }
    .stat-card.accent {
      border-inline-start: 3px solid #00a86b;
    }
    .stat-card__icon {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .stat-card__icon mat-icon {
      font-size: 24px;
      width: 24px;
      height: 24px;
    }
    .stat-card__body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }
    .stat-card__value {
      font-size: 1.35rem;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.2;
    }
    .stat-card__label {
      font-size: 0.82rem;
      color: #64748b;
      font-weight: 500;
    }
    .stat-card__trend {
      display: flex;
      align-items: center;
      gap: 2px;
      font-size: 0.78rem;
      font-weight: 700;
      color: #64748b;
    }
    .trend-icon { font-size: 18px; width: 18px; height: 18px; }
    .trend-icon.up { color: #16a34a; }
    .trend-icon.down { color: #dc2626; }
  `]
})
export class MerchantStatCard {
  @Input() icon = 'store';
  @Input() value: string | number | null = '0';
  @Input() label = '';
  @Input() trend?: number;
  @Input() accent = false;
  @Input() iconBg = '#ecfdf5';
  @Input() iconColor = '#00a86b';
}