import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';

import { EmptyState } from '../empty-state/empty-state';
import { PageCard } from '../page-card/page-card';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-feature-preview',
  standalone: true,
  imports: [MatIconModule, TranslatePipe, EmptyState, PageCard, StatusBadge],
  template: `
    <app-page-card [titleKey]="titleKey" [descriptionKey]="descriptionKey">
      <div class="feature-preview">
        <section class="feature-preview__hero">
          <div class="feature-preview__icon">
            <mat-icon>{{ icon }}</mat-icon>
          </div>
          <div>
            <app-status-badge [label]="'common.preview' | translate" variant="success"></app-status-badge>
            <h3>{{ titleKey | translate }}</h3>
            <p>{{ descriptionKey | translate }}</p>
          </div>
        </section>

        <section class="feature-preview__grid">
          <article>
            <mat-icon>view_quilt</mat-icon>
            <strong>{{ 'common.comingSoon' | translate }}</strong>
            <span>{{ 'pages.emptyDescription' | translate }}</span>
          </article>
          <article>
            <mat-icon>tune</mat-icon>
            <strong>{{ 'pages.uiReadyTitle' | translate }}</strong>
            <span>{{ 'pages.uiReadyDescription' | translate }}</span>
          </article>
          <article>
            <mat-icon>integration_instructions</mat-icon>
            <strong>{{ 'pages.logicPendingTitle' | translate }}</strong>
            <span>{{ 'pages.logicPendingDescription' | translate }}</span>
          </article>
        </section>

        <app-empty-state [title]="'pages.emptyTitle' | translate" [description]="'pages.emptyDescription' | translate"></app-empty-state>
      </div>
    </app-page-card>
  `,
  styles: [
    `:host { display: block; }`,
    `.feature-preview { display: grid; gap: 18px; }`,
    `.feature-preview__hero { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 16px; padding: 22px; border-radius: 22px; background: linear-gradient(135deg, #e7fbf3, #eff6ff); }`,
    `.feature-preview__icon { display: grid; place-items: center; width: 62px; height: 62px; border-radius: 20px; background: #00a86b; color: white; box-shadow: 0 16px 34px rgba(0, 168, 107, 0.24); }`,
    `.feature-preview__icon mat-icon { font-size: 32px; width: 32px; height: 32px; }`,
    `.feature-preview__hero h3 { margin: 12px 0 6px; color: #14213d; font-size: 1.35rem; }`,
    `.feature-preview__hero p { margin: 0; color: #64748b; }`,
    `.feature-preview__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }`,
    `.feature-preview__grid article { display: grid; gap: 8px; padding: 16px; border: 1px solid #dfe8ee; border-radius: 18px; background: #ffffff; }`,
    `.feature-preview__grid mat-icon { color: #00a86b; }`,
    `.feature-preview__grid strong { color: #14213d; }`,
    `.feature-preview__grid span { color: #64748b; font-size: 0.9rem; line-height: 1.7; }`,
    `@media (max-width: 900px) { .feature-preview__grid { grid-template-columns: 1fr; } .feature-preview__hero { grid-template-columns: 1fr; } }`
  ]
})
export class FeaturePreview {
  @Input({ required: true }) titleKey = '';
  @Input({ required: true }) descriptionKey = '';
  @Input() icon = 'dashboard_customize';
}
