import { CommonModule } from '@angular/common';
import { Component, Inject, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { TranslatePipe } from '@ngx-translate/core';
import { PaymentEvent, PaymentService, ProviderError, Transaction } from './payment.service';
import { SmartDatePipe } from '../../shared/pipes/smart-date.pipe';

export interface TransactionDetailData {
  transaction: Transaction;
}

interface ProviderDiagnostic {
  provider?: string;
  method?: string;
  httpStatus?: number;
  providerCode?: string;
  providerMessage?: string;
  timestamp?: string;
  durationMs?: number;
  errorMessage?: string;
  errorCategory?: string;
  errorType?: string;
  rawResponse?: unknown;
  parsedResponse?: unknown;
  providerError?: unknown;
}

@Component({
  selector: 'app-transaction-detail-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, MatButtonModule, MatDialogModule,
    MatIconModule, MatSnackBarModule, MatTabsModule, TranslatePipe, SmartDatePipe,
  ],
  styles: [`
    :host { display: block; direction: rtl; font-family: 'Vazirmatn', sans-serif; }
    .dialog-wrapper { max-width: 560px; }

    /* ── Header ── */
    .dialog-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 20px 24px 12px; border-bottom: 1px solid #f1f5f9;
    }
    .dialog-title { display: flex; align-items: center; gap: 10px; }
    .dialog-title mat-icon { color: #00a86b; font-size: 24px; width: 24px; height: 24px; }
    .dialog-title span { font-size: 1.1rem; font-weight: 800; color: #0f172a; }
    .close-btn { color: #94a3b8; }

    /* ── Hero Summary ── */
    .hero {
      display: flex; align-items: center; justify-content: space-between; gap: 16px;
      padding: 16px 24px; background: linear-gradient(135deg, #f0fdf4, #ecfdf5);
      border-bottom: 1px solid #d1fae5;
    }
    .hero-amount { font-size: 1.5rem; font-weight: 800; color: #059669; }
    .hero-amount small { font-size: 0.75rem; font-weight: 600; color: #6b7280; margin-right: 4px; }
    .hero-status { font-size: 0.72rem; font-weight: 700; padding: 4px 12px; border-radius: 999px; }
    .st-SUCCESS, .st-VERIFIED { background: #dcfce7; color: #166534; }
    .st-FAILED, .st-REQUEST_FAILED, .st-VERIFY_FAILED, .st-CALLBACK_FAILED, .st-CANCELLED, .st-CANCELED, .st-EXPIRED, .st-UNKNOWN { background: #fee2e2; color: #991b1b; }
    .st-CREATED, .st-PENDING, .st-PAYMENT_REQUESTED, .st-REDIRECTED_TO_BANK, .st-CALLBACK_RECEIVED, .st-VERIFYING { background: #fef3c7; color: #92400e; }

    /* ── Tabs ── */
    .dialog-tabs { padding: 0 24px; }
    .dialog-body { padding: 16px 24px 20px; }

    /* ── Info Grid ── */
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .info-grid.full { grid-template-columns: 1fr; }
    .info-cell { background: #f8fafc; border: 1px solid #f1f5f9; border-radius: 10px; padding: 10px 12px; }
    .info-cell.wide { grid-column: 1 / -1; }
    .info-label { display: block; font-size: 0.68rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
    .info-value { font-size: 0.82rem; font-weight: 600; color: #0f172a; word-break: break-all; }
    .mono { font-family: 'SF Mono', 'Fira Code', monospace; font-size: 0.78rem; direction: ltr; text-align: left; }
    .url { color: #2563eb; font-family: monospace; font-size: 0.75rem; word-break: break-all; direction: ltr; text-align: left; }

    /* ── Error ── */
    .error-banner {
      display: flex; align-items: flex-start; gap: 10px; padding: 12px 24px;
      background: #fff5f5; border-bottom: 1px solid #fecaca;
    }
    .error-banner mat-icon { color: #dc2626; font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; margin-top: 2px; }
    .error-text { font-size: 0.82rem; color: #991b1b; line-height: 1.5; }
    .error-code { font-family: monospace; background: #fee2e2; padding: 1px 6px; border-radius: 4px; font-size: 0.75rem; }

    /* ── Timeline ── */
    .timeline { display: flex; flex-direction: column; gap: 8px; }
    .tl-item {
      display: flex; gap: 10px; padding: 10px 12px;
      background: #f8fafc; border: 1px solid #f1f5f9; border-radius: 10px;
    }
    .tl-dot { width: 8px; height: 8px; border-radius: 50%; background: #00a86b; flex-shrink: 0; margin-top: 6px; }
    .tl-item:first-child .tl-dot { background: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.15); }
    .tl-body { flex: 1; min-width: 0; }
    .tl-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 2px; }
    .tl-title { font-size: 0.78rem; font-weight: 700; color: #0f172a; }
    .tl-time { font-size: 0.68rem; color: #94a3b8; white-space: nowrap; }
    .tl-detail { font-size: 0.72rem; color: #64748b; }

    /* ── Technical ── */
    .tech-toggle { display: flex; align-items: center; gap: 6px; cursor: pointer; color: #0f766e; font-weight: 700; font-size: 0.82rem; padding: 8px 0; border: none; background: none; }
    .tech-toggle mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .tech-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px; }
    .tech-field { background: #0f172a; border-radius: 8px; padding: 8px 10px; }
    .tech-field label { display: block; color: #64748b; font-size: 0.65rem; font-weight: 600; margin-bottom: 2px; }
    .tech-field span { color: #e2e8f0; font-family: monospace; font-size: 0.72rem; word-break: break-all; }
    .tech-pre { background: #0f172a; color: #e2e8f0; border-radius: 8px; padding: 10px; font-family: monospace; font-size: 0.7rem; overflow: auto; max-height: 160px; white-space: pre-wrap; line-height: 1.5; margin: 0; }
    .tech-sub { font-size: 0.72rem; font-weight: 700; color: #475569; margin: 10px 0 4px; }

    /* ── Empty ── */
    .empty { color: #94a3b8; font-size: 0.82rem; padding: 16px 0; text-align: center; }

    /* ── Actions ── */
    .dialog-actions {
      display: flex; gap: 8px; justify-content: flex-end;
      padding: 12px 24px; border-top: 1px solid #f1f5f9;
    }
    .dialog-actions button { border-radius: 10px; font-size: 0.82rem; }

    @media (max-width: 480px) {
      .info-grid, .tech-grid { grid-template-columns: 1fr; }
      .hero { flex-direction: column; align-items: flex-start; }
    }
  `],
  template: `
    <div class="dialog-wrapper">
      <!-- Header -->
      <div class="dialog-header">
        <div class="dialog-title">
          <mat-icon>receipt_long</mat-icon>
          <span>{{ 'payment.detail.title' | translate }}</span>
        </div>
        <button mat-icon-button class="close-btn" (click)="dialogRef.close()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- Hero Summary -->
      <div class="hero">
        <div>
          <div class="hero-amount"><small>{{ 'common.rial' | translate }}</small>{{ tx.amount | number }}</div>
          @if (tx.fee) {
            <div style="font-size:0.85rem;color:#b45309;margin-top:4px;">کارمزد: {{ tx.fee | number }} {{ 'common.rial' | translate }} · خالص: {{ (tx.amount - tx.fee) | number }} {{ 'common.rial' | translate }}</div>
          }
        </div>
        <span class="hero-status" [ngClass]="'st-' + tx.status">{{ 'payment.status.' + tx.status | translate }}</span>
      </div>

      <!-- Error Banner -->
      @if (providerError) {
        <div class="error-banner">
          <mat-icon>error_outline</mat-icon>
          <div class="error-text">
            <strong>{{ providerName }}</strong> — {{ providerError.message || diagnostic.providerMessage || '—' }}
            @if (providerError.code) {
              <span class="error-code">{{ providerError.code }}</span>
            }
          </div>
        </div>
      }

      <!-- Tabs -->
      <div class="dialog-tabs">
        <mat-tab-group animationDuration="200ms">
          <!-- Tab 1: Info -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon>info</mat-icon>&nbsp;اطلاعات</ng-template>
            <div class="dialog-body">
              <div class="info-grid">
                <div class="info-cell">
                  <span class="info-label">{{ 'payment.detail.authority' | translate }}</span>
                  <span class="info-value mono">{{ tx.authority }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-label">{{ 'payment.detail.merchant' | translate }}</span>
                  <span class="info-value mono">{{ tx.merchantId }}</span>
                </div>
                <div class="info-cell">
                  <span class="info-label">{{ 'payment.detail.gateway' | translate }}</span>
                  <span class="info-value">{{ tx.gatewayId }}</span>
                </div>
                @if (tx.referenceNumber) {
                  <div class="info-cell">
                    <span class="info-label">{{ 'payment.detail.referenceNumber' | translate }}</span>
                    <span class="info-value mono">{{ tx.referenceNumber }}</span>
                  </div>
                }
                <div class="info-cell">
                  <span class="info-label">{{ 'payment.detail.createdAt' | translate }}</span>
                  <span class="info-value">{{ tx.createdAt | smartDate:'medium' }}</span>
                </div>
                @if (tx.paidAt) {
                  <div class="info-cell">
                    <span class="info-label">{{ 'payment.detail.paidAt' | translate }}</span>
                    <span class="info-value">{{ tx.paidAt | smartDate:'medium' }}</span>
                  </div>
                }
                @if (tx.description) {
                  <div class="info-cell wide">
                    <span class="info-label">{{ 'payment.detail.description' | translate }}</span>
                    <span class="info-value">{{ tx.description }}</span>
                  </div>
                }
                @if (tx.paymentUrl) {
                  <div class="info-cell wide">
                    <span class="info-label">{{ 'payment.detail.paymentUrl' | translate }}</span>
                    <span class="info-value url">{{ tx.paymentUrl }}</span>
                  </div>
                }
                <div class="info-cell wide">
                  <span class="info-label">{{ 'payment.detail.callbackUrl' | translate }}</span>
                  <span class="info-value url">{{ tx.callbackUrl }}</span>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 2: Timeline -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon>timeline</mat-icon>&nbsp;رویدادها</ng-template>
            <div class="dialog-body">
              @if (events.length > 0) {
                <div class="timeline">
                  @for (event of events; track event._id || event.createdAt || event.eventType) {
                    <div class="tl-item">
                      <div class="tl-dot"></div>
                      <div class="tl-body">
                        <div class="tl-head">
                          <span class="tl-title">{{ eventLabel(event.eventType) }}</span>
                          <span class="tl-time">{{ event.createdAt | smartDate:'medium' }}</span>
                        </div>
                        @if (event.providerMessage || event.errorMessage) {
                          <div class="tl-detail">{{ event.providerMessage || event.errorMessage }}</div>
                        }
                        @if (event.providerCode) {
                          <div class="tl-detail">کد: {{ event.providerCode }}</div>
                        }
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <div class="empty">{{ 'payment.detail.emptyTimeline' | translate }}</div>
              }
            </div>
          </mat-tab>

          <!-- Tab 3: Technical -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon>code</mat-icon>&nbsp;فنی</ng-template>
            <div class="dialog-body">
              <div class="tech-grid">
                <div class="tech-field"><label>Provider</label><span>{{ providerName }}</span></div>
                <div class="tech-field"><label>Method</label><span>{{ diagnostic.method || '—' }}</span></div>
                <div class="tech-field"><label>HTTP Status</label><span>{{ diagnostic.httpStatus || '—' }}</span></div>
                <div class="tech-field"><label>Duration</label><span>{{ diagnostic.durationMs || '—' }} ms</span></div>
                <div class="tech-field"><label>Provider Code</label><span>{{ diagnostic.providerCode || providerError?.code || '—' }}</span></div>
                <div class="tech-field"><label>Provider Message</label><span>{{ diagnostic.providerMessage || '—' }}</span></div>
              </div>
              @if (parsedResponse) {
                <div class="tech-sub">Parsed Response</div>
                <pre class="tech-pre">{{ parsedResponse }}</pre>
              }
              @if (rawResponse) {
                <div class="tech-sub">Raw Response</div>
                <pre class="tech-pre">{{ rawResponse }}</pre>
              }
            </div>
          </mat-tab>
        </mat-tab-group>
      </div>

      <!-- Actions -->
      <div class="dialog-actions">
        @if (tx.paymentUrl) {
          <button mat-stroked-button (click)="copyUrl()">
            <mat-icon>content_copy</mat-icon> {{ 'common.copy' | translate }}
          </button>
        }
        @if (tx.status === 'SUCCESS') {
          <button mat-raised-button color="primary" (click)="verify()">
            <mat-icon>verified</mat-icon> {{ 'payment.detail.verify' | translate }}
          </button>
        }
        <button mat-button (click)="dialogRef.close()">{{ 'common.close' | translate }}</button>
      </div>
    </div>
  `
})
export class TransactionDetailDialog implements OnInit {
  events: PaymentEvent[] = [];
  technicalPayload = '';

  constructor(
    public dialogRef: MatDialogRef<TransactionDetailDialog>,
    @Inject(MAT_DIALOG_DATA) public data: TransactionDetailData,
    private paymentService: PaymentService,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.technicalPayload = JSON.stringify({ transaction: this.tx, events: this.events }, null, 2);
    this.loadEvents();
  }

  get tx(): Transaction {
    return this.data.transaction;
  }

  eventLabel(eventType: string): string {
    const map: Record<string, string> = {
      PAYMENT_CREATED: 'ایجاد تراکنش',
      PAYMENT_REQUEST_SENT: 'ارسال درخواست پرداخت',
      PAYMENT_REQUEST_SUCCESS: 'تأیید درخواست پرداخت',
      PAYMENT_REQUEST_FAILED: 'خطا در درخواست پرداخت',
      REDIRECT_STARTED: 'شروع انتقال به درگاه',
      CALLBACK_RECEIVED: 'دریافت بازگشت',
      CALLBACK_FAILED: 'خطای بازگشت',
      CALLBACK_INVALID: 'بازگشت نامعتبر',
      VERIFY_REQUEST_SENT: 'ارسال درخواست تأیید',
      VERIFY_SUCCESS: 'تأیید موفق',
      VERIFY_FAILED: 'تأیید ناموفق',
      PAYMENT_SUCCESS: 'پرداخت موفق',
      PAYMENT_FAILED: 'پرداخت ناموفق',
      PAYMENT_CANCELLED: 'پرداخت لغو شده',
      PAYMENT_EXPIRED: 'پرداخت منقضی شده',
    };
    return map[eventType] ?? eventType;
  }

  private loadEvents(): void {
    this.paymentService.listPaymentEvents(this.tx._id).subscribe({
      next: (res) => {
        this.events = [...(res.data ?? [])].sort((a, b) => {
          const aTime = new Date(a.createdAt ?? 0).getTime();
          const bTime = new Date(b.createdAt ?? 0).getTime();
          return aTime - bTime;
        });
        this.technicalPayload = JSON.stringify({ transaction: this.tx, events: this.events }, null, 2);
      },
      error: () => {
        this.events = [];
      },
    });
  }

  get diagnostic(): ProviderDiagnostic {
    const event = [...this.events].reverse().find((candidate) => {
      const metadata = candidate.metadata ?? {};
      return candidate.errorMessage || metadata['providerError'] || metadata['rawResponse'] || metadata['communicationLog'];
    });
    const metadata = event?.metadata ?? {};
    const details = this.asRecord(metadata['details']);
    const log = this.asRecord(metadata['communicationLog'] ?? details['communicationLog']);
    return {
      ...metadata,
      ...details,
      ...log,
      provider: event?.provider ?? log['provider'],
      providerCode: metadata['providerStatusCode'] ?? details['statusCode'] ?? log['providerStatusCode'] ?? metadata['providerCode'],
      providerMessage: metadata['providerMessage'] ?? details['providerMessage'] ?? log['providerMessage'],
      rawResponse: metadata['rawResponse'] ?? details['rawResponse'] ?? log['rawResponse'],
      parsedResponse: metadata['parsedResponse'] ?? details['parsedResponse'] ?? log['parsedResponse'],
      timestamp: log['timestamp'] ?? event?.createdAt,
    } as ProviderDiagnostic;
  }

  get providerError(): ProviderError | undefined {
    const error = this.asRecord(this.diagnostic.providerError);
    if (Object.keys(error).length > 0) return error as ProviderError;
    if (this.diagnostic.providerCode || this.diagnostic.errorMessage) {
      return {
        category: this.diagnostic.errorCategory ?? this.diagnostic.errorType ?? 'PROVIDER_ERROR',
        code: this.diagnostic.providerCode,
        message: this.diagnostic.providerMessage ?? this.diagnostic.errorMessage,
        timestamp: this.diagnostic.timestamp,
        durationMs: this.diagnostic.durationMs,
      };
    }
    return undefined;
  }

  get providerName(): string {
    const names: Record<string, string> = { mellat: 'ملت', dummy: 'آزمایشی', parsian: 'پارسیان' };
    const provider = String(this.diagnostic.provider ?? '').toLowerCase();
    return names[provider] ?? (provider || '—');
  }

  get rawResponse(): string {
    return this.maskSensitiveText(String(this.diagnostic.rawResponse ?? ''));
  }

  get parsedResponse(): string {
    const parsed = this.diagnostic.parsedResponse ?? {
      providerCode: this.diagnostic.providerCode,
      providerMessage: this.diagnostic.providerMessage,
    };
    return this.maskSensitiveText(typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2));
  }

  errorCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      PROVIDER_ERROR: 'خطای PSP', NETWORK_ERROR: 'خطای شبکه', SOAP_ERROR: 'خطای SOAP',
      APPLICATION_ERROR: 'خطای برنامه', VALIDATION_ERROR: 'خطای اعتبارسنجی',
    };
    return labels[category] ?? `وضعیت: ${category}`;
  }

  private asRecord(value: unknown): Record<string, any> {
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : {};
  }

  private maskSensitiveText(value: string): string {
    return value.replace(
      /(<(?:password|userPassword|apiKey|secret|token|authorization|cardNumber|pan|cvv|cvc|pin|privateKey|sessionKey|signature)\b[^>]*>)[\s\S]*?(<\/[^>]+>)/gi,
      '$1********$2',
    );
  }

  copyUrl(): void {
    if (this.tx.paymentUrl) {
      navigator.clipboard.writeText(this.tx.paymentUrl).then(() => {
        this.snack.open('لینک کپی شد', '', { duration: 2000, direction: 'rtl' });
      });
    }
  }

  verify(): void {
    // Emit verify event through dialog result
    this.dialogRef.close({ action: 'verify', authority: this.tx.authority });
  }
}
