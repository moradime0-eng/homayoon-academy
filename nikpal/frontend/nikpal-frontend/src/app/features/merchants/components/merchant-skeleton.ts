import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'merchant-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="skel" [style.width]="width" [style.height]="height" [style.borderRadius]="radius"></div>
  `,
  styles: [`
    :host { display: block; }
    .skel {
      background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
      background-size: 200% 100%;
      animation: shimmer 1.4s ease-in-out infinite;
    }
    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `]
})
export class MerchantSkeleton {
  @Input() width = '100%';
  @Input() height = '16px';
  @Input() radius = '8px';
}