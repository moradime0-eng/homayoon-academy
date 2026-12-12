import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatStepperModule } from '@angular/material/stepper';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatProgressSpinnerModule, MatStepperModule
  ],
  template: `
    <div class="register-page">
      <!-- Left: Info Panel -->
      <aside class="info-panel">
        <div class="info-content">
          <a routerLink="/" class="back-link">
            <mat-icon>arrow_forward</mat-icon> بازگشت به صفحه اصلی
          </a>
          <div class="info-brand">
            <div class="brand-icon">NP</div>
            <h2>نیک‌پال</h2>
          </div>
          <h1>ثبت‌نام پذیرنده</h1>
          <p>با ثبت‌نام در نیک‌پال، به تمام امکانات مدیریت پرداخت دسترسی پیدا می‌کنید.</p>

          <div class="benefits">
            <div class="benefit"><mat-icon>check_circle</mat-icon><span>شروع رایگان — بدون هزینه اولیه</span></div>
            <div class="benefit"><mat-icon>check_circle</mat-icon><span>اتصال به ۱۲+ درگاه بانکی</span></div>
            <div class="benefit"><mat-icon>check_circle</mat-icon><span>داشبورد لحظه‌ای تراکنش‌ها</span></div>
            <div class="benefit"><mat-icon>check_circle</mat-icon><span>تسویه خودکار با پذیرندگان</span></div>
            <div class="benefit"><mat-icon>check_circle</mat-icon><span>API و وب‌هوک برای توسعه‌دهندگان</span></div>
          </div>
        </div>
      </aside>

      <!-- Right: Form -->
      <main class="form-panel">
        <div class="form-inner">
          <h2>ایجاد حساب کاربری</h2>
          <p class="form-subtitle">اطلاعات زیر را تکمیل کنید تا حساب شما ایجاد شود.</p>

          @if (success()) {
            <div class="success-box">
              <mat-icon>check_circle</mat-icon>
              <h3>ثبت‌نام موفق!</h3>
              <p>حساب شما ایجاد شد و در انتظار تأیید مدیر سیستم است. پس از تأیید می‌توانید وارد پنل شوید.</p>
              <a routerLink="/merchant/login" class="btn-primary">ورود به پنل پذیرنده</a>
            </div>
          } @else {
            <form [formGroup]="form" (ngSubmit)="submit()">
              <!-- Business Info -->
              <div class="form-section">
                <h3><mat-icon>business</mat-icon> اطلاعات کسب‌وکار</h3>
                <div class="form-grid">
                  <mat-form-field appearance="outline" class="span-2">
                    <mat-label>نام کسب‌وکار</mat-label>
                    <input matInput formControlName="businessName" placeholder="مثال: فروشگاه آنلاین آکام" />
                    <mat-icon matPrefix>store</mat-icon>
                    <mat-error>نام کسب‌وکار الزامی است</mat-error>
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="span-2">
                    <mat-label>نام کامل مالک</mat-label>
                    <input matInput formControlName="ownerFullName" />
                    <mat-icon matPrefix>person</mat-icon>
                    <mat-error>نام مالک الزامی است</mat-error>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>کد ملی (اختیاری)</mat-label>
                    <input matInput formControlName="nationalId" dir="ltr" />
                    <mat-icon matPrefix>fingerprint</mat-icon>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>شماره موبایل</mat-label>
                    <input matInput formControlName="mobile" dir="ltr" placeholder="09123456789" />
                    <mat-icon matPrefix>phone_iphone</mat-icon>
                    <mat-error>شماره موبایل معتبر نیست</mat-error>
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="span-2">
                    <mat-label>ایمیل (اختیاری)</mat-label>
                    <input matInput formControlName="email" dir="ltr" placeholder="email@example.com" />
                    <mat-icon matPrefix>email</mat-icon>
                    @if (form.get('email')?.hasError('email')) {
                      <mat-error>ایمیل معتبر نیست</mat-error>
                    }
                  </mat-form-field>
                </div>
              </div>

              <!-- Account Info -->
              <div class="form-section">
                <h3><mat-icon>lock</mat-icon> اطلاعات حساب کاربری</h3>
                <div class="form-grid">
                  <mat-form-field appearance="outline" class="span-2">
                    <mat-label>نام کاربری</mat-label>
                    <input matInput formControlName="username" dir="ltr" />
                    <mat-icon matPrefix>alternate_email</mat-icon>
                    <mat-hint>فقط حروف انگلیسی، اعداد و ._- مجاز است</mat-hint>
                    @if (form.get('username')?.hasError('required')) {
                      <mat-error>نام کاربری الزامی است</mat-error>
                    }
                    @if (form.get('username')?.hasError('minlength')) {
                      <mat-error>حداقل ۳ کاراکتر</mat-error>
                    }
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>رمز عبور</mat-label>
                    <input matInput [type]="showPw() ? 'text' : 'password'" formControlName="password" dir="ltr" />
                    <button mat-icon-button matSuffix type="button" (click)="showPw.update(v => !v)" tabindex="-1">
                      <mat-icon>{{ showPw() ? 'visibility_off' : 'visibility' }}</mat-icon>
                    </button>
                    <mat-hint>حداقل ۸ کاراکتر</mat-hint>
                    @if (form.get('password')?.hasError('required') && form.get('password')?.touched) {
                      <mat-error>رمز عبور الزامی است</mat-error>
                    }
                    @if (form.get('password')?.hasError('minlength') && form.get('password')?.touched) {
                      <mat-error>حداقل ۸ کاراکتر</mat-error>
                    }
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>تکرار رمز عبور</mat-label>
                    <input matInput [type]="showPw() ? 'text' : 'password'" formControlName="confirmPassword" dir="ltr" />
                    @if (form.hasError('passwordMismatch') && form.get('confirmPassword')?.touched) {
                      <mat-error>رمز عبور و تکرار آن مطابقت ندارند</mat-error>
                    }
                  </mat-form-field>
                </div>
              </div>

              @if (error()) {
                <div class="error-box">{{ error() }}</div>
              }

              <button type="submit" mat-flat-button color="primary" class="submit-btn" [disabled]="form.invalid || loading()">
                @if (loading()) {
                  <mat-spinner diameter="20"></mat-spinner>
                } @else {
                  <mat-icon>how_to_reg</mat-icon>
                }
                {{ loading() ? 'در حال ثبت‌نام...' : 'ثبت‌نام' }}
              </button>

              <p class="login-link">قبلاً ثبت‌نام کرده‌اید؟ <a routerLink="/merchant/login">ورود به پنل</a></p>
            </form>
          }
        </div>
      </main>
    </div>
  `,
  styles: [`
    :host { display: block; direction: rtl; font-family: 'Vazirmatn', sans-serif; }
    .register-page { display: flex; min-height: 100dvh; }

    /* ── Info Panel ── */
    .info-panel { width: 400px; background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%); color: #fff; padding: 32px; display: flex; flex-direction: column; justify-content: center; flex-shrink: 0; }
    .info-content { display: flex; flex-direction: column; gap: 24px; }
    .back-link { display: flex; align-items: center; gap: 6px; color: #94a3b8; text-decoration: none; font-size: 0.82rem; transition: color 0.2s; }
    .back-link:hover { color: #fff; }
    .info-brand { display: flex; align-items: center; gap: 10px; }
    .brand-icon { width: 40px; height: 40px; border-radius: 12px; background: linear-gradient(135deg, #00a86b, #059669); display: grid; place-items: center; font-weight: 800; font-size: 0.9rem; }
    .info-brand h2 { margin: 0; font-size: 1.2rem; font-weight: 800; }
    .info-panel h1 { margin: 0; font-size: 1.6rem; font-weight: 800; }
    .info-panel p { color: #94a3b8; font-size: 0.9rem; line-height: 1.6; margin: 0; }
    .benefits { display: flex; flex-direction: column; gap: 12px; }
    .benefit { display: flex; align-items: center; gap: 10px; }
    .benefit mat-icon { color: #34d399; font-size: 20px; width: 20px; height: 20px; }
    .benefit span { font-size: 0.85rem; color: #cbd5e1; }

    /* ── Form Panel ── */
    .form-panel { flex: 1; padding: 40px; overflow-y: auto; display: flex; justify-content: center; background: #f8fafc; }
    .form-inner { max-width: 600px; width: 100%; }
    .form-inner h2 { font-size: 1.5rem; font-weight: 800; color: #0f172a; margin: 0 0 4px; }
    .form-subtitle { color: #64748b; font-size: 0.88rem; margin: 0 0 28px; }

    .form-section { margin-bottom: 28px; }
    .form-section h3 { display: flex; align-items: center; gap: 8px; font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 16px; padding-bottom: 8px; border-bottom: 1px solid #e8ecf1; }
    .form-section h3 mat-icon { color: #00a86b; font-size: 20px; width: 20px; height: 20px; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .span-2 { grid-column: 1 / -1; }
    .form-grid mat-form-field { width: 100%; }
    .form-grid mat-icon[matPrefix] { color: #94a3b8; margin-left: 8px; }

    .error-box { background: #fff5f5; border: 1px solid #fecaca; border-radius: 10px; padding: 12px 16px; color: #991b1b; font-size: 0.85rem; margin-bottom: 16px; }

    .submit-btn { width: 100%; height: 50px; font-size: 1rem; font-weight: 700; border-radius: 14px; margin-top: 8px; }
    .submit-btn mat-spinner { display: inline-block; }

    .login-link { text-align: center; margin-top: 16px; font-size: 0.85rem; color: #64748b; }
    .login-link a { color: #00a86b; font-weight: 600; text-decoration: none; }

    /* ── Success ── */
    .success-box { text-align: center; padding: 40px 24px; background: #fff; border: 1px solid #d1fae5; border-radius: 20px; }
    .success-box mat-icon { font-size: 56px; width: 56px; height: 56px; color: #10b981; }
    .success-box h3 { margin: 16px 0 8px; font-size: 1.3rem; font-weight: 800; color: #0f172a; }
    .success-box p { color: #64748b; font-size: 0.9rem; line-height: 1.6; margin: 0 0 24px; }
    .btn-primary { display: inline-flex; align-items: center; gap: 8px; padding: 12px 28px; background: linear-gradient(135deg, #00a86b, #059669); color: #fff; border-radius: 12px; font-weight: 700; text-decoration: none; }

    @media (max-width: 900px) {
      .register-page { flex-direction: column; }
      .info-panel { width: 100%; padding: 24px; }
      .form-panel { padding: 24px; }
      .form-grid { grid-template-columns: 1fr; }
      .span-2 { grid-column: 1; }
    }
  `]
})
export class Register {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private router = inject(Router);
  private auth = inject(AuthService);

  loading = signal(false);
  error = signal('');
  success = signal(false);
  showPw = signal(false);

  form = this.fb.nonNullable.group({
    businessName: ['', Validators.required],
    ownerFullName: ['', Validators.required],
    nationalId: [''],
    mobile: ['', [Validators.required, Validators.pattern(/^09\d{9}$/)]],
    email: ['', Validators.email],
    username: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z0-9._-]+$/)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: [this.pwMatch] });

  private pwMatch(g: any) {
    return g.get('password')?.value === g.get('confirmPassword')?.value ? null : { passwordMismatch: true };
  }

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.error.set('');

    this.http.post<any>('/api/auth/merchant-register', this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set(true);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'خطایی رخ داد. لطفاً دوباره تلاش کنید.');
      },
    });
  }
}
