import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe } from '../../shared/pipes/smart-date.pipe';
import { SettlementBatch } from './settlement.service';

export interface ConfirmDialogData {
  batch: SettlementBatch;
  merchantName: string;
  fee: number;
  net: number;
  feePercent: number;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatIconModule, TranslatePipe, SmartCurrencyPipe],
  template: `
    <h2 mat-dialog-title>{{ 'settlement.confirm.title' | translate }}</h2>
    <mat-dialog-content>
      <div style="display:flex;flex-direction:column;gap:12px;padding:8px 0">
        <div class="confirm-row"><strong>{{ 'settlement.confirm.merchant' | translate }}:</strong> {{ data.merchantName }}</div>
        <div class="confirm-row"><strong>{{ 'settlement.confirm.amount' | translate }}:</strong> <span class="amount">{{ data.batch.amount | smartCurrency }}</span></div>
        <div class="confirm-row"><strong>{{ 'settlement.confirm.fee' | translate }} ({{ data.feePercent }}%):</strong> <span class="fee">-{{ data.fee | smartCurrency }}</span></div>
        <div class="confirm-row net-row"><strong>{{ 'settlement.confirm.net' | translate }}:</strong> <span class="net">{{ data.net | smartCurrency }}</span></div>
        <div class="confirm-row"><strong>{{ 'settlement.confirm.txCount' | translate }}:</strong> {{ data.batch.transactionCount }}</div>
        <div class="confirm-row"><strong>{{ 'settlement.confirm.date' | translate }}:</strong> {{ data.batch.businessDate }}</div>
        <mat-form-field appearance="outline" style="margin-top:8px">
          <mat-label>{{ 'settlement.confirm.actualAmount' | translate }}</mat-label>
          <input matInput type="number" [(ngModel)]="actualSettledAmount" min="0" required />
          <mat-icon matSuffix>payments</mat-icon>
        </mat-form-field>
        <mat-form-field appearance="outline" style="margin-top:8px">
          <mat-label>{{ 'settlement.confirm.refLabel' | translate }}</mat-label>
          <input matInput [(ngModel)]="referenceNumber" placeholder="{{ 'settlement.confirm.refPlaceholder' | translate }}" />
          <mat-icon matSuffix>confirmation_number</mat-icon>
        </mat-form-field>
        <p style="color:#64748b;font-size:0.85rem">{{ 'settlement.confirm.question' | translate }}</p>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button mat-dialog-close>{{ 'settlement.confirm.cancel' | translate }}</button>
      <button mat-flat-button color="primary" (click)="confirm()" [disabled]="actualSettledAmount === null || actualSettledAmount < 0">{{ 'settlement.confirm.confirmBtn' | translate }}</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .confirm-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; border-bottom: 1px solid #f1f5f9; }
    .confirm-row strong { color: #475569; font-size: 0.85rem; }
    .amount { font-weight: 700; color: #0f172a; font-size: 1rem; }
    .fee { font-weight: 600; color: #dc2626; }
    .net { font-weight: 800; color: #16a34a; font-size: 1.1rem; }
    .net-row { background: #f0fdf4; padding: 8px 12px; border-radius: 8px; border: none; margin: 4px 0; }
  `]
})
export class ConfirmDialog {
  dialogRef = inject(MatDialogRef<ConfirmDialog>);
  data: ConfirmDialogData = inject(MAT_DIALOG_DATA);
  referenceNumber = '';
  actualSettledAmount: number | null = null;

  confirm(): void {
    this.dialogRef.close({ confirmed: true, referenceNumber: this.referenceNumber || undefined, actualSettledAmount: this.actualSettledAmount ?? this.data.batch.amount });
  }
}
