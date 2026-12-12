import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { getProvider } from '../providers/provider-registry';

@Component({
  selector: 'provider-chip',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="provider-chip" [style.background]="bg" [style.color]="fg">
      <span class="provider-chip__mark">{{ initials }}</span>
      <span class="provider-chip__name">{{ displayName }}</span>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .provider-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px 4px 4px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .provider-chip__mark {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: rgba(255,255,255,0.25);
      display: grid;
      place-items: center;
      font-size: 0.7rem;
    }
  `]
})
export class ProviderChip {
  @Input() set code(value: string) {
    this._code = value;
    const p = getProvider(value);
    this.displayName = p?.displayName ?? value;
    this.bg = p?.logoColor ?? '#475569';
    this.fg = p?.logoTextColor ?? '#ffffff';
    this.initials = (p?.displayName ?? value).slice(0, 2).toUpperCase();
  }
  get code(): string {
    return this._code;
  }
  private _code = '';
  displayName = '';
  bg = '#475569';
  fg = '#ffffff';
  initials = '';
}
