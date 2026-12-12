import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-initial-setup',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <main class="setup-page">
      <mat-card class="setup-card">
        <div class="brand-mark">N</div>
        <h1>راه‌اندازی اولیه نیک‌پال</h1>
        <p>هیچ مدیر ارشدی در سامانه وجود ندارد. برای فعال‌سازی امن سیستم، اولین حساب مدیر ارشد را ایجاد کنید.</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline"><mat-label>نام کامل</mat-label><input matInput formControlName="fullName" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>ایمیل</mat-label><input matInput formControlName="email" type="email" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>موبایل</mat-label><input matInput formControlName="mobile" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>نام کاربری</mat-label><input matInput formControlName="username" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>رمز عبور قوی</mat-label><input matInput formControlName="password" type="password" /></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>تکرار رمز عبور</mat-label><input matInput formControlName="passwordConfirmation" type="password" /></mat-form-field>

          <ul class="policy">
            <li>حداقل ۱۰ کاراکتر</li>
            <li>شامل حروف بزرگ، حروف کوچک، عدد و نویسه خاص</li>
          </ul>

          @if (error()) { <p class="error">{{ error() }}</p> }
          @if (success()) { <p class="success">{{ success() }}</p> }

          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading()">ایجاد مدیر ارشد</button>
        </form>
      </mat-card>
    </main>
  `,
  styles: [
    `:host { display: block; min-height: 100dvh; direction: rtl; }`,
    `.setup-page { min-height: 100dvh; display: grid; place-items: center; padding: 24px; background: linear-gradient(135deg, #eefbf6, #f8fafc); }`,
    `.setup-card { width: min(100%, 620px); padding: 34px; border-radius: 30px; text-align: right; box-shadow: 0 28px 70px rgba(15, 23, 42, 0.14); }`,
    `.brand-mark { display: grid; place-items: center; width: 58px; height: 58px; border-radius: 20px; background: #00a86b; color: white; font-weight: 900; margin-bottom: 18px; }`,
    `h1 { margin: 0 0 8px; color: #132238; }`,
    `p { color: #64748b; line-height: 1.9; }`,
    `form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 22px; }`,
    `.policy, .error, .success, button { grid-column: 1 / -1; }`,
    `.policy { margin: 0; color: #64748b; font-size: 0.9rem; }`,
    `.error { margin: 0; color: #dc2626; }`,
    `.success { margin: 0; color: #007a51; font-weight: 700; }`,
    `button { min-height: 48px; border-radius: 14px; }`,
    `@media (max-width: 720px) { form { grid-template-columns: 1fr; } }`
  ]
})
export class InitialSetup {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', [Validators.required, Validators.minLength(8)]],
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(10)]],
    passwordConfirmation: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    if (value.password !== value.passwordConfirmation) {
      this.error.set('تکرار رمز عبور با رمز عبور مطابقت ندارد.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.auth.createInitialSuperAdmin(value).subscribe({
      next: () => {
        this.success.set('مدیر ارشد ایجاد شد. در حال انتقال به صفحه ورود...');
        setTimeout(() => void this.router.navigateByUrl('/auth/login'), 600);
      },
      error: () => {
        this.error.set('راه‌اندازی اولیه انجام نشد. اطلاعات را بررسی کنید یا صفحه را تازه‌سازی کنید.');
        this.loading.set(false);
      },
    });
  }
}
