import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { TranslateLoader, TranslationObject } from '@ngx-translate/core';

import en from '../../../assets/i18n/en.json';
import fa from '../../../assets/i18n/fa.json';

@Injectable()
export class CustomTranslateLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<TranslationObject> {
    return of((lang === 'en' ? en : fa) as TranslationObject);
  }
}
