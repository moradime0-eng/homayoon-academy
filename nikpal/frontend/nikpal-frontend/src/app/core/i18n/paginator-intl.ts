import { Inject, Injectable } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { MatPaginatorIntl } from '@angular/material/paginator';

@Injectable({ providedIn: 'root' })
export class AppPaginatorIntl extends MatPaginatorIntl {
  constructor(@Inject(DOCUMENT) private doc: Document) {
    super();
  }

  override itemsPerPageLabel = 'آیتم در هر صفحه:';
  override nextPageLabel = 'صفحه بعد';
  override previousPageLabel = 'صفحه قبل';
  override firstPageLabel = 'صفحه اول';
  override lastPageLabel = 'صفحه آخر';

  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    const isFa = this.doc.documentElement.lang === 'fa';
    if (length === 0 || pageSize === 0) {
      return isFa ? `۰ از ${this.toPersianNum(length)}` : `0 of ${length}`;
    }
    const startIndex = page * pageSize;
    const endIndex = Math.min(startIndex + pageSize, length);
    if (isFa) {
      return `${this.toPersianNum(startIndex + 1)} – ${this.toPersianNum(endIndex)} از ${this.toPersianNum(length)}`;
    }
    return `${startIndex + 1} – ${endIndex} of ${length}`;
  };

  private toPersianNum(n: number): string {
    const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return n.toString().replace(/\d/g, (d) => persianDigits[+d]);
  }
}
