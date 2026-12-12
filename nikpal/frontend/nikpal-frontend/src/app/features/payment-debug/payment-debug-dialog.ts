import { CommonModule } from '@angular/common';
import { Component, Inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe } from '@ngx-translate/core';
import { PaymentDebugResponse } from './payment-debug.models';

@Component({
  selector: 'app-payment-debug-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, MatButtonModule, MatCardModule, MatDialogModule,
    MatIconModule, MatSnackBarModule,
  ],
  styles: [`
    :host { display: block; direction: rtl; }
    .dialog-title {
      display: flex; align-items: center; gap: 12px;
      font-size: 1.25rem; font-weight: 700; color: #0f172a;
      padding: 20px 24px 0;
    }
    .dialog-title mat-icon { color: #00a86b; font-size: 28px; width: 28px; height: 28px; }
    .dialog-content { padding: 16px 24px; }
    .info-grid { display: grid; gap: 12px; }
    .info-row {
      display: flex; flex-direction: column; gap: 4px;
      padding: 12px; background: #f8fafc; border-radius: 12px;
      border: 1px solid #e8ecf1;
    }
    .info-label { font-size: 0.75rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
    .info-value { font-size: 0.9rem; font-weight: 600; color: #0f172a; word-break: break-all; }
    .info-value.url { color: #2563eb; font-size: 0.82rem; font-family: monospace; user-select: all; }
    .amount-value { color: #00a86b; font-size: 1.1rem; }
    .dialog-actions {
      display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end;
      padding: 16px 24px 20px;
    }
    .dialog-actions button { min-width: 100px; }
    @media (max-width: 480px) {
      .dialog-actions { flex-direction: column; }
      .dialog-actions button { width: 100%; }
    }
    .dark-theme .info-row { background: #1e293b; border-color: #334155; }
    .dark-theme .info-value { color: #f1f5f9; }
    .dark-theme .dialog-title { color: #f1f5f9; }
  `],
  template: `
    <div class="dialog-title">
      <mat-icon>check_circle</mat-icon>
      <span>درخواست پرداخت ایجاد شد</span>
    </div>

    <div class="dialog-content">
      <div class="info-grid">
        <div class="info-row">
          <span class="info-label">شناسه پرداخت (Authority)</span>
          <span class="info-value">{{ data.authority }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">درگاه</span>
          <span class="info-value">{{ data.gateway }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">مبلغ</span>
          <span class="info-value amount-value">{{ data.amount | number }} ریال</span>
        </div>
        <div class="info-row">
          <span class="info-label">پذیرنده</span>
          <span class="info-value">{{ data.merchantCode || '---' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">لینک پرداخت</span>
          <span class="info-value url" (click)="copyUrl()">{{ data.paymentUrl }}</span>
        </div>
        @if (data.sandboxUrl) {
          <div class="info-row">
            <span class="info-label">لینک آزمایشی (Sandbox)</span>
            <span class="info-value url">{{ data.sandboxUrl }}</span>
          </div>
        }
      </div>
    </div>

    <div class="dialog-actions">
      <button mat-stroked-button (click)="copyUrl()">
        <mat-icon>content_copy</mat-icon> کپی لینک
      </button>
      <button mat-raised-button color="primary" (click)="openGateway()">
        <mat-icon>open_in_new</mat-icon> Open Payment Gateway
      </button>
      @if (data.sandboxUrl) {
        <button mat-stroked-button (click)="openSandbox()">
          <mat-icon>science</mat-icon> Open Sandbox
        </button>
      }
      <button mat-stroked-button (click)="dialogRef.close('viewLogs')">
        <mat-icon>article</mat-icon> مشاهده لاگ
      </button>
      <button mat-button (click)="dialogRef.close()">بستن</button>
    </div>
  `,
})
export class PaymentDebugDialog {
  constructor(
    public dialogRef: MatDialogRef<PaymentDebugDialog>,
    @Inject(MAT_DIALOG_DATA) public data: PaymentDebugResponse,
    private snack: MatSnackBar,
  ) {}

  copyUrl(): void {
    navigator.clipboard.writeText(this.data.paymentUrl).then(() => {
      this.snack.open('لینک کپی شد', '', { duration: 2000, direction: 'rtl' });
    });
  }

  openGateway(): void {
    window.open(this.data.paymentUrl, '_blank');
  }

  openSandbox(): void {
    if (this.data.sandboxUrl) {
      window.open(this.data.sandboxUrl, '_blank');
    }
  }
}