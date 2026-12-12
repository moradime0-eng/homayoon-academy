import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { PaymentService, GatewayWithTerminals, TerminalOption } from '../payment.service';
import { PaymentDialog, PaymentDialogData } from '../payment-dialog';

@Component({
  selector: 'app-payment-create',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, TranslatePipe,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatSelectModule, MatSlideToggleModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatDialogModule,
  ],
  styles: [`
    :host { display: block; direction: rtl; padding: 24px; }
    .page-header {
      display: flex; align-items: center; gap: 12px; margin-bottom: 24px;
    }
    .page-header h1 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
    .page-header mat-icon { color: #00a86b; font-size: 32px; width: 32px; height: 32px; }
    .form-card {
      max-width: 640px; padding: 24px; border-radius: 18px;
      border: 1px solid #e8ecf1;
    }
    .form-grid {
      display: flex; flex-direction: column; gap: 20px;
    }
    .form-row {
      display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
    }
    .form-actions {
      display: flex; gap: 12px; justify-content: flex-end; margin-top: 8px;
    }
    .amount-hint {
      font-size: 0.75rem; color: #94a3b8; margin-top: 4px;
    }
    .amount-preview {
      font-size: 1.1rem; font-weight: 700; color: #00a86b; margin-top: 4px;
    }
    .back-link {
      display: inline-flex; align-items: center; gap: 4px;
      color: #64748b; font-size: 0.85rem; text-decoration: none;
      margin-bottom: 16px; cursor: pointer;
    }
    .back-link:hover { color: #0f172a; }
    .sandbox-row {
      display: flex; align-items: center; gap: 12px;
      padding: 12px 16px; background: #f8fafc; border-radius: 12px;
      border: 1px solid #e8ecf1;
    }
    .sandbox-row mat-icon { color: #f59e0b; }
    .sandbox-label { font-size: 0.85rem; font-weight: 600; color: #334155; }
    .sandbox-hint { font-size: 0.72rem; color: #94a3b8; }
    .section-title {
      font-size: 0.85rem; font-weight: 700; color: #64748b;
      margin: 8px 0 4px; text-transform: uppercase; letter-spacing: 0.05em;
    }
    .term-option { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .term-gw { font-weight: 600; color: #0f172a; }
    .term-id { font-family: monospace; font-weight: 700; color: #00a86b; }
    .term-name { color: #64748b; font-size: 0.85em; }
    .env-badge {
      font-size: 0.65rem; font-weight: 700; padding: 2px 7px; border-radius: 999px;
      background: #fef3c7; color: #92400e; text-transform: uppercase;
    }
    @media (max-width: 600px) {
      .form-row { grid-template-columns: 1fr; }
    }
  `],
  template: `
    <a class="back-link" (click)="goBack()">
      <mat-icon>arrow_forward</mat-icon>
      {{ 'common.back' | translate }}
    </a>

    <div class="page-header">
      <mat-icon>add_payment</mat-icon>
      <h1>{{ 'payment.create.title' | translate }}</h1>
    </div>

    <mat-card class="form-card">
      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>{{ 'payment.create.merchantId' | translate }}</mat-label>
            <mat-select formControlName="merchantId" placeholder="انتخاب پذیرنده">
              @for (m of merchants(); track m.merchantId) {
                <mat-option [value]="m.merchantId">
                  {{ m.businessName }} ({{ m.merchantId }})
                </mat-option>
              }
            </mat-select>
            <mat-icon matSuffix>storefront</mat-icon>
            @if (form.get('merchantId')?.hasError('required') && form.get('merchantId')?.touched) {
              <mat-error>{{ 'payment.create.merchantIdRequired' | translate }}</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>{{ 'payment.create.amount' | translate }}</mat-label>
            <input matInput type="number" formControlName="amount" placeholder="مبلغ به ریال" />
            <mat-icon matSuffix>payments</mat-icon>
            @if (form.get('amount')?.hasError('required') && form.get('amount')?.touched) {
              <mat-error>{{ 'payment.create.amountRequired' | translate }}</mat-error>
            }
            @if (form.get('amount')?.hasError('min') && form.get('amount')?.touched) {
              <mat-error>{{ 'payment.create.amountMin' | translate }}</mat-error>
            }
          </mat-form-field>

          <!-- Callback Mode Toggle -->
          <div class="sandbox-row">
            <mat-icon>dns</mat-icon>
            <div>
              <div class="sandbox-label">{{ 'payment.create.internalResultLabel' | translate }}</div>
              <div class="sandbox-hint">{{ 'payment.create.internalResultHint' | translate }}</div>
            </div>
            <mat-slide-toggle formControlName="useInternalResult" color="primary" style="margin-inline-start: auto;" (change)="onInternalResultToggle()"></mat-slide-toggle>
          </div>

          @if (!form.get('useInternalResult')?.value) {
            <mat-form-field appearance="outline">
              <mat-label>{{ 'payment.create.callbackUrl' | translate }}</mat-label>
              <input matInput formControlName="callbackUrl" placeholder="https://example.com/callback" />
              <mat-icon matSuffix>link</mat-icon>
              @if (form.get('callbackUrl')?.hasError('required') && form.get('callbackUrl')?.touched) {
                <mat-error>{{ 'payment.create.callbackUrlRequired' | translate }}</mat-error>
              }
              @if (form.get('callbackUrl')?.hasError('pattern') && form.get('callbackUrl')?.touched) {
                <mat-error>{{ 'payment.create.callbackUrlInvalid' | translate }}</mat-error>
              }
            </mat-form-field>
          }

          <mat-form-field appearance="outline">
            <mat-label>{{ 'payment.create.description' | translate }}</mat-label>
            <textarea matInput formControlName="description" rows="2" placeholder="توضیحات پرداخت (اختیاری)"></textarea>
            <mat-icon matSuffix>description</mat-icon>
          </mat-form-field>

          <!-- Single Terminal Dropdown -->
          <div class="section-title">{{ 'payment.create.terminalSection' | translate }}</div>

          <mat-form-field appearance="outline">
            <mat-label>{{ 'payment.create.terminal' | translate }}</mat-label>
            <mat-select formControlName="terminalId" placeholder="انتخاب پایانه (اختیاری)">
              <mat-option [value]="">{{ 'payment.create.noTerminal' | translate }}</mat-option>
              @for (t of terminalOptions(); track t.terminalId) {
                <mat-option [value]="t.terminalId">
                  <span class="term-option">
                    <span class="term-gw">{{ t.gatewayDisplayName }}</span>
                    <span class="term-id" dir="ltr">{{ t.terminalNumber }}</span>
                    @if (t.terminalName) {
                      <span class="term-name">{{ t.terminalName }}</span>
                    }
                    @if (t.environment === 'sandbox') { <span class="env-badge">sandbox</span> }
                  </span>
                </mat-option>
              }
            </mat-select>
            <mat-icon matSuffix>terminal</mat-icon>
          </mat-form-field>

          <!-- Sandbox Toggle -->
          <div class="sandbox-row">
            <mat-icon>science</mat-icon>
            <div>
              <div class="sandbox-label">{{ 'payment.create.sandboxLabel' | translate }}</div>
              <div class="sandbox-hint">{{ 'payment.create.sandboxHint' | translate }}</div>
            </div>
            <mat-slide-toggle formControlName="sandbox" color="primary" style="margin-inline-start: auto;"></mat-slide-toggle>
          </div>

          @if (amountPreview()) {
            <div class="amount-preview">
              {{ 'payment.create.amountPreview' | translate }}: {{ amountPreview() }} {{ 'common.rial' | translate }}
            </div>
          }

          <div class="form-actions">
            <button mat-stroked-button type="button" (click)="goBack()">
              {{ 'common.cancel' | translate }}
            </button>
            <button mat-flat-button color="primary" type="submit" [disabled]="loading() || form.invalid">
              @if (loading()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                <mat-icon>send</mat-icon>
              }
              {{ 'payment.create.submit' | translate }}
            </button>
          </div>
        </div>
      </form>
    </mat-card>
  `
})
export class PaymentCreate implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);

  readonly loading = signal(false);
  readonly merchants = signal<{ merchantId: string; businessName: string }[]>([]);
  readonly gateways = signal<GatewayWithTerminals[]>([]);

  /** Flat list of all terminals across all gateways for the single dropdown. */
  readonly terminalOptions = computed<TerminalOption[]>(() => {
    const options: TerminalOption[] = [];
    for (const g of this.gateways()) {
      for (const t of g.terminals) {
        options.push({
          terminalId: t._id,
          gatewayId: g.gatewayId,
          gatewayDisplayName: g.displayName,
          providerCode: g.providerCode,
          environment: g.environment,
          terminalName: t.terminalName,
          terminalNumber: t.terminalId,
        });
      }
    }
    return options;
  });

  /** Derive the selected terminal object for the gateway name in the dialog. */
  readonly selectedTerminal = computed<TerminalOption | null>(() => {
    const id = this.form.get('terminalId')?.value;
    if (!id) return null;
    return this.terminalOptions().find((t) => t.terminalId === id) ?? null;
  });

  readonly form = new FormGroup({
    merchantId: new FormControl('', { validators: [Validators.required] }),
    amount: new FormControl<number | null>(null, { validators: [Validators.required, Validators.min(1000)] }),
    callbackUrl: new FormControl('', {
      validators: []
    }),
    description: new FormControl(''),
    terminalId: new FormControl(''),
    sandbox: new FormControl(false),
    useInternalResult: new FormControl(true),
  });

  readonly amountPreview = signal('');

  constructor() {
    this.form.get('amount')?.valueChanges.subscribe((val) => {
      if (val && val > 0) {
        this.amountPreview.set(val.toLocaleString('fa-IR'));
      } else {
        this.amountPreview.set('');
      }
    });
  }

  ngOnInit(): void {
    this.loadMerchants();
    this.loadGateways();
  }

  loadMerchants(): void {
    this.paymentService.listMerchants().subscribe({
      next: (res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        this.merchants.set(list);
        if (list.length === 0) {
          this.snack.open(
            this.translate.instant('payment.create.noMerchants'),
            '', { duration: 5000, direction: 'rtl' }
          );
        }
      },
      error: (err) => {
        console.error('Failed to load merchants', err);
        this.snack.open(
          this.translate.instant('payment.create.loadMerchantsError'),
          '', { duration: 5000, direction: 'rtl' }
        );
      },
    });
  }

  loadGateways(): void {
    this.paymentService.listGateways().subscribe({
      next: (res) => this.gateways.set(res.data),
      error: (err) => console.error('Failed to load gateways', err),
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/transactions']);
  }

  /** Resets the form and clears any prior payment result so the user can start another payment. */
  resetForm(): void {
    this.form.reset({
      merchantId: '',
      amount: null,
      callbackUrl: '',
      description: '',
      terminalId: '',
      sandbox: false,
      useInternalResult: true,
    });
    this.amountPreview.set('');
  }

  onInternalResultToggle(): void {
    const ctrl = this.form.get('callbackUrl');
    if (this.form.get('useInternalResult')?.value) {
      ctrl?.clearValidators();
      ctrl?.setValue('');
    } else {
      ctrl?.setValidators([Validators.required, Validators.pattern(/^https?:\/\/.+/)]);
    }
    ctrl?.updateValueAndValidity();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const { merchantId, amount, callbackUrl, description, terminalId, sandbox, useInternalResult } = this.form.value;
    const sel = this.selectedTerminal();
    // Each intentional submit gets a FRESH idempotency key so that a new payment
    // request is always created. Reusing a single key across submits would make the
    // backend treat every later attempt as a duplicate ("درخواست پرداخت قبلاً ثبت شده است").
    const idempotencyKey = this.newIdempotencyKey();
    const origin = window.location.origin;
    const effectiveCallbackUrl = useInternalResult ? `${origin}/api/v1/payment/callback` : callbackUrl!;
    const resultRedirectUrl = useInternalResult ? `${origin}/payment/result` : undefined;

    this.paymentService.requestPayment({
      merchantId: merchantId!,
      amount: amount!,
      callbackUrl: effectiveCallbackUrl,
      description: description || undefined,
      terminalId: terminalId || undefined,
      sandbox: sandbox ?? false,
      idempotencyKey,
      resultRedirectUrl,
    }).subscribe({
      next: (res) => {
        this.loading.set(false);
        const data = res.data;

        const dialogRef = this.dialog.open(PaymentDialog, {
          data: {
            authority: data.authority,
            amount: amount!,
            gateway: sel?.gatewayDisplayName ?? 'خودکار',
            paymentUrl: data.paymentUrl,
          } as PaymentDialogData,
          width: '480px',
          direction: 'rtl',
        });

        dialogRef.afterClosed().subscribe((result) => {
          // Only an explicit user action may navigate. Generic close (undefined / X / ESC / backdrop)
          // must keep the user on /payments/new with the form unchanged.
          if (result === 'create-another') {
            this.resetForm();
          } else if (result === 'go-to-transactions') {
            this.router.navigate(['/admin/transactions']);
          }
          // 'close' or undefined: do nothing — remain on the same page.
        });

        this.snack.open(this.translate.instant('payment.create.success'), '', {
          duration: 3000,
          direction: 'rtl',
        });
      },
      error: (err) => {
        this.loading.set(false);
        console.error('Payment request failed:', err);
        if (err.error) console.error('Server error body:', err.error);
        if (err.error?.errors) console.error('Server validation/errors:', err.error.errors);
        const msg = err?.error?.message || this.translate.instant('payment.create.error');
        this.snack.open(msg, '', { duration: 8000, direction: 'rtl' });
      }
    });
  }

  private newIdempotencyKey(): string {
    return typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}
