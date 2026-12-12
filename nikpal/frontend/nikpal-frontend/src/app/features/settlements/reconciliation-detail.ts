import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SettlementBatch, SettlementService, SettlementTransaction } from './settlement.service';

export interface ReconciliationDetailData {
  batch: SettlementBatch;
  transactions: SettlementTransaction[];
  merchantName: string;
}

@Component({
  selector: 'app-reconciliation-detail',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslatePipe, MatDialogModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatIconModule, MatSnackBarModule,
  ],
  styles: [`
    :host { display: block; direction: rtl; }
    .comparison { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 8px 0 20px; }
    .metric { padding: 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; }
    .metric small { display: block; color: #64748b; margin-bottom: 5px; }
    .metric strong { font-size: 1rem; }
    .positive { color: #b91c1c; } .zero { color: #15803d; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; margin-bottom: 18px; }
    .transactions, .history { max-height: 190px; overflow: auto; margin: 10px 0 18px; }
    table { width: 100%; border-collapse: collapse; font-size: .8rem; }
    th, td { padding: 7px; border-bottom: 1px solid #e2e8f0; text-align: right; }
    th { color: #64748b; background: #f8fafc; position: sticky; top: 0; }
    .review-form { display: grid; gap: 8px; }
    @media (max-width: 600px) { .comparison, .meta { grid-template-columns: 1fr; } }
  `],
  template: `
    <h2 mat-dialog-title>{{ 'reconciliation.detail.title' | translate }}</h2>
    <mat-dialog-content>
      <div class="meta">
        <div><strong>{{ 'reconciliation.merchant' | translate }}:</strong> {{ data.merchantName }}</div>
        <div><strong>{{ 'reconciliation.settledAt' | translate }}:</strong> {{ data.batch.settledAt | date:'yyyy/MM/dd HH:mm' }}</div>
        <div><strong>{{ 'reconciliation.reference' | translate }}:</strong> {{ data.batch.referenceNumber || '-' }}</div>
        <div><strong>{{ 'reconciliation.statusLabel' | translate }}:</strong> {{ ('reconciliation.status.' + data.batch.reconciliationStatus) | translate }}</div>
      </div>
      <div class="comparison">
        <div class="metric"><small>{{ 'reconciliation.expected' | translate }}</small><strong>{{ data.batch.expectedAmount | number }} {{ 'common.rial' | translate }}</strong></div>
        <div class="metric"><small>{{ 'reconciliation.actual' | translate }}</small><strong>{{ data.batch.actualSettledAmount | number }} {{ 'common.rial' | translate }}</strong></div>
        <div class="metric"><small>{{ 'reconciliation.discrepancy' | translate }}</small><strong [class.positive]="data.batch.discrepancyAmount !== 0" [class.zero]="data.batch.discrepancyAmount === 0">{{ data.batch.discrepancyAmount | number }} {{ 'common.rial' | translate }}</strong></div>
      </div>

      <h3>{{ 'reconciliation.transactions' | translate }} ({{ data.transactions.length }})</h3>
      <div class="transactions">
        <table><thead><tr><th>{{ 'reconciliation.authority' | translate }}</th><th>{{ 'reconciliation.amount' | translate }}</th><th>{{ 'reconciliation.transactionStatus' | translate }}</th></tr></thead>
          <tbody><tr *ngFor="let transaction of data.transactions"><td>{{ transaction.authority }}</td><td>{{ transaction.amount | number }}</td><td>{{ transaction.settlementStatus }}</td></tr></tbody>
        </table>
      </div>

      @if (data.batch.reconciliationStatus === 'PENDING_REVIEW') {
        <div class="review-form">
          <mat-form-field appearance="outline"><mat-label>{{ 'reconciliation.reason' | translate }}</mat-label><textarea matInput [(ngModel)]="mismatchReason" rows="2"></textarea></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'reconciliation.notes' | translate }}</mat-label><textarea matInput [(ngModel)]="reviewerNotes" rows="2"></textarea></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>{{ 'reconciliation.result' | translate }}</mat-label><textarea matInput [(ngModel)]="reviewResult" rows="2" required></textarea></mat-form-field>
        </div>
      } @else if (data.batch.reviewResult) {
        <p><strong>{{ 'reconciliation.result' | translate }}:</strong> {{ data.batch.reviewResult }}</p>
      }

      <h3>{{ 'reconciliation.history' | translate }}</h3>
      <div class="history"><table><thead><tr><th>{{ 'reconciliation.action' | translate }}</th><th>{{ 'reconciliation.statusLabel' | translate }}</th><th>{{ 'reconciliation.date' | translate }}</th></tr></thead>
        <tbody><tr *ngFor="let entry of data.batch.reconciliationHistory"><td>{{ entry.action }}</td><td>{{ entry.status }}</td><td>{{ entry.createdAt | date:'yyyy/MM/dd HH:mm' }}</td></tr></tbody></table></div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button mat-dialog-close>{{ 'common.close' | translate }}</button>
      @if (data.batch.reconciliationStatus === 'PENDING_REVIEW') {
        <button mat-flat-button color="primary" (click)="resolve()" [disabled]="!reviewResult.trim() || saving"><mat-icon>done_all</mat-icon>{{ 'reconciliation.resolve' | translate }}</button>
      }
    </mat-dialog-actions>
  `,
})
export class ReconciliationDetail {
  private readonly service = inject(SettlementService);
  private readonly dialogRef = inject(MatDialogRef<ReconciliationDetail>);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  readonly data: ReconciliationDetailData = inject(MAT_DIALOG_DATA);
  mismatchReason = '';
  reviewerNotes = '';
  reviewResult = '';
  saving = false;

  resolve(): void {
    if (!this.reviewResult.trim()) return;
    this.saving = true;
    this.service.resolveReconciliation(this.data.batch._id, {
      mismatchReason: this.mismatchReason.trim() || undefined,
      reviewerNotes: this.reviewerNotes.trim() || undefined,
      reviewResult: this.reviewResult.trim(),
    }).subscribe({
      next: () => {
        this.snack.open(this.translate.instant('reconciliation.resolved'), '', { duration: 3000, direction: 'rtl' });
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.saving = false;
        this.snack.open(error?.error?.message || this.translate.instant('common.serverError'), '', { duration: 4000, direction: 'rtl' });
      },
    });
  }
}
