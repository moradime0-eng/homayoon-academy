import { computed, inject, Injectable, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslateService } from '@ngx-translate/core';

export const SUPPORTED_LANGUAGES = ['fa', 'en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translateService = inject(TranslateService);
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = 'nikpal.language';
  private readonly defaultLanguage: SupportedLanguage = 'fa';

  readonly currentLanguage = signal<SupportedLanguage>('fa');
  readonly isRTL = computed(() => this.currentLanguage() === 'fa');

  constructor() {
    this.translateService.addLangs([...SUPPORTED_LANGUAGES]);
    this.translateService.setFallbackLang(this.defaultLanguage);
    this.setLanguage(this.defaultLanguage, false);
  }

  setLanguage(language: string, persist = true): void {
    const normalized = this.normalizeLanguage(language);
    this.translateService.use(normalized);
    this.currentLanguage.set(normalized);
    this.applyDocumentAttributes(normalized);

    if (persist) {
      localStorage.setItem(this.storageKey, normalized);
    }
  }

  private normalizeLanguage(language: string): SupportedLanguage {
    const normalized = language?.toLowerCase().split('-')[0];
    return normalized === 'en' ? 'en' : 'fa';
  }

  private applyDocumentAttributes(language: SupportedLanguage): void {
    const isRTL = language === 'fa';
    this.document.documentElement.lang = language;
    this.document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    this.document.body?.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
  }
}
