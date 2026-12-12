import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-developer-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatCardModule,
    MatCheckboxModule, MatDividerModule, MatIconModule,
    MatSnackBarModule, MatSlideToggleModule,
  ],
  styles: [`
    :host { display: block; direction: rtl; }
    .dev-section { margin-top: 24px; }
    .dev-card {
      padding: 20px; border-radius: 18px; border: 1px solid #e8ecf1;
      background: #fafafa;
    }
    .dev-header {
      display: flex; align-items: center; gap: 12px; margin-bottom: 20px;
    }
    .dev-header mat-icon { color: #6366f1; font-size: 28px; width: 28px; height: 28px; }
    .dev-header h2 { margin: 0; font-size: 1.1rem; font-weight: 700; color: #0f172a; }
    .dev-header .badge {
      font-size: 0.7rem; background: #6366f1; color: white;
      padding: 2px 10px; border-radius: 20px; font-weight: 600;
    }
    .dev-toggle-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 0; gap: 16px;
    }
    .dev-toggle-row:not(:last-child) { border-bottom: 1px solid #e8ecf1; }
    .dev-toggle-label { display: flex; flex-direction: column; gap: 2px; }
    .dev-toggle-label .label { font-size: 0.9rem; font-weight: 600; color: #0f172a; }
    .dev-toggle-label .hint { font-size: 0.78rem; color: #94a3b8; }
    .dev-actions { margin-top: 20px; display: flex; justify-content: flex-end; gap: 8px; }
    .dev-master-toggle {
      padding: 16px; background: #eef2ff; border-radius: 14px; margin-bottom: 16px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .dev-master-toggle .label { font-weight: 700; color: #4338ca; }
    .dev-sub-options { padding-right: 16px; border-right: 2px solid #e0e7ff; }
    .disabled-row { opacity: 0.4; pointer-events: none; }
    .dark-theme .dev-card { background: #1e293b; border-color: #334155; }
    .dark-theme .dev-toggle-label .label { color: #f1f5f9; }
    .dark-theme .dev-master-toggle { background: #1e1b4b; }
    .dark-theme .dev-toggle-row { border-color: #334155; }
    .dark-theme .dev-sub-options { border-color: #312e81; }
  `],
  template: `
    <section class="dev-section">
      <div class="dev-card">
        <div class="dev-header">
          <mat-icon>developer_mode</mat-icon>
          <h2>تنظیمات توسعه‌دهنده</h2>
          <span class="badge">Developer</span>
        </div>

        <div class="dev-master-toggle">
          <span class="label">حالت توسعه‌دهنده</span>
          <mat-slide-toggle
            [checked]="developerMode()"
            (change)="developerMode.set($event.checked); onToggle('developerMode', $event.checked)"
            color="primary">
          </mat-slide-toggle>
        </div>

        <div class="dev-sub-options" [class.disabled-row]="!developerMode()">
          <div class="dev-toggle-row">
            <div class="dev-toggle-label">
              <span class="label">نمایش خطایابی پرداخت</span>
              <span class="hint">نمایش جزئیات فنی درخواست‌های پرداخت</span>
            </div>
            <mat-slide-toggle
              [checked]="paymentDebug()"
              [disabled]="!developerMode()"
              (change)="paymentDebug.set($event.checked); onToggle('paymentDebug', $event.checked)"
              color="primary">
            </mat-slide-toggle>
          </div>

          <div class="dev-toggle-row">
            <div class="dev-toggle-label">
              <span class="label">نمایش لینک پرداخت</span>
              <span class="hint">نمایش آدرس دقیق درگاه پرداخت در پاسخ</span>
            </div>
            <mat-slide-toggle
              [checked]="showPaymentUrl()"
              [disabled]="!developerMode()"
              (change)="showPaymentUrl.set($event.checked); onToggle('showPaymentUrl', $event.checked)"
              color="primary">
            </mat-slide-toggle>
          </div>

          <div class="dev-toggle-row">
            <div class="dev-toggle-label">
              <span class="label">نمایش درخواست‌های درگاه</span>
              <span class="hint">مشاهده پارامترهای ارسالی به درگاه بانک</span>
            </div>
            <mat-slide-toggle
              [checked]="showGatewayRequests()"
              [disabled]="!developerMode()"
              (change)="showGatewayRequests.set($event.checked); onToggle('showGatewayRequests', $event.checked)"
              color="primary">
            </mat-slide-toggle>
          </div>

          <div class="dev-toggle-row">
            <div class="dev-toggle-label">
              <span class="label">نمایش پاسخ‌های درگاه</span>
              <span class="hint">مشاهده پاسخ دریافتی از سرور بانک</span>
            </div>
            <mat-slide-toggle
              [checked]="showGatewayResponses()"
              [disabled]="!developerMode()"
              (change)="showGatewayResponses.set($event.checked); onToggle('showGatewayResponses', $event.checked)"
              color="primary">
            </mat-slide-toggle>
          </div>

          <div class="dev-toggle-row">
            <div class="dev-toggle-label">
              <span class="label">نمایش محیط آزمایشی</span>
              <span class="hint">فعال‌سازی لینک‌های Sandbox درگاه‌ها</span>
            </div>
            <mat-slide-toggle
              [checked]="enableSandboxViewer()"
              [disabled]="!developerMode()"
              (change)="enableSandboxViewer.set($event.checked); onToggle('enableSandboxViewer', $event.checked)"
              color="primary">
            </mat-slide-toggle>
          </div>
        </div>

        <div class="dev-actions">
          <button mat-stroked-button (click)="reset()">
            <mat-icon>refresh</mat-icon> بازنشانی
          </button>
        </div>
      </div>
    </section>
  `,
})
export class DeveloperSettings implements OnInit {
  private http = inject(HttpClient);
  private snack = inject(MatSnackBar);

  readonly developerMode = signal(false);
  readonly paymentDebug = signal(false);
  readonly showPaymentUrl = signal(false);
  readonly showGatewayRequests = signal(false);
  readonly showGatewayResponses = signal(false);
  readonly enableSandboxViewer = signal(false);

  ngOnInit(): void {
    this.loadSettings();
  }

  private loadSettings(): void {
    this.http.get<{ data: { settings: Record<string, any> } }>('/api/settings').subscribe({
      next: (res) => {
        const s = res.data?.settings;
        if (!s) return;
        this.developerMode.set(s['developerMode'] ?? false);
        this.paymentDebug.set(s['paymentDebug'] ?? false);
        this.showPaymentUrl.set(s['showPaymentUrl'] ?? false);
        this.showGatewayRequests.set(s['showGatewayRequests'] ?? false);
        this.showGatewayResponses.set(s['showGatewayResponses'] ?? false);
        this.enableSandboxViewer.set(s['enableSandboxViewer'] ?? false);
      },
      error: () => {
        console.warn('Failed to load developer settings');
      },
    });
  }

  onToggle(key: string, value: boolean): void {
    const payload: Record<string, any> = {
      developerMode: this.developerMode(),
      paymentDebug: this.paymentDebug(),
      showPaymentUrl: this.showPaymentUrl(),
      showGatewayRequests: this.showGatewayRequests(),
      showGatewayResponses: this.showGatewayResponses(),
      enableSandboxViewer: this.enableSandboxViewer(),
    };
    payload[key] = value;

    this.http.put('/api/settings', payload).subscribe({
      next: () => {
        this.snack.open('تنظیمات ذخیره شد', '', { duration: 2000, direction: 'rtl' });
      },
      error: () => {
        this.snack.open('خطا در ذخیره تنظیمات', '', { duration: 3000, direction: 'rtl' });
        this.loadSettings();
      },
    });
  }

  reset(): void {
    this.developerMode.set(false);
    this.paymentDebug.set(false);
    this.showPaymentUrl.set(false);
    this.showGatewayRequests.set(false);
    this.showGatewayResponses.set(false);
    this.enableSandboxViewer.set(false);
    this.onToggle('reset', false);
  }
}