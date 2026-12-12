import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-merchant-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <main class="auth-page">
      <mat-card class="auth-card">
        <div class="brand-mark">NP</div>
        <h1>ورود به پنل پذیرنده</h1>
        <p>برای ورود به داشبورد پذیرنده، نام کاربری و رمز عبور خود را وارد کنید.</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline">
            <mat-label>نام کاربری</mat-label>
            <input matInput formControlName="identifier" autocomplete="username" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>رمز عبور</mat-label>
            <input matInput [type]="showPassword() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" />
            <button mat-icon-button matSuffix type="button" (click)="showPassword.update(v => !v)" tabindex="-1">
              <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>

          @if (error()) {
            <p class="error">{{ error() }}</p>
          }

          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading()">
            ورود به پنل پذیرنده
          </button>
        </form>

        <a routerLink="/auth/login">ورود مدیران و کاربران اصلی</a>
      </mat-card>
    </main>
  `,
  styles: [
    `:host { display: block; min-height: 100dvh; background: linear-gradient(135deg, #eefbf6, #f8fafc); direction: rtl; }`,
    `.auth-page { min-height: 100dvh; display: grid; place-items: center; padding: 24px; }`,
    `.auth-card { width: min(100%, 440px); padding: 32px; border-radius: 28px; text-align: right; box-shadow: 0 28px 70px rgba(15, 23, 42, 0.14); }`,
    `.brand-mark { display: grid; place-items: center; width: 58px; height: 58px; border-radius: 20px; background: linear-gradient(135deg, #0ea5e9, #10b981); color: white; font-weight: 900; margin-bottom: 18px; }`,
    `h1 { margin: 0 0 8px; color: #132238; }`,
    `p { margin: 0 0 22px; color: #64748b; }`,
    `form { display: grid; gap: 12px; }`,
    `.error { color: #dc2626; margin: 0; }`,
    `button { min-height: 46px; border-radius: 14px; }`,
    `a { display: inline-block; margin-top: 18px; color: #007a51; text-decoration: none; font-weight: 700; }`
  ]
})
export class MerchantLogin {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly showPassword = signal(false);
  readonly form = this.fb.nonNullable.group({
    identifier: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const role = this.auth.currentUser()?.role;
        const target = role === 'merchant' ? '/merchant/dashboard' : '/admin/dashboard';
        void this.router.navigateByUrl(target);
      },
      error: (err: HttpErrorResponse) => {
        const backend = (err?.error as any) || {};
        const message: string = backend.message
          || (err.status === 422 ? 'لطفاً فیلدها را به‌درستی تکمیل کنید.'
             : err.status === 401 ? 'نام کاربری یا رمز عبور اشتباه است.'
             : err.status === 423 ? 'حساب شما موقتاً قفل شده است.'
             : err.status === 403 ? 'حساب کاربری شما غیرفعال است.'
             : 'ورود به پنل پذیرنده ناموفق بود.');
        this.error.set(message);
        this.loading.set(false);
      },
    });
  }
}
