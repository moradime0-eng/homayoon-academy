import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe, SmartDatePipe } from '../../shared/pipes/smart-date.pipe';
import { PaymentService } from '../payment/payment.service';
import { SettlementBatch, SettlementService, SettlementTransaction } from './settlement.service';

@Component({
  selector: 'app-settlement-detail',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, SmartCurrencyPipe, SmartDatePipe, TranslatePipe],
  styles: [`
    :host { display: block; direction: rtl; padding: 24px; max-width: 1200px; margin: 0 auto; }
    .top-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 22px; }
    .badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
    .st-prepared { background: #fff3e0; color: #e65100; }
    .st-processing { background: #e8f0ff; color: #1d4ed8; }
    .st-settled { background: #e8f5e9; color: #2e7d32; }
    .st-failed { background: #ffebee; color: #c62828; }
    .st-cancelled { background: #f3e5f5; color: #6a1b9a; }
    .panel-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 18px; }
    .panel-card { background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%); border: 1px solid #e2e8f0; border-radius: 18px; padding: 18px 16px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.04); }
    .panel-card__label { display: block; color: #64748b; font-size: 0.7rem; font-weight: 700; margin-bottom: 8px; }
    .panel-card__value { font-size: 1.15rem; font-weight: 800; color: #0f172a; }
    .amount { color: #00a86b; }
    .fee { color: #dc2626; }
    .net { color: #16a34a; }
    .detail-grid { display: grid; grid-template-columns: 1.3fr 0.7fr; gap: 18px; }
    .info-block { background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; overflow: hidden; }
    .info-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px; border-bottom: 1px solid #eef2f7; }
    .info-header h2 { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; }
    .info-body { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; padding: 18px; }
    .info-item { display: flex; flex-direction: column; gap: 4px; }
    .info-item__label { color: #64748b; font-size: 0.7rem; font-weight: 700; }
    .info-item__value { color: #0f172a; font-size: 0.95rem; font-weight: 700; }
    .table-wrap { overflow: hidden; border: 1px solid #e2e8f0; border-radius: 18px; background: #fff; }
    table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    th, td { padding: 10px 12px; text-align: right; border-bottom: 1px solid #edf2f7; }
    thead th { background: #f8fafc; color: #475569; font-size: 0.73rem; font-weight: 800; }
    tbody tr:hover { background: #f8fafc; }
    .muted { color: #64748b; }
    .empty-state { padding: 32px; text-align: center; color: #64748b; }
    .loading { display: flex; justify-content: center; align-items: center; padding: 56px 0; }
    @media (max-width: 900px) { .detail-grid { grid-template-columns: 1fr; } }
  `],
  template: `
    <div class="top-bar">
      <button mat-stroked-button (click)="backToList()">
        <mat-icon>arrow_back</mat-icon>
        بازگشت به لیست
      </button>
      @if (batch(); as b) {
        <span class="badge st-{{ b.status.toLowerCase() }}">{{ 'settlement.status.' + b.status | translate }}</span>
      }
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="42"></mat-spinner></div>
    } @else if (batch(); as b) {
      <div class="panel-grid">
        <div class="panel-card">
          <span class="panel-card__label">مبلغ کل تراکنش‌ها</span>
          <div class="panel-card__value amount">{{ b.amount | smartCurrency }}</div>
        </div>
        <div class="panel-card">
          <span class="panel-card__label">کارمزد تراکنش‌ها (درگاه)</span>
          <div class="panel-card__value fee">{{ txTotals().totalFee | smartCurrency }}</div>
        </div>
        <div class="panel-card">
          <span class="panel-card__label">خالص تراکنش‌ها</span>
          <div class="panel-card__value" style="color:#0f172a">{{ afterTxFee | smartCurrency }}</div>
        </div>
        <div class="panel-card">
          <span class="panel-card__label">کارمزد تسویه</span>
          <div class="panel-card__value fee">{{ settlementFeeAmount | smartCurrency }}</div>
        </div>
        <div class="panel-card">
          <span class="panel-card__label">خالص قابل تسویه</span>
          <div class="panel-card__value net">{{ netPayable | smartCurrency }}</div>
        </div>
      </div>

      <div class="detail-grid">
        <section class="info-block">
          <div class="info-header"><h2>اطلاعات تسویه</h2></div>
          <div class="info-body">
            <div class="info-item"><span class="info-item__label">پذیرنده</span><span class="info-item__value">{{ merchantName() }}</span></div>
            <div class="info-item"><span class="info-item__label">تاریخ کسب‌وکار</span><span class="info-item__value">{{ b.businessDate }}</span></div>
            <div class="info-item"><span class="info-item__label">تعداد تراکنش‌ها</span><span class="info-item__value">{{ b.transactionCount }}</span></div>
            <div class="info-item"><span class="info-item__label">وضعیت</span><span class="info-item__value">{{ 'settlement.status.' + b.status | translate }}</span></div>
            <div class="info-item"><span class="info-item__label">تاریخ ایجاد</span><span class="info-item__value">{{ b.createdAt | smartDate:'medium' }}</span></div>
            @if (b.settledAt) {
              <div class="info-item"><span class="info-item__label">تاریخ تسویه</span><span class="info-item__value">{{ b.settledAt | smartDate:'medium' }}</span></div>
            }
            @if (b.referenceNumber) {
              <div class="info-item"><span class="info-item__label">شماره مرجع</span><span class="info-item__value" dir="ltr">{{ b.referenceNumber }}</span></div>
            }
            @if (b.expectedAmount) {
              <div class="info-item"><span class="info-item__label">مبلغ مورد انتظار</span><span class="info-item__value">{{ b.expectedAmount | smartCurrency }}</span></div>
            }
            @if (b.actualSettledAmount != null) {
              <div class="info-item"><span class="info-item__label">مبلغ تسویه واقعی</span><span class="info-item__value">{{ b.actualSettledAmount | smartCurrency }}</span></div>
            }
            @if (b.discrepancyAmount != null) {
              <div class="info-item"><span class="info-item__label">اختلاف</span><span class="info-item__value">{{ b.discrepancyAmount | smartCurrency }}</span></div>
            }
            @if (b.failureReason) {
              <div class="info-item" style="grid-column:1/-1"><span class="info-item__label">دلیل خطا</span><span class="info-item__value">{{ b.failureReason }}</span></div>
            }
          </div>
        </section>

        <aside class="info-block">
          <div class="info-header"><h2>خلاصه مالی</h2></div>
          <div class="info-body">
            <div class="info-item"><span class="info-item__label">جمع تراکنش‌ها</span><span class="info-item__value amount">{{ txTotals().totalAmount | smartCurrency }}</span></div>
            <div class="info-item"><span class="info-item__label">کارمزد تراکنش‌ها</span><span class="info-item__value fee">{{ txTotals().totalFee | smartCurrency }}</span></div>
            <div class="info-item"><span class="info-item__label">خالص</span><span class="info-item__value net">{{ txTotals().totalNet | smartCurrency }}</span></div>
            <div class="info-item"><span class="info-item__label">تعداد</span><span class="info-item__value">{{ txTotals().count }}</span></div>
          </div>
        </aside>
      </div>

      <div style="margin-top:20px">
        <div class="info-header" style="background:#fff;border:1px solid #e2e8f0;border-radius:18px 18px 0 0">
          <h2>لیست تراکنش‌های مربوط</h2>
        </div>
        <div class="table-wrap">
          @if (transactions().length === 0) {
            <div class="empty-state">تراکنشی برای این تسویه ثبت نشده است.</div>
          } @else {
            <table>
              <thead>
                <tr>
                  <th>شناسه</th>
                  <th>مبلغ</th>
                  <th>کارمزد</th>
                  <th>خالص</th>
                  <th>تاریخ</th>
                  <th>وضعیت پرداخت</th>
                  <th>وضعیت تسویه</th>
                </tr>
              </thead>
              <tbody>
                @for (tx of transactions(); track tx._id) {
                  <tr>
                    <td style="font-family:monospace;direction:ltr">{{ tx.authority }}</td>
                    <td>{{ tx.amount | smartCurrency }}</td>
                    <td class="fee">{{ (tx.fee || 0) | smartCurrency }}</td>
                    <td class="net">{{ (tx.amount - (tx.fee || 0) > 0 ? tx.amount - (tx.fee || 0) : 0) | smartCurrency }}</td>
                    <td class="muted">{{ tx.createdAt | smartDate:'short' }}</td>
                    <td>{{ 'payment.status.' + tx.status | translate }}</td>
                    <td>{{ 'settlement.status.' + tx.settlementStatus | translate }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      </div>
    }
  `,
})
export class SettlementDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly settlementService = inject(SettlementService);
  private readonly paymentService = inject(PaymentService);

  batch = signal<SettlementBatch | null>(null);
  transactions = signal<SettlementTransaction[]>([]);
  merchantName = signal('');
  feePercent = signal(1.5);
  feeFixed = signal(0);
  loading = signal(true);
  txTotals = signal({ totalAmount: 0, totalFee: 0, totalNet: 0, count: 0 });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.backToList(); return; }

    this.settlementService.getFeeSettings().subscribe({
      next: (res) => { if (res.data?.feePercent != null) this.feePercent.set(res.data.feePercent); if (res.data?.feeFixed != null) this.feeFixed.set(res.data.feeFixed); },
      error: () => {},
    });

    this.settlementService.getById(id).subscribe({
      next: (res) => {
        this.batch.set(res.data);
        this.loadMerchantName(res.data.merchantId);
        this.loadTransactions(id);
      },
      error: () => { this.loading.set(false); this.backToList(); },
    });
  }

  loadMerchantName(merchantId: string): void {
    this.paymentService.listMerchants().subscribe({
      next: (res) => {
        const m = res.data.find((item) => item.merchantId === merchantId);
        this.merchantName.set(m?.businessName ?? merchantId);
      },
      error: () => { this.merchantName.set(merchantId); },
    });
  }

  loadTransactions(id: string): void {
    this.settlementService.getTransactions(id).subscribe({
      next: (res) => {
        this.transactions.set(res.data.transactions);
        this.txTotals.set({
          totalAmount: res.data.totalAmount,
          totalFee: res.data.totalFee,
          totalNet: res.data.totalNet,
          count: res.data.count,
        });
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); },
    });
  }

  calcSettlementFee(amount: number): number {
    return Math.round(Math.max(0, amount) * this.feePercent() / 100) + this.feeFixed();
  }

  get afterTxFee(): number {
    const b = this.batch();
    if (!b) return 0;
    return Math.max(0, b.amount - this.txTotals().totalFee);
  }

  get settlementFeeAmount(): number {
    return this.calcSettlementFee(this.afterTxFee);
  }

  get netPayable(): number {
    return Math.max(0, this.afterTxFee - this.settlementFeeAmount);
  }

  backToList(): void {
    void this.router.navigate(['/admin/settlements']);
  }
}