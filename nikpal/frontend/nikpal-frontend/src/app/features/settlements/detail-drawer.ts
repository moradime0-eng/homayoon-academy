import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslatePipe } from '@ngx-translate/core';
import { SettlementBatch, SettlementService, SettlementTransaction } from './settlement.service';

export interface DetailDrawerData {
  batch: SettlementBatch;
  merchantName: string;
  feePercent: number;
}

@Component({
  selector: 'app-detail-drawer',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'settlement.detail.title' | translate }}</h2>
    <mat-dialog-content>
      <div style="display:flex;flex-direction:column;gap:16px;padding:8px 0">
        <!-- Batch Info -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><strong>{{ 'settlement.detail.merchant' | translate }}:</strong> {{ data.merchantName }}</div>
          <div><strong>{{ 'settlement.detail.date' | translate }}:</strong> {{ data.batch.businessDate }}</div>
          <div><strong>{{ 'settlement.detail.txCount' | translate }}:</strong> {{ data.batch.transactionCount }}</div>
          <div><strong>{{ 'settlement.detail.status' | translate }}:</strong> {{ 'settlement.status.' + data.batch.status | translate }}</div>
          @if (data.batch.referenceNumber) {
            <div><strong>{{ 'settlement.detail.ref' | translate }}:</strong> {{ data.batch.referenceNumber }}</div>
          }
          @if (data.batch.failureReason) {
            <div style="grid-column:1/-1"><strong>{{ 'settlement.detail.failureReason' | translate }}:</strong> {{ data.batch.failureReason }}</div>
          }
        </div>

        <!-- Financial Summary -->
        <div style="background:#f8fafc;border-radius:12px;padding:14px 16px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;">
          <div style="text-align:center;">
            <div style="font-size:0.7rem;color:#64748b;font-weight:600;">مبلغ کل</div>
            <div style="font-size:1rem;font-weight:800;color:#0f172a;">{{ data.batch.amount | number }}</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:0.7rem;color:#64748b;font-weight:600;">کارمزد تسویه ({{ data.feePercent }}%)</div>
            <div style="font-size:1rem;font-weight:800;color:#dc2626;">{{ settlementFee | number }}</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:0.7rem;color:#64748b;font-weight:600;">کارمزد تراکنش‌ها</div>
            <div style="font-size:1rem;font-weight:800;color:#b45309;">{{ txTotals().totalFee | number }}</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:0.7rem;color:#64748b;font-weight:600;">خالص قابل تسویه</div>
            <div style="font-size:1rem;font-weight:800;color:#16a34a;">{{ (data.batch.amount - settlementFee - txTotals().totalFee) | number }}</div>
          </div>
        </div>

        <!-- Transactions Table -->
        <div>
          <h3 style="margin:0 0 8px;font-size:0.9rem;font-weight:700;">لیست تراکنش‌های تسویه</h3>
          @if (loadingTx()) {
            <div style="display:flex;justify-content:center;padding:24px;"><mat-spinner diameter="32"></mat-spinner></div>
          } @else if (txTotals().count === 0) {
            <p style="color:#94a3b8;text-align:center;padding:16px;">تراکنشی یافت نشد.</p>
          } @else {
            <div style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
              <table style="width:100%;border-collapse:collapse;font-size:0.82rem;direction:rtl;">
                <thead>
                  <tr style="background:#f8fafc;">
                    <th style="padding:8px 10px;text-align:right;font-weight:600;color:#475569;">شناسه</th>
                    <th style="padding:8px 10px;text-align:right;font-weight:600;color:#475569;">مبلغ</th>
                    <th style="padding:8px 10px;text-align:right;font-weight:600;color:#475569;">کارمزد</th>
                    <th style="padding:8px 10px;text-align:right;font-weight:600;color:#475569;">خالص</th>
                    <th style="padding:8px 10px;text-align:right;font-weight:600;color:#475569;">تاریخ</th>
                  </tr>
                </thead>
                <tbody>
                  @for (tx of transactions(); track tx._id) {
                    <tr style="border-top:1px solid #f1f5f9;">
                      <td style="padding:8px 10px;font-family:monospace;font-size:0.78rem;">{{ tx.authority }}</td>
                      <td style="padding:8px 10px;font-weight:600;">{{ tx.amount | number }}</td>
                      <td style="padding:8px 10px;color:#b45309;font-weight:600;">{{ (tx.fee || 0) | number }}</td>
                      <td style="padding:8px 10px;color:#16a34a;font-weight:600;">{{ (tx.amount - (tx.fee || 0) > 0 ? tx.amount - (tx.fee || 0) : 0) | number }}</td>
                      <td style="padding:8px 10px;color:#64748b;">{{ tx.createdAt | date:'jy/jm/jd HH:mm' }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr style="border-top:2px solid #e2e8f0;background:#f8fafc;">
                    <td style="padding:8px 10px;font-weight:700;">جمع ({{ txTotals().count }})</td>
                    <td style="padding:8px 10px;font-weight:800;">{{ txTotals().totalAmount | number }}</td>
                    <td style="padding:8px 10px;font-weight:800;color:#b45309;">{{ txTotals().totalFee | number }}</td>
                    <td style="padding:8px 10px;font-weight:800;color:#16a34a;">{{ txTotals().totalNet | number }}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          }
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button mat-dialog-close>{{ 'common.close' | translate }}</button>
    </mat-dialog-actions>
  `,
})
export class DetailDrawer implements OnInit {
  data: DetailDrawerData = inject(MAT_DIALOG_DATA);
  private settlementService = inject(SettlementService);

  transactions = signal<SettlementTransaction[]>([]);
  loadingTx = signal(true);
  txTotals = signal({ totalAmount: 0, totalFee: 0, totalNet: 0, count: 0 });

  get settlementFee(): number {
    return Math.round(this.data.batch.amount * this.data.feePercent / 100);
  }

  ngOnInit(): void {
    this.settlementService.getTransactions(this.data.batch._id).subscribe({
      next: (res) => {
        this.transactions.set(res.data.transactions);
        this.txTotals.set({
          totalAmount: res.data.totalAmount,
          totalFee: res.data.totalFee,
          totalNet: res.data.totalNet,
          count: res.data.count,
        });
        this.loadingTx.set(false);
      },
      error: () => {
        this.loadingTx.set(false);
      },
    });
  }
}
