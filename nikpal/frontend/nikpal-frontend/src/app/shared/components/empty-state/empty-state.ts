import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="empty-state">
      <div class="empty-state__icon">◌</div>
      <h3>{{ title }}</h3>
      <p>{{ description }}</p>
    </div>
  `,
  styles: [
    `:host { display: block; }`,
    `.empty-state { text-align: center; padding: 24px; border: 1px dashed #cbd5e1; border-radius: 18px; background: #f8fafc; color: #64748b; }`,
    `.empty-state__icon { font-size: 1.5rem; margin-bottom: 8px; }`,
    `.empty-state h3 { margin: 0 0 6px; color: #14213d; }`,
    `.empty-state p { margin: 0; }`
  ]
})
export class EmptyState {
  @Input() title = 'اطلاعاتی برای نمایش وجود ندارد.';
  @Input() description = 'در این بخش هنوز محتوایی درج نشده است.';
}
