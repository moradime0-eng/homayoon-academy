import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-merchant-payment-create',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, TranslatePipe,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatSlideToggleModule, MatProgressSpinnerModule, MatSnackBarModule,
  ],
  template: `
    <section class="payment-page">
      <!-- Hero Header -->
      <div class="hero">
        <div class="hero-bg"></div>
        <div class="hero-content">
          <div class="hero-icon">
            <mat-icon>add_card</mat-icon>
          </div>
          <h1>{{ 'merchant.payment.title' | translate }}</h1>
          <p>{{ 'merchant.payment.subtitle' | translate }}</p>
        </div>
      </div>

      <!-- Steps Indicator -->
      @if (!paymentUrl()) {
        <div class="steps">
          <div class="step" [class.active]="step() === 1">
            <div class="step-circle">1</div>
            <span>{{ 'merchant.payment.stepAmount' | translate }}</span>
          </div>
          <div class="step-line" [class.done]="step() > 1"></div>
          <div class="step" [class.active]="step() === 2">
            <div class="step-circle">2</div>
            <span>{{ 'merchant.payment.stepConfig' | translate }}</span>
          </div>
          <div class="step-line" [class.done]="step() > 2"></div>
          <div class="step" [class.active]="step() === 3">
            <div class="step-circle">3</div>
            <span>{{ 'merchant.payment.stepConfirm' | translate }}</span>
          </div>
        </div>
      }

      <!-- Main Content -->
      <div class="content-area">
        @if (loading()) {
          <mat-card class="loading-card">
            <mat-spinner diameter="48"></mat-spinner>
            <h3>{{ 'merchant.payment.creating' | translate }}</h3>
            <p>{{ 'merchant.payment.creatingHint' | translate }}</p>
          </mat-card>
        } @else if (paymentUrl()) {
          <!-- SUCCESS STATE -->
          <mat-card class="success-card">
            <div class="success-glow"></div>
            <div class="success-icon-wrap">
              <mat-icon>check_circle</mat-icon>
            </div>
            <h2>{{ 'merchant.payment.success' | translate }}</h2>
            <p class="success-sub">{{ 'merchant.payment.successHint' | translate }}</p>

            <div class="success-details">
              <div class="detail-item">
                <span class="detail-label">{{ 'merchant.payment.authority' | translate }}</span>
                <code class="detail-value">{{ authority() }}</code>
              </div>
              <div class="detail-item">
                <span class="detail-label">{{ 'merchant.payment.amount' | translate }}</span>
                <span class="detail-value amount-value">{{ amountDisplay() }}</span>
              </div>
            </div>

            <div class="success-actions">
              <a mat-flat-button class="btn-pay" [href]="paymentUrl()" target="_blank">
                <mat-icon>open_in_new</mat-icon>
                {{ 'merchant.payment.goToPayment' | translate }}
              </a>
              <div class="secondary-actions">
                <button mat-stroked-button type="button" (click)="copyUrl()">
                  <mat-icon>content_copy</mat-icon>
                  {{ 'merchant.payment.copyUrl' | translate }}
                </button>
                <button mat-stroked-button type="button" (click)="resetForm()">
                  <mat-icon>replay</mat-icon>
                  {{ 'merchant.payment.newPayment' | translate }}
                </button>
              </div>
            </div>
          </mat-card>
        } @else {
          <!-- FORM STATE -->
          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="form-layout">
              <!-- Step 1: Amount -->
              <mat-card class="form-card amount-card">
                <div class="card-ribbon"></div>
                <div class="card-top">
                  <div class="card-icon amount-icon"><mat-icon>payments</mat-icon></div>
                  <div>
                    <h3>{{ 'merchant.payment.amountTitle' | translate }}</h3>
                    <p class="card-desc">{{ 'merchant.payment.amountDesc' | translate }}</p>
                  </div>
                </div>
                <div class="amount-input-wrap">
                  <input class="amount-input" type="number" formControlName="amount" placeholder="0" (focus)="step.set(1)" />
                  <span class="amount-unit">ریال</span>
                </div>
                @if (amountPreview()) {
                  <div class="amount-preview-text">{{ amountPreview() }} {{ 'common.rial' | translate }}</div>
                }
                @if (form.get('amount')?.hasError('required') && form.get('amount')?.touched) {
                  <div class="field-error">{{ 'merchant.payment.amountRequired' | translate }}</div>
                }
                @if (form.get('amount')?.hasError('min') && form.get('amount')?.touched) {
                  <div class="field-error">{{ 'merchant.payment.amountMin' | translate }}</div>
                }
              </mat-card>

              <!-- Step 2: Config -->
              <mat-card class="form-card config-card">
                <div class="card-top">
                  <div class="card-icon config-icon"><mat-icon>settings</mat-icon></div>
                  <div>
                    <h3>{{ 'merchant.payment.configTitle' | translate }}</h3>
                    <p class="card-desc">{{ 'merchant.payment.configDesc' | translate }}</p>
                  </div>
                </div>

                <div class="toggle-option" [class.toggle-active]="form.get('useInternalResult')?.value" (click)="setToggle(true)" (focus)="step.set(2)">
                  <div class="toggle-radio">
                    <div class="radio-dot" [class.checked]="form.get('useInternalResult')?.value"></div>
                  </div>
                  <div class="toggle-content">
                    <div class="toggle-title">
                      <mat-icon>verified</mat-icon>
                      {{ 'merchant.payment.internalResultLabel' | translate }}
                    </div>
                    <p>{{ 'merchant.payment.internalResultHint' | translate }}</p>
                  </div>
                </div>

                <div class="toggle-option" [class.toggle-active]="!form.get('useInternalResult')?.value" (click)="setToggle(false)">
                  <div class="toggle-radio">
                    <div class="radio-dot" [class.checked]="!form.get('useInternalResult')?.value"></div>
                  </div>
                  <div class="toggle-content">
                    <div class="toggle-title">
                      <mat-icon>link</mat-icon>
                      {{ 'merchant.payment.customCallbackLabel' | translate }}
                    </div>
                    <p>{{ 'merchant.payment.customCallbackHint' | translate }}</p>
                  </div>
                </div>

                @if (!form.get('useInternalResult')?.value) {
                  <div class="callback-input-wrap">
                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>{{ 'merchant.payment.callbackUrl' | translate }}</mat-label>
                      <input matInput formControlName="callbackUrl" placeholder="https://example.com/callback" />
                      <mat-icon matSuffix>link</mat-icon>
                    </mat-form-field>
                    @if (form.get('callbackUrl')?.hasError('required') && form.get('callbackUrl')?.touched) {
                      <div class="field-error">{{ 'merchant.payment.callbackUrlRequired' | translate }}</div>
                    }
                    @if (form.get('callbackUrl')?.hasError('pattern') && form.get('callbackUrl')?.touched) {
                      <div class="field-error">{{ 'merchant.payment.callbackUrlInvalid' | translate }}</div>
                    }
                  </div>
                }
              </mat-card>

              <!-- Step 3: Description -->
              <mat-card class="form-card desc-card">
                <div class="card-top">
                  <div class="card-icon desc-icon"><mat-icon>edit_note</mat-icon></div>
                  <div>
                    <h3>{{ 'merchant.payment.description' | translate }}</h3>
                    <p class="card-desc">{{ 'merchant.payment.descriptionDesc' | translate }}</p>
                  </div>
                </div>
                <mat-form-field appearance="outline" class="full-width">
                  <textarea matInput formControlName="description" rows="3" placeholder="{{ 'merchant.payment.descriptionHint' | translate }}" (focus)="step.set(3)"></textarea>
                </mat-form-field>

                <div class="info-strip">
                  <mat-icon>auto_awesome</mat-icon>
                  <span>{{ 'merchant.payment.autoGatewayHint' | translate }}</span>
                </div>
              </mat-card>

              <!-- Submit -->
              <button mat-flat-button class="submit-btn" type="submit" [disabled]="form.invalid">
                <mat-icon>bolt</mat-icon>
                {{ 'merchant.payment.submit' | translate }}
              </button>
            </div>
          </form>
        }
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }

    /* ─── HERO ─── */
    .payment-page { max-width: 720px; margin: 0 auto; }
    .hero { position: relative; border-radius: 20px; overflow: hidden; margin-bottom: 28px; }
    .hero-bg { position: absolute; inset: 0; background: linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%); }
    .hero-bg::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 80% 20%, rgba(0,201,167,0.15) 0%, transparent 50%); }
    .hero-content { position: relative; padding: 36px 32px; text-align: center; }
    .hero-icon { width: 64px; height: 64px; border-radius: 18px; background: linear-gradient(135deg, #00c9a7, #0ea5e9); display: grid; place-items: center; margin: 0 auto 16px; box-shadow: 0 8px 24px rgba(0,201,167,0.3); }
    .hero-icon mat-icon { color: white; font-size: 30px; width: 30px; height: 30px; }
    .hero h1 { margin: 0; color: white; font-size: 1.6rem; font-weight: 800; }
    .hero p { margin: 6px 0 0; color: rgba(255,255,255,0.55); font-size: 0.88rem; }

    /* ─── STEPS ─── */
    .steps { display: flex; align-items: center; justify-content: center; gap: 0; margin-bottom: 28px; padding: 0 20px; }
    .step { display: flex; align-items: center; gap: 8px; opacity: 0.4; transition: all 0.3s; }
    .step.active { opacity: 1; }
    .step-circle { width: 30px; height: 30px; border-radius: 50%; background: #e2e8f0; display: grid; place-items: center; font-size: 0.78rem; font-weight: 700; color: #64748b; transition: all 0.3s; }
    .step.active .step-circle { background: #00a86b; color: white; box-shadow: 0 4px 12px rgba(0,168,107,0.3); }
    .step span { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .step-line { width: 40px; height: 2px; background: #e2e8f0; margin: 0 12px; border-radius: 1px; transition: all 0.3s; }
    .step-line.done { background: #00a86b; }

    /* ─── CARDS ─── */
    .form-layout { display: flex; flex-direction: column; gap: 20px; }
    .form-card { padding: 28px; border-radius: 18px; border: 1px solid #e2e8f0; position: relative; overflow: hidden; transition: box-shadow 0.2s; }
    .form-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,0.04); }
    .card-ribbon { position: absolute; top: 0; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, #00c9a7, #0ea5e9); }
    .card-top { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
    .card-icon { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; flex-shrink: 0; }
    .card-icon mat-icon { color: white; font-size: 20px; width: 20px; height: 20px; }
    .amount-icon { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
    .config-icon { background: linear-gradient(135deg, #f59e0b, #f97316); }
    .desc-icon { background: linear-gradient(135deg, #06b6d4, #0284c7); }
    .card-top h3 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #0f172a; }
    .card-desc { margin: 2px 0 0; font-size: 0.78rem; color: #94a3b8; }
    .full-width { width: 100%; }

    /* ─── AMOUNT ─── */
    .amount-input-wrap { display: flex; align-items: baseline; gap: 10px; }
    .amount-input { border: none; outline: none; font-size: 2.4rem; font-weight: 800; color: #0f172a; background: transparent; width: 100%; direction: ltr; text-align: center; font-family: inherit; }
    .amount-input::placeholder { color: #cbd5e1; }
    .amount-unit { font-size: 1rem; font-weight: 600; color: #94a3b8; flex-shrink: 0; }
    .amount-preview-text { text-align: center; font-size: 0.9rem; font-weight: 600; color: #6366f1; margin-top: 8px; }

    /* ─── TOGGLE OPTIONS ─── */
    .toggle-option {
      display: flex; align-items: flex-start; gap: 14px;
      padding: 16px 18px; border-radius: 14px;
      border: 2px solid #e2e8f0; margin-bottom: 10px;
      cursor: pointer; transition: all 0.2s; background: white;
    }
    .toggle-option:hover { border-color: #cbd5e1; }
    .toggle-option.toggle-active { border-color: #00a86b; background: #f0fdf4; }
    .toggle-radio { flex-shrink: 0; margin-top: 2px; }
    .radio-dot { width: 20px; height: 20px; border-radius: 50%; border: 2px solid #cbd5e1; transition: all 0.2s; position: relative; }
    .radio-dot.checked { border-color: #00a86b; }
    .radio-dot.checked::after { content: ''; position: absolute; inset: 3px; border-radius: 50%; background: #00a86b; }
    .toggle-content { flex: 1; }
    .toggle-title { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
    .toggle-title mat-icon { font-size: 18px; width: 18px; height: 18px; color: #00a86b; }
    .toggle-content p { margin: 0; font-size: 0.78rem; color: #64748b; line-height: 1.5; }
    .callback-input-wrap { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f1f5f9; }

    /* ─── INFO STRIP ─── */
    .info-strip {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 14px; border-radius: 10px;
      background: #f0fdf4; border: 1px solid #bbf7d0;
      font-size: 0.78rem; color: #166534;
    }
    .info-strip mat-icon { font-size: 16px; width: 16px; height: 16px; color: #22c55e; }

    /* ─── SUBMIT ─── */
    .submit-btn {
      min-height: 54px; border-radius: 16px; font-size: 1rem; font-weight: 700;
      background: linear-gradient(135deg, #00a86b, #0d9488) !important; color: white;
      box-shadow: 0 8px 24px rgba(0,168,107,0.25);
      transition: all 0.2s;
    }
    .submit-btn:hover { box-shadow: 0 12px 32px rgba(0,168,107,0.35); transform: translateY(-1px); }
    .submit-btn mat-icon { margin-inline-end: 6px; }
    .field-error { color: #ef4444; font-size: 0.78rem; margin-top: -8px; }

    /* ─── LOADING ─── */
    .loading-card { padding: 60px 28px; border-radius: 20px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .loading-card h3 { margin: 0; color: #0f172a; }
    .loading-card p { margin: 0; color: #94a3b8; font-size: 0.85rem; }

    /* ─── SUCCESS ─── */
    .success-card { padding: 40px 32px; border-radius: 20px; text-align: center; position: relative; overflow: hidden; }
    .success-glow { position: absolute; top: -60px; left: 50%; transform: translateX(-50%); width: 200px; height: 200px; border-radius: 50%; background: radial-gradient(circle, rgba(34,197,94,0.1) 0%, transparent 70%); pointer-events: none; }
    .success-icon-wrap { width: 72px; height: 72px; border-radius: 50%; background: linear-gradient(135deg, #22c55e, #16a34a); display: grid; place-items: center; margin: 0 auto 20px; box-shadow: 0 8px 24px rgba(34,197,94,0.25); }
    .success-icon-wrap mat-icon { color: white; font-size: 36px; width: 36px; height: 36px; }
    .success-card h2 { margin: 0; font-size: 1.4rem; font-weight: 800; color: #0f172a; }
    .success-sub { margin: 6px 0 24px; color: #64748b; font-size: 0.85rem; }
    .success-details { display: flex; justify-content: center; gap: 24px; margin-bottom: 28px; flex-wrap: wrap; }
    .detail-item { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .detail-label { font-size: 0.72rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; }
    .detail-value { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 14px; font-family: monospace; font-size: 0.85rem; color: #0f172a; }
    .amount-value { font-weight: 700; color: #00a86b; font-family: inherit; }
    .success-actions { display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .btn-pay { min-height: 50px; border-radius: 14px; font-weight: 700; font-size: 1rem; padding: 0 32px; background: linear-gradient(135deg, #00a86b, #0d9488) !important; color: white; box-shadow: 0 6px 20px rgba(0,168,107,0.25); }
    .btn-pay mat-icon { margin-inline-end: 6px; }
    .secondary-actions { display: flex; gap: 10px; }
    .secondary-actions button { border-radius: 10px; }

    @media (max-width: 560px) {
      .hero-content { padding: 28px 20px; }
      .form-card { padding: 20px; }
      .amount-input { font-size: 1.8rem; }
      .steps { display: none; }
      .success-details { flex-direction: column; align-items: center; }
    }
  `]
})
export class MerchantPaymentCreate {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(false);
  readonly paymentUrl = signal<string | null>(null);
  readonly authority = signal<string | null>(null);
  readonly step = signal(1);
  readonly amountPreview = signal('');

  readonly form = this.fb.nonNullable.group({
    amount: [null as number | null, [Validators.required, Validators.min(1000)]],
    callbackUrl: [''],
    description: [''],
    useInternalResult: [true],
  });

  amountDisplay = signal('');

  constructor() {
    this.form.get('amount')?.valueChanges.subscribe((val) => {
      if (val && val > 0) {
        this.amountPreview.set(val.toLocaleString('fa-IR'));
        this.amountDisplay.set(val.toLocaleString('fa-IR'));
      } else {
        this.amountPreview.set('');
        this.amountDisplay.set('');
      }
    });
  }

  setToggle(internal: boolean): void {
    this.form.get('useInternalResult')?.setValue(internal);
    this.onInternalResultToggle();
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
    if (this.form.invalid) return;
    this.loading.set(true);
    const { amount, callbackUrl, description, useInternalResult } = this.form.getRawValue();
    const origin = window.location.origin;

    const effectiveCallbackUrl = useInternalResult ? `${origin}/api/v1/payment/callback` : callbackUrl;
    const resultRedirectUrl = useInternalResult ? `${origin}/payment/result` : undefined;

    this.http.post<{ data: { authority: string; paymentUrl: string } }>('/api/v1/merchant/payment', {
      amount,
      callbackUrl: effectiveCallbackUrl,
      resultRedirectUrl,
      description: description || undefined,
    }).subscribe({
      next: (res) => {
        this.authority.set(res.data.authority);
        this.paymentUrl.set(res.data.paymentUrl);
        this.loading.set(false);
      },
      error: (err) => {
        const msg = (err?.error as any)?.message || 'خطا در ایجاد درخواست پرداخت.';
        this.snack.open(msg, undefined, { duration: 5000 });
        this.loading.set(false);
      },
    });
  }

  copyUrl(): void {
    const url = this.paymentUrl();
    if (url) navigator.clipboard.writeText(url);
    this.snack.open('لینک پرداخت کپی شد.', undefined, { duration: 2500 });
  }

  resetForm(): void {
    this.form.reset({ amount: null, callbackUrl: '', description: '', useInternalResult: true });
    this.paymentUrl.set(null);
    this.authority.set(null);
    this.amountPreview.set('');
    this.amountDisplay.set('');
    this.step.set(1);
  }
}