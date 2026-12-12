import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';

function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let jm: number, jd: number;
  if (days < 186) { jm = 1 + Math.floor(days / 31); jd = 1 + (days % 31); }
  else { jm = 7 + Math.floor((days - 186) / 30); jd = 1 + ((days - 186) % 30); }
  return [jy, jm, jd];
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  jy += 1595;
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) { days--; gy += 100 * Math.floor(days / 36524); days %= 36524; if (days >= 365) days++; }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let gd = days + 1;
  const sal_a = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
  return [gy, gm, gd];
}

function pad(n: number): string { return n < 10 ? '0' + n : '' + n; }

function toJalaliString(value: string | Date, format: string): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (isNaN(d.getTime())) return '—';
  const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const hh = pad(d.getHours()), mm = pad(d.getMinutes()), ss = pad(d.getSeconds());
  switch (format) {
    case 'yyyy/MM/dd': case 'short': case 'mediumDate': case 'shortDate': return `${jy}/${pad(jm)}/${pad(jd)}`;
    case 'yyyy/MM/dd HH:mm': case 'medium': return `${jy}/${pad(jm)}/${pad(jd)} ${hh}:${mm}`;
    case 'yyyy/MM/dd HH:mm:ss': return `${jy}/${pad(jm)}/${pad(jd)} ${hh}:${mm}:${ss}`;
    case 'HH:mm:ss': return `${hh}:${mm}:${ss}`;
    case 'HH:mm': return `${hh}:${mm}`;
    default: return `${jy}/${pad(jm)}/${pad(jd)} ${hh}:${mm}`;
  }
}

const EN_FORMATS: Record<string, Intl.DateTimeFormatOptions> = {
  'short': { year: 'numeric', month: '2-digit', day: '2-digit' },
  'medium': { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false },
  'long': { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false },
  'mediumDate': { year: 'numeric', month: '2-digit', day: '2-digit' },
  'yyyy/MM/dd': { year: 'numeric', month: '2-digit', day: '2-digit' },
  'yyyy/MM/dd HH:mm': { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false },
  'yyyy/MM/dd HH:mm:ss': { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false },
  'HH:mm:ss': { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false },
  'HH:mm': { hour: '2-digit', minute: '2-digit', hour12: false },
};

@Pipe({ name: 'smartDate', standalone: true })
export class SmartDatePipe implements PipeTransform {
  private readonly lang = inject(LanguageService);
  transform(value: string | Date | undefined | null, fmt: string = 'medium'): string {
    if (!value) return '—';
    if (this.lang.currentLanguage() === 'fa') return toJalaliString(value, fmt);
    const d = new Date(value);
    if (isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', EN_FORMATS[fmt] ?? EN_FORMATS['medium']!).format(d);
  }
}

/** Get today's Jalali date as yyyy/mm/dd */
export function todayJalali(): string {
  const now = new Date();
  const [jy, jm, jd] = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  return `${jy}/${pad(jm)}/${pad(jd)}`;
}

/** Convert a Jalali yyyy/mm/dd string to a Gregorian ISO date string (yyyy-mm-dd) */
export function jalaliToIso(jalaliStr: string): string | null {
  if (!jalaliStr) return null;
  const p = jalaliStr.split(/[\/\-]/);
  if (p.length < 3) return null;
  const [gy, gm, gd] = jalaliToGregorian(+p[0], +p[1], +p[2]);
  return `${gy}-${pad(gm)}-${pad(gd)}`;
}

@Pipe({ name: 'smartCurrency', standalone: true })
export class SmartCurrencyPipe implements PipeTransform {
  private readonly lang = inject(LanguageService);
  transform(value: number | undefined | null): string {
    if (value == null) return '—';
    return this.lang.currentLanguage() === 'fa'
      ? `${value.toLocaleString('fa-IR')} ریال`
      : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'IRR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
  }
}

@Pipe({ name: 'smartNumber', standalone: true })
export class SmartNumberPipe implements PipeTransform {
  private readonly lang = inject(LanguageService);
  transform(value: number | undefined | null): string {
    if (value == null) return '0';
    return value.toLocaleString(this.lang.currentLanguage() === 'fa' ? 'fa-IR' : 'en-US');
  }
}