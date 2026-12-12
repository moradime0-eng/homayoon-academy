import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'merchant-empty-state',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty">
      <div class="empty__icon">
        <mat-icon>{{ icon }}</mat-icon>
      </div>
      <h3 class="empty__title">{{ title }}</h3>
      <p class="empty__desc">{{ description }}</p>
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 64px 24px;
      text-align: center;
    }
    .empty__icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: #f1f5f9;
      display: grid;
      place-items: center;
      margin-bottom: 20px;
    }
    .empty__icon mat-icon {
      font-size: 36px;
      width: 36px;
      height: 36px;
      color: #94a3b8;
    }
    .empty__title {
      margin: 0 0 8px;
      font-size: 1.15rem;
      font-weight: 700;
      color: #0f172a;
    }
    .empty__desc {
      margin: 0 0 20px;
      color: #64748b;
      font-size: 0.9rem;
      max-width: 360px;
    }
  `]
})
export class MerchantEmptyState {
  @Input() icon = 'inventory_2';
  @Input() title = 'No data found';
  @Input() description = '';
}