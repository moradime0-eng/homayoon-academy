import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [MatButtonModule, MatMenuModule, MatIconModule, TranslatePipe],
  template: `
    <button matButton [matMenuTriggerFor]="menu" type="button">
      <mat-icon>language</mat-icon>
      <span>{{ currentLabel() }}</span>
    </button>

    <mat-menu #menu="matMenu">
      <button mat-menu-item (click)="switchLanguage('fa')">
        <span>{{ 'languages.persian' | translate }}</span>
      </button>
      <button mat-menu-item (click)="switchLanguage('en')">
        <span>{{ 'languages.english' | translate }}</span>
      </button>
    </mat-menu>
  `
})
export class LanguageSwitcher {
  private readonly languageService = inject(LanguageService);
  readonly currentLabel = () => this.languageService.currentLanguage() === 'fa' ? 'فارسی' : 'English';

  switchLanguage(language: 'fa' | 'en'): void {
    this.languageService.setLanguage(language);
  }
}
