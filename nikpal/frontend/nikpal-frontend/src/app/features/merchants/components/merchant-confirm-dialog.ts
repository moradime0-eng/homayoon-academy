import { Component, Inject, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

@Component({
  selector: 'merchant-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="confirm">
      <div class="confirm__icon" [class.danger]="data.danger">
        <mat-icon>{{ data.danger ? 'warning' : 'help' }}</mat-icon>
      </div>
      <h2 class="confirm__title">{{ data.title }}</h2>
      <p class="confirm__msg">{{ data.message }}</p>
      <div class="confirm__actions">
        <button mat-stroked-button (click)="dialogRef.close(false)">{{ data.cancelLabel || 'Cancel' }}</button>
        <button mat-flat-button [color]="data.danger ? 'warn' : 'primary'" (click)="dialogRef.close(true)">
          {{ data.confirmLabel || 'Confirm' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .confirm { text-align: center; padding: 8px 0; }
    .confirm__icon {
      width: 56px; height: 56px; border-radius: 50%;
      background: #ecfdf5; display: grid; place-items: center;
      margin: 0 auto 16px;
    }
    .confirm__icon.danger { background: #fee2e2; }
    .confirm__icon mat-icon { font-size: 28px; width: 28px; height: 28px; color: #00a86b; }
    .confirm__icon.danger mat-icon { color: #dc2626; }
    .confirm__title { margin: 0 0 8px; font-size: 1.15rem; font-weight: 700; color: #0f172a; }
    .confirm__msg { margin: 0 0 24px; color: #64748b; font-size: 0.9rem; }
    .confirm__actions { display: flex; gap: 12px; justify-content: center; }
  `]
})
export class MerchantConfirmDialog {
  constructor(
    public dialogRef: MatDialogRef<MerchantConfirmDialog>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData
  ) {}
}