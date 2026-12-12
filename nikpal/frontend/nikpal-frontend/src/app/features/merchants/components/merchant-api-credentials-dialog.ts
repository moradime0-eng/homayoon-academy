import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe } from '@ngx-translate/core';

export interface MerchantApiCredentialsDialogData {
  apiKey: string;
  apiSecret: string;
}

@Component({
  selector: 'merchant-api-credentials-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatDialogModule, MatIconModule, MatSnackBarModule, TranslatePipe],
  template: `
    <div class="dialog" dir="rtl">
      <h2 mat-dialog-title>{{ 'merchant.apiCredentials.title' | translate }}</h2>
      <mat-dialog-content>
        <p class="warning">{{ 'merchant.apiCredentials.secretWarning' | translate }}</p>
        <div class="credential-row">
          <span>{{ 'merchant.apiCredentials.apiKey' | translate }}</span>
          <code>{{ data.apiKey }}</code>
          <button mat-icon-button (click)="copy(data.apiKey)" [attr.aria-label]="'merchant.apiCredentials.copyKey' | translate">
            <mat-icon>content_copy</mat-icon>
          </button>
        </div>
        <div class="credential-row secret-row">
          <span>{{ 'merchant.apiCredentials.apiSecret' | translate }}</span>
          <code>{{ data.apiSecret }}</code>
          <button mat-icon-button (click)="copy(data.apiSecret)" [attr.aria-label]="'merchant.apiCredentials.copySecret' | translate">
            <mat-icon>content_copy</mat-icon>
          </button>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-flat-button color="primary" (click)="dialogRef.close()">{{ 'common.close' | translate }}</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    :host { display: block; direction: rtl; }
    .dialog { min-width: min(560px, 82vw); }
    h2 { color: #0f172a; font-weight: 800; }
    .warning { color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 12px; line-height: 1.7; }
    .credential-row { display: grid; grid-template-columns: 110px minmax(0, 1fr) 40px; align-items: center; gap: 8px; padding: 12px 0; border-bottom: 1px solid #e8ecf1; }
    .credential-row span { color: #64748b; font-size: .82rem; font-weight: 700; }
    code { direction: ltr; text-align: left; word-break: break-all; color: #0f172a; font-size: .82rem; }
    .secret-row code { color: #047857; }
    @media (max-width: 560px) { .dialog { min-width: 0; } .credential-row { grid-template-columns: 1fr 40px; } .credential-row code { grid-column: 1 / -1; grid-row: 2; } }
  `],
})
export class MerchantApiCredentialsDialog {
  constructor(
    public dialogRef: MatDialogRef<MerchantApiCredentialsDialog>,
    @Inject(MAT_DIALOG_DATA) public data: MerchantApiCredentialsDialogData,
    private snack: MatSnackBar,
  ) {}

  copy(value: string): void {
    navigator.clipboard.writeText(value).then(() => this.snack.open('کپی شد.', undefined, { duration: 1800, direction: 'rtl' }));
  }
}