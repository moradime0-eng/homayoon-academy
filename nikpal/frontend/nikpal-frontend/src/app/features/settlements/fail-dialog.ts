import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { SettlementBatch } from './settlement.service';

export interface FailDialogData {
  batch: SettlementBatch;
  merchantName: string;
}

@Component({
  selector: 'app-fail-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'settlement.fail.title' | translate }}</h2>
    <mat-dialog-content>
      <div style="display:flex;flex-direction:column;gap:12px;padding:8px 0">
        <div><strong>{{ 'settlement.fail.merchant' | translate }}:</strong> {{ data.merchantName }}</div>
        <div><strong>{{ 'settlement.fail.amount' | translate }}:</strong> {{ data.batch.amount | number }} {{ 'common.rial' | translate }}</div>
        <mat-form-field appearance="outline" style="margin-top:8px">
          <mat-label>{{ 'settlement.fail.reasonLabel' | translate }}</mat-label>
          <textarea matInput [(ngModel)]="reason" rows="3" placeholder="{{ 'settlement.fail.reasonPlaceholder' | translate }}"></textarea>
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button mat-dialog-close>{{ 'settlement.fail.cancel' | translate }}</button>
      <button mat-flat-button color="warn" (click)="confirm()">{{ 'settlement.fail.confirmBtn' | translate }}</button>
    </mat-dialog-actions>
  `,
})
export class FailDialog {
  dialogRef = inject(MatDialogRef<FailDialog>);
  data: FailDialogData = inject(MAT_DIALOG_DATA);
  reason = '';

  confirm(): void {
    this.dialogRef.close({ confirmed: true, reason: this.reason || undefined });
  }
}
