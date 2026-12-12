import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `<div class="skeleton" [style.width]="width" [style.height]="height"></div>`,
  styles: [
    `.skeleton{display:block;background:linear-gradient(90deg,#f1f5f9,#e2e8f0,#f1f5f9);background-size:200% 100%;animation:shimmer 1.2s infinite;border-radius:8px}`,
    `@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`
  ]
})
export class Skeleton {
  @Input() width = '100%';
  @Input() height = '16px';
}
