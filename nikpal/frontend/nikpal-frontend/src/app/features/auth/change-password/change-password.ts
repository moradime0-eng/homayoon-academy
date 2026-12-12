import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <main class="page">
      <mat-card class="card">
        <h1>تغییر رمز عبور</h1>

        @if (success()) {
          <div class="success-box">
            <span class="success-icon">✓</span>
            <p>{{ success() }}</p>
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>رمز عبور فعلی</mat-label>
              <input matInput [type]="showCurrent() ? 'text' : 'password'" formControlName="currentPassword" dir="ltr" />
              <button mat-icon-button matSuffix type="button" (click)="showCurrent.update(v => !v)">
                <mat-icon>{{ showCurrent() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (form.controls.currentPassword.hasError('required') && form.controls.currentPassword.touched) {
                <mat-error>رمز عبور فعلی الزامی است</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>رمز عبور جدید</mat-label>
              <input matInput [type]="showNew() ? 'text' : 'password'" formControlName="newPassword" dir="ltr" />
              <button mat-icon-button matSuffix type="button" (click)="showNew.update(v => !v)">
                <mat-icon>{{ showNew() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (form.controls.newPassword.hasError('required') && form.controls.newPassword.touched) {
                <mat-error>رمز عبور جدید الزامی است</mat-error>
              }
              @if (form.controls.newPassword.hasError('minlength') && form.controls.newPassword.touched) {
                <mat-error>رمز عبور باید حداقل ۱۰ کاراکتر باشد</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>تکرار رمز عبور جدید</mat-label>
              <input matInput [type]="showConfirm() ? 'text' : 'password'" formControlName="confirmPassword" dir="ltr" />
              <button mat-icon-button matSuffix type="button" (click)="showConfirm.update(v => !v)">
                <mat-icon>{{ showConfirm() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (form.controls.confirmPassword.hasError('required') && form.controls.confirmPassword.touched) {
                <mat-error>تکرار رمز عبور الزامی است</mat-error>
              }
              @if (form.hasError('passwordMismatch') && form.controls.confirmPassword.touched) {
                <mat-error>رمز عبور و تکرار آن مطابقت ندارند</mat-error>
              }
            </mat-form-field>

            @if (error()) {
              <div class="error-box">{{ error() }}</div>
            }

            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading()">
              @if (loading()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                ذخیره رمز عبور
              }
            </button>
          </form>
        }
      </mat-card>
    </main>
  `,
  styles: [`
    :host { direction: rtl; display: block; }
    .page { min-height: 100dvh; display: grid; place-items: center; background: #f3f6f8; padding: 24px; }
    .card { width: min(100%, 430px); padding: 32px; border-radius: 24px; text-align: right; }
    h1 { margin: 0 0 20px; font-size: 1.5rem; }
    form { display: grid; gap: 12px; }
    .full-width { width: 100%; }
    button[type="submit"] { height: 48px; font-size: 1rem; border-radius: 12px; }
    button mat-spinner { display: inline-block; }
    .success-box { background: #e8f5e9; border: 1px solid #a5d6a7; border-radius: 12px; padding: 16px; text-align: center; }
    .success-icon { font-size: 2rem; color: #2e7d32; }
    .success-box p { color: #2e7d32; margin: 8px 0 0; font-weight: 600; }
    .error-box { background: #fbe9e7; border: 1px solid #ffab91; border-radius: 8px; padding: 10px 14px; color: #c62828; font-size: 0.875rem; }
  `]
})
export class ChangePassword {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly showCurrent = signal(false);
  readonly showNew = signal(false);
  readonly showConfirm = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(10)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: [this.passwordMatchValidator] },
  );

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const newPw = group.get('newPassword')?.value;
    const confirmPw = group.get('confirmPassword')?.value;
    return newPw && confirmPw && newPw !== confirmPw ? { passwordMismatch: true } : null;
  }

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.error.set('');

    const { currentPassword, newPassword } = this.form.getRawValue();
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set('رمز عبور با موفقیت تغییر کرد.');
        setTimeout(() => this.router.navigate(['/admin/dashboard']), 2000);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'خطایی رخ داد. لطفاً دوباره تلاش کنید.');
      },
    });
  }
}
