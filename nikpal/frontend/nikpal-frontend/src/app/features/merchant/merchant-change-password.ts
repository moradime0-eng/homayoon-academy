import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-merchant-change-password',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <section class="page">
      <mat-card class="card">
        <div class="card-header">
          <mat-icon class="card-icon">lock</mat-icon>
          <div>
            <h2>تغییر رمز عبور</h2>
            <p>رمز عبور فعلی و رمز عبور جدید خود را وارد کنید.</p>
          </div>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline">
            <mat-label>رمز عبور فعلی</mat-label>
            <input matInput type="password" formControlName="currentPassword" autocomplete="current-password" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>رمز عبور جدید</mat-label>
            <input matInput type="password" formControlName="newPassword" autocomplete="new-password" />
            <mat-hint>حداقل ۸ کاراکتر، شامل حروف بزرگ، کوچک، عدد و نماد</mat-hint>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>تأیید رمز عبور جدید</mat-label>
            <input matInput type="password" formControlName="confirmPassword" autocomplete="new-password" />
          </mat-form-field>

          @if (error()) {
            <p class="error">{{ error() }}</p>
          }
          @if (success()) {
            <p class="success">{{ success() }}</p>
          }

          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || loading()">
            {{ loading() ? 'در حال تغییر...' : 'تغییر رمز عبور' }}
          </button>
        </form>
      </mat-card>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .page { max-width: 520px; margin: 0 auto; }
    .card { padding: 32px; border-radius: 20px; }
    .card-header { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; }
    .card-icon { width: 48px; height: 48px; font-size: 28px; display: grid; place-items: center; border-radius: 14px; background: #e0f2fe; color: #0284c7; }
    .card-header h2 { margin: 0; font-size: 1.2rem; color: #0f172a; }
    .card-header p { margin: 4px 0 0; color: #64748b; font-size: 0.85rem; }
    form { display: grid; gap: 4px; }
    mat-form-field { width: 100%; }
    .error { color: #dc2626; margin: 4px 0; font-size: 0.85rem; }
    .success { color: #059669; margin: 4px 0; font-size: 0.85rem; }
    button[type="submit"] { margin-top: 8px; min-height: 46px; border-radius: 14px; }
  `]
})
export class MerchantChangePassword {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly form = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) return;
    const { newPassword, confirmPassword } = this.form.getRawValue();
    if (newPassword !== confirmPassword) {
      this.error.set('رمز عبور جدید و تأیید آن مطابقت ندارند.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    this.auth.changePassword(this.form.getRawValue().currentPassword, newPassword).subscribe({
      next: () => {
        this.success.set('رمز عبور با موفقیت تغییر کرد.');
        this.form.reset();
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        const msg = (err?.error as any)?.message || 'تغییر رمز عبور ناموفق بود.';
        this.error.set(msg);
        this.loading.set(false);
      },
    });
  }
}