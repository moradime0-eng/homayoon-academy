import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  template: `
    <main class="auth-page">
      <mat-card class="auth-card">
        <h1>فراموشی رمز عبور</h1>
        <p class="subtitle">شناسه حساب خود را وارد کنید تا راهنمای بازیابی ارسال شود.</p>

        @if (success()) {
          <div class="success-box">
            <span class="success-icon">✓</span>
            <p>{{ success() }}</p>
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>نام کاربری، ایمیل یا موبایل</mat-label>
              <input matInput formControlName="identifier" dir="rtl" />
              @if (form.controls.identifier.hasError('required') && form.controls.identifier.touched) {
                <mat-error>این فیلد الزامی است</mat-error>
              }
            </mat-form-field>

            @if (error()) {
              <div class="error-box">{{ error() }}</div>
            }

            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading()">
              @if (loading()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                ارسال راهنمای بازیابی
              }
            </button>
          </form>
        }

        <a routerLink="/auth/login" class="back-link">بازگشت به ورود</a>
      </mat-card>
    </main>
  `,
  styles: [`
    :host { display: block; direction: rtl; }
    .auth-page { min-height: 100dvh; display: grid; place-items: center; background: #f3f6f8; padding: 24px; }
    .auth-card { width: min(100%, 430px); padding: 32px; border-radius: 24px; text-align: right; }
    h1 { margin: 0 0 4px; font-size: 1.5rem; }
    .subtitle { color: #666; margin: 0 0 20px; font-size: 0.9rem; }
    form { display: grid; gap: 12px; }
    .full-width { width: 100%; }
    button { height: 48px; font-size: 1rem; border-radius: 12px; }
    button mat-spinner { display: inline-block; }
    .success-box { background: #e8f5e9; border: 1px solid #a5d6a7; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 16px; }
    .success-icon { font-size: 2rem; color: #2e7d32; }
    .success-box p { color: #2e7d32; margin: 8px 0 0; font-weight: 600; }
    .error-box { background: #fbe9e7; border: 1px solid #ffab91; border-radius: 8px; padding: 10px 14px; color: #c62828; font-size: 0.875rem; }
    .back-link { display: block; text-align: center; margin-top: 16px; color: #1976d2; text-decoration: none; font-weight: 600; }
    .back-link:hover { text-decoration: underline; }
  `]
})
export class ForgotPassword {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly form = this.fb.nonNullable.group({ identifier: ['', Validators.required] });

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.error.set('');

    this.auth.forgotPassword(this.form.controls.identifier.value).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set('در صورت وجود حساب، پیام بازیابی ارسال شد.');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'خطایی رخ داد. لطفاً دوباره تلاش کنید.');
      },
    });
  }
}
