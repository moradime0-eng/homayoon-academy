import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-search-input',
  standalone: true,
  imports: [CommonModule],
  template: `
    <label class="search-input">
      <span>🔎</span>
      <input [placeholder]="placeholder" />
    </label>
  `,
  styles: [
    `:host { display: block; }`,
    `.search-input { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 999px; background: #f8fafc; border: 1px solid #e2e8f0; color: #64748b; }`,
    `.search-input input { border: 0; outline: 0; background: transparent; width: 100%; color: #14213d; }`
  ]
})
export class SearchInput {
  @Input() placeholder = 'جستجو';
}
