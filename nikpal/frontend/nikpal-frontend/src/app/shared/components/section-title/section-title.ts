import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-section-title',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="section-title">
      <div>
        <h3>{{ title }}</h3>
        @if (subtitle) {
          <p>{{ subtitle }}</p>
        }
      </div>
      <ng-content></ng-content>
    </div>
  `,
  styles: [
    `:host { display: block; }`,
    `.section-title { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; }`,
    `.section-title h3 { margin: 0; color: #14213d; font-size: 1rem; }`,
    `.section-title p { margin: 4px 0 0; color: #64748b; font-size: 0.9rem; }`
  ]
})
export class SectionTitle {
  @Input() title = '';
  @Input() subtitle = '';
}
