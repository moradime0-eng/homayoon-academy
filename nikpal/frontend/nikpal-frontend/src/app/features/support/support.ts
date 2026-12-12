import { Component } from '@angular/core';
import { FeaturePreview } from '../../shared/components/feature-preview/feature-preview';

@Component({
  selector: 'app-support',
  standalone: true,
  imports: [FeaturePreview],
  template: `
    <app-feature-preview titleKey="pages.support.title" descriptionKey="pages.support.description" icon="support_agent"></app-feature-preview>
  `
})
export class Support {}
