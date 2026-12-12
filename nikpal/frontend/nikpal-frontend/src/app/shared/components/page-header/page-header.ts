import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  template: `
    <header class="page-header">
      <div>
        <p class="page-header__eyebrow" *ngIf="eyebrow">{{ eyebrow }}</p>
        <h2>{{ title }}</h2>
        <p class="page-header__subtitle" *ngIf="subtitle">{{ subtitle }}</p>
      </div>
      <div class="page-header__actions">
        <button mat-flat-button color="primary" *ngIf="primaryButton" (click)="primaryButton.action()">
          <mat-icon *ngIf="primaryButton.icon">{{ primaryButton.icon }}</mat-icon>
          {{ primaryButton.label }}
        </button>
        <button mat-stroked-button *ngFor="let a of secondaryActions" (click)="a.action()">
          <mat-icon *ngIf="a.icon">{{ a.icon }}</mat-icon>
          {{ a.label }}
        </button>
      </div>
    </header>
  `,
  styles: [
    `:host { display: block; }`,
    `.page-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; }`,
    `.page-header__eyebrow { margin: 0 0 4px; color: #00a86b; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; }`,
    `.page-header h2 { margin: 0; font-size: 1.35rem; color: #14213d; }`,
    `.page-header__subtitle { margin: 4px 0 0; color: #6b7280; font-size: .95rem; }`,
    `.page-header__actions { display: flex; gap: 8px; }`
  ]
})
export class PageHeader {
  @Input() eyebrow = '';
  @Input() title = '';
  @Input() subtitle?: string;
  @Input() primaryButton?: { label: string; icon?: string; action: () => void };
  @Input() secondaryActions: Array<{ label: string; icon?: string; action: () => void }> = [];
}
