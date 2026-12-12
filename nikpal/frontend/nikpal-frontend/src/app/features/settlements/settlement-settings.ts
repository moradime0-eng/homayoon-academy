import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

interface Settings {
  settlementHour: string;
  timeZone: string;
  settlementEnabled: boolean;
  [key: string]: any;
}

@Component({
  selector: 'app-settlement-settings',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatCardModule,
    MatDividerModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatProgressSpinnerModule, MatSelectModule, MatSlideToggleModule,
    MatSnackBarModule, TranslatePipe,
  ],
  styles: [`
    :host { display: block; direction: rtl; }
    .section {
      padding: 24px; border-radius: 18px; border: 1px solid #e8ecf1;
      background: #fff; margin-top: 20px;
    }
    .section + .section { margin-top: 20px; }
    .header {
      display: flex; align-items: center; gap: 12px; margin-bottom: 20px;
    }
    .header h3 {
      font-size: 1.05rem; font-weight: 700; color: #0f172a; margin: 0;
    }
    .header mat-icon { color: #00a86b; font-size: 24px; width: 24px; height: 24px; }
    .info-banner {
      padding: 12px 16px; background: #f0fdf4; border: 1px solid #bbf7d0;
      border-radius: 12px; margin-bottom: 20px; font-size: 0.85rem;
      color: #166534; display: flex; align-items: center; gap: 8px;
    }
    .info-banner mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .form-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
    }
    @media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } }
    .toggle-row {
      display: flex; align-items: center; gap: 12px; padding: 8px 0;
    }
    .toggle-label { font-size: 0.9rem; color: #334155; font-weight: 600; }
    .toggle-hint { font-size: 0.75rem; color: #94a3b8; }
    .divider {
      height: 1px; background: #e2e8f0; margin: 24px 0;
    }
    .actions { display: flex; justify-content: flex-end; margin-top: 20px; }
    .actions button { display: flex; align-items: center; gap: 8px; }
    mat-spinner { display: inline-block; }
  `],
  template: `
    <div class="section">
      <div class="header">
        <mat-icon>schedule</mat-icon>
        <h3>{{ 'settings.settlement.title' | translate }}</h3>
      </div>

      <div class="info-banner">
        <mat-icon>info</mat-icon>
        {{ 'settings.settlement.info' | translate }}
      </div>

      <div class="form-grid">
        <div class="toggle-row">
          <mat-slide-toggle [(ngModel)]="settlementEnabled" color="primary"></mat-slide-toggle>
          <div>
            <div class="toggle-label">{{ 'settings.settlement.enabled' | translate }}</div>
            <div class="toggle-hint">{{ 'settings.settlement.enabledHint' | translate }}</div>
          </div>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>{{ 'settings.settlement.time' | translate }}</mat-label>
          <input matInput type="time" [(ngModel)]="settlementHour" />
          <mat-icon matSuffix>schedule</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>{{ 'settings.settlement.timezone' | translate }}</mat-label>
          <mat-select [(ngModel)]="timeZone">
            <mat-option value="Asia/Tehran">Asia/Tehran (IRDT)</mat-option>
            <mat-option value="UTC">UTC</mat-option>
            <mat-option value="Europe/London">Europe/London (GMT)</mat-option>
            <mat-option value="America/New_York">America/New_York (EST)</mat-option>
            <mat-option value="Asia/Dubai">Asia/Dubai (GST)</mat-option>
          </mat-select>
          <mat-icon matSuffix>public</mat-icon>
        </mat-form-field>
      </div>

      <div class="divider"></div>

      <div class="header">
        <mat-icon>payments</mat-icon>
        <h3>کارمزد تسویه</h3>
      </div>

      <div class="info-banner">
        <mat-icon>info</mat-icon>
        فرمول: درصد از خالص تراکنش‌ها + مبلغ ثابت. اگر هر دو صفر باشد کارمزدی کسر نمی‌شود.
      </div>

      <div class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>درصد کارمزد (%)</mat-label>
          <input matInput type="number" [(ngModel)]="feePercent" min="0" max="100" step="0.1" />
          <mat-hint>مثال: 1.5 → یک و نیم درصد از خالص تراکنش‌ها</mat-hint>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>مبلغ ثابت کارمزد (ریال)</mat-label>
          <input matInput type="number" [(ngModel)]="feeFixed" min="0" step="1000" />
          <mat-hint>مبلغ ثابت اضافه‌شده به کارمزد (بعد از درصد)</mat-hint>
        </mat-form-field>
      </div>

      <div class="actions">
        <button mat-flat-button color="primary" (click)="save()" [disabled]="saving() || loading()">
          @if (saving()) { <mat-spinner diameter="20"></mat-spinner> }
          {{ 'common.save' | translate }}
        </button>
      </div>
    </div>
  `,
})
export class SettlementSettings implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  settlementHour = '02:00';
  timeZone = 'Asia/Tehran';
  settlementEnabled = true;
  feePercent = 1.5;
  feeFixed = 0;
  saving = signal(false);
  loading = signal(true);

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.loading.set(true);
    this.http.get<{ data: { settings: Settings } }>('/api/settings').subscribe({
      next: (res) => {
        const s = res.data.settings;
        this.settlementHour = s.settlementHour || '02:00';
        this.timeZone = s.timeZone || 'Asia/Tehran';
        this.settlementEnabled = s.settlementEnabled !== false;
        this.feePercent = s['feePercent'] ?? 1.5;
        this.feeFixed = s['feeFixed'] ?? 0;
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snack.open(this.translate.instant('settings.loadError'), '', { duration: 4000, direction: 'rtl' });
      },
    });
  }

  save(): void {
    this.saving.set(true);
    this.http.put<{ data: { settings: Settings } }>('/api/settings', {
      settlementHour: this.settlementHour,
      timeZone: this.timeZone,
      settlementEnabled: this.settlementEnabled,
      feePercent: this.feePercent,
      feeFixed: this.feeFixed,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.snack.open(this.translate.instant('settings.saved'), '', { duration: 3000, direction: 'rtl' });
      },
      error: (err) => {
        this.saving.set(false);
        this.snack.open(err?.error?.message || this.translate.instant('settings.saveError'), '', { duration: 5000, direction: 'rtl' });
      },
    });
  }
}
