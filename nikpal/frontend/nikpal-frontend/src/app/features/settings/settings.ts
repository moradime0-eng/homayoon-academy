import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { DeveloperSettings } from '../payment-debug/developer-settings';
import { SettlementSettings } from '../settlements/settlement-settings';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatTabsModule, DeveloperSettings, SettlementSettings],
  template: `
    <div class="settings-page">
      <div class="page-header">
        <div class="page-header__left">
          <mat-icon>settings</mat-icon>
          <div>
            <h1>تنظیمات سامانه</h1>
            <p class="subtitle">مدیریت تنظیمات عمومی، تسویه و توسعه</p>
          </div>
        </div>
      </div>

      <mat-tab-group animationDuration="200ms" class="settings-tabs">
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon>account_balance</mat-icon>
            <span class="tab-label">تسویه حساب</span>
          </ng-template>
          <div class="tab-content">
            <app-settlement-settings />
          </div>
        </mat-tab>

        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon>code</mat-icon>
            <span class="tab-label">توسعه‌دهنده</span>
          </ng-template>
          <div class="tab-content">
            <app-developer-settings />
          </div>
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
  styles: [`
    .settings-page { max-width: 900px; margin: 0 auto; padding: 24px; }
    .page-header { margin-bottom: 24px; }
    .page-header__left { display: flex; align-items: center; gap: 14px; }
    .page-header__left mat-icon { color: #00a86b; font-size: 36px; width: 36px; height: 36px; }
    .page-header__left h1 { margin: 0; font-size: 1.6rem; font-weight: 800; color: #0f172a; }
    .subtitle { margin: 4px 0 0; font-size: 0.85rem; color: #64748b; }
    .settings-tabs { background: #fff; border-radius: 18px; border: 1px solid #e2e8f0; overflow: hidden; }
    .settings-tabs ::ng-deep .mat-mdc-tab { min-width: 140px; }
    .settings-tabs ::ng-deep .mat-mdc-tab .mdc-tab__text-label { display: flex; align-items: center; gap: 8px; }
    .settings-tabs ::ng-deep .mat-mdc-tab .mdc-tab__text-label mat-icon { font-size: 20px; width: 20px; height: 20px; }
    .tab-label { font-size: 0.9rem; font-weight: 600; }
    .tab-content { padding: 8px 4px; }
  `]
})
export class Settings {}
