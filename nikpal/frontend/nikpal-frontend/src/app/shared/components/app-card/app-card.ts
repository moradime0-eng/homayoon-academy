import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="app-card">
      @if (title) {
        <header class="app-card__header">
          <h3>{{ title }}</h3>
          @if (subtitle) {
            <p>{{ subtitle }}</p>
          }
        </header>
      }
      <div class="app-card__body">
        <ng-content></ng-content>
      </div>
    </section>
  `,
  styles: [
    `:host { display: block; }`,
    `.app-card { height: 100%; background: rgba(255, 255, 255, 0.94); border: 1px solid #dfe8ee; border-radius: 22px; box-shadow: 0 10px 28px rgba(15, 23, 42, 0.06); padding: 20px; }`,
    `.app-card__header { margin-bottom: 16px; }`,
    `.app-card__header h3 { margin: 0 0 4px; font-size: 1rem; font-weight: 800; color: #14213d; }`,
    `.app-card__header p { margin: 0; color: #64748b; font-size: 0.9rem; }`,
    `.app-card__body { display: grid; gap: 12px; }`
  ]
})
export class AppCard {
  @Input() title = '';
  @Input() subtitle = '';
}
