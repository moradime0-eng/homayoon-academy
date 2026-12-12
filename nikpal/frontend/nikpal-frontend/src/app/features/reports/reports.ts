import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe, SmartNumberPipe } from '../../shared/pipes/smart-date.pipe';

interface ReportData {
  summary: { totalTransactions: number; totalAmount: number; successfulRate: number; averageAmount: number };
  byStatus: Array<{ status: string; count: number; amount: number }>;
  byGateway: Array<{ gatewayId: string; count: number; amount: number; successRate: number }>;
  dailyTrend: Array<{ date: string; count: number; amount: number }>;
  topMerchants: Array<{ merchantId: string; businessName: string; count: number; amount: number }>;
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, MatCardModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatSelectModule, MatProgressSpinnerModule, TranslatePipe, SmartCurrencyPipe, SmartNumberPipe],
  template: `
    @if (loading()) {
      <div class="loading-state"><mat-spinner diameter="40"></mat-spinner></div>
    } @else if (data(); as d) {
      <section class="reports-page">
        <div class="page-header">
          <div>
            <h1>{{ 'reports.title' | translate }}</h1>
            <p>{{ 'reports.subtitle' | translate }}</p>
          </div>
          <mat-form-field appearance="outline" class="period-select">
            <mat-label>{{ 'reports.period' | translate }}</mat-label>
            <mat-select [(ngModel)]="period" (selectionChange)="load()">
              <mat-option value="today">{{ 'reports.today' | translate }}</mat-option>
              <mat-option value="week">{{ 'reports.thisWeek' | translate }}</mat-option>
              <mat-option value="month">{{ 'reports.thisMonth' | translate }}</mat-option>
              <mat-option value="year">{{ 'reports.thisYear' | translate }}</mat-option>
              <mat-option value="all">{{ 'reports.allTime' | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <!-- Summary Cards -->
        <div class="summary-grid">
          <div class="summary-card">
            <div class="summary-icon blue"><mat-icon>receipt_long</mat-icon></div>
            <div>
              <span class="summary-value">{{ d.summary.totalTransactions | smartNumber }}</span>
              <span class="summary-label">{{ 'reports.totalTransactions' | translate }}</span>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon green"><mat-icon>payments</mat-icon></div>
            <div>
              <span class="summary-value">{{ d.summary.totalAmount | smartCurrency }}</span>
              <span class="summary-label">{{ 'reports.totalVolume' | translate }}</span>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon emerald"><mat-icon>percent</mat-icon></div>
            <div>
              <span class="summary-value">{{ d.summary.successfulRate | number:'1.1-1' }}%</span>
              <span class="summary-label">{{ 'reports.successRate' | translate }}</span>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon purple"><mat-icon>analytics</mat-icon></div>
            <div>
              <span class="summary-value">{{ d.summary.averageAmount | smartCurrency }}</span>
              <span class="summary-label">{{ 'reports.avgTransaction' | translate }}</span>
            </div>
          </div>
        </div>

        <!-- Charts Grid -->
        <div class="charts-grid">
          <!-- Status Breakdown -->
          <mat-card class="chart-card">
            <h3>{{ 'reports.statusBreakdown' | translate }}</h3>
            <div class="status-bars">
              @for (s of d.byStatus; track s.status) {
                <div class="status-bar-row">
                  <span class="status-label">{{ s.status }}</span>
                  <div class="bar-track">
                    <div class="bar-fill" [ngClass]="'bar-' + s.status.toLowerCase()" [style.width.%]="barWidth(s.count, d.summary.totalTransactions)"></div>
                  </div>
                  <span class="status-count">{{ s.count | smartNumber }}</span>
                  <span class="status-amount">{{ s.amount | smartCurrency }}</span>
                </div>
              }
            </div>
          </mat-card>

          <!-- Gateway Performance -->
          <mat-card class="chart-card">
            <h3>{{ 'reports.gatewayPerformance' | translate }}</h3>
            @if (d.byGateway.length > 0) {
              <div class="gateway-bars">
                @for (g of d.byGateway; track g.gatewayId) {
                  <div class="gateway-row">
                    <div class="gateway-info">
                      <strong>{{ g.gatewayId }}</strong>
                      <small>{{ g.count | smartNumber }} {{ 'reports.transactions' | translate }}</small>
                    </div>
                    <div class="gateway-stats">
                      <span class="gateway-rate" [class.good]="g.successRate >= 95" [class.warn]="g.successRate < 95 && g.successRate >= 80" [class.bad]="g.successRate < 80">{{ g.successRate | number:'1.1-1' }}%</span>
                      <span class="gateway-amount">{{ g.amount | smartCurrency }}</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="empty-chart">{{ 'reports.noData' | translate }}</div>
            }
          </mat-card>

          <!-- Daily Trend -->
          <mat-card class="chart-card wide">
            <h3>{{ 'reports.dailyTrend' | translate }}</h3>
            @if (d.dailyTrend.length > 0) {
              <div class="trend-chart">
                @for (day of d.dailyTrend; track day.date) {
                  <div class="trend-bar-wrap">
                    <div class="trend-bar" [style.height.%]="trendHeight(day.amount, maxDailyAmount())"></div>
                    <span class="trend-label">{{ day.date }}</span>
                  </div>
                }
              </div>
            } @else {
              <div class="empty-chart">{{ 'reports.noData' | translate }}</div>
            }
          </mat-card>

          <!-- Top Merchants -->
          <mat-card class="chart-card">
            <h3>{{ 'reports.topMerchants' | translate }}</h3>
            @if (d.topMerchants.length > 0) {
              <div class="merchant-ranking">
                @for (m of d.topMerchants; track m.merchantId; let i = $index) {
                  <div class="rank-item">
                    <span class="rank-num" [class.gold]="i === 0" [class.silver]="i === 1" [class.bronze]="i === 2">{{ i + 1 }}</span>
                    <div class="rank-info">
                      <strong>{{ m.businessName }}</strong>
                      <small>{{ m.count | smartNumber }} {{ 'reports.transactions' | translate }}</small>
                    </div>
                    <span class="rank-amount">{{ m.amount | smartCurrency }}</span>
                  </div>
                }
              </div>
            } @else {
              <div class="empty-chart">{{ 'reports.noData' | translate }}</div>
            }
          </mat-card>
        </div>
      </section>
    }
  `,
  styles: [`
    :host { display: block; }
    .loading-state { display: grid; place-items: center; padding: 120px 0; }
    .reports-page { display: flex; flex-direction: column; gap: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; }
    .page-header h1 { margin: 0; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
    .page-header p { margin: 4px 0 0; color: #64748b; font-size: 0.85rem; }
    .period-select { min-width: 160px; }

    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .summary-card { display: flex; align-items: center; gap: 14px; padding: 20px; background: white; border-radius: 16px; border: 1px solid #e2e8f0; }
    .summary-icon { width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; flex-shrink: 0; }
    .summary-icon mat-icon { color: white; font-size: 22px; width: 22px; height: 22px; }
    .summary-icon.blue { background: linear-gradient(135deg, #3b82f6, #2563eb); }
    .summary-icon.green { background: linear-gradient(135deg, #10b981, #059669); }
    .summary-icon.emerald { background: linear-gradient(135deg, #00c9a7, #0d9488); }
    .summary-icon.purple { background: linear-gradient(135deg, #8b5cf6, #7c3aed); }
    .summary-value { display: block; font-size: 1.2rem; font-weight: 800; color: #0f172a; }
    .summary-label { font-size: 0.72rem; font-weight: 600; color: #64748b; }

    .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .chart-card { padding: 24px; border-radius: 18px; border: 1px solid #e2e8f0; }
    .chart-card.wide { grid-column: 1 / -1; }
    .chart-card h3 { margin: 0 0 18px; font-size: 1rem; font-weight: 700; color: #0f172a; }
    .empty-chart { text-align: center; color: #94a3b8; padding: 40px 0; font-size: 0.85rem; }

    .status-bars { display: flex; flex-direction: column; gap: 10px; }
    .status-bar-row { display: grid; grid-template-columns: 80px 1fr 60px 100px; align-items: center; gap: 10px; }
    .status-label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .bar-track { height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 4px; transition: width 0.6s ease; }
    .bar-success, .bar-verified { background: #22c55e; }
    .bar-failed, .bar-cancelled, .bar-canceled { background: #ef4444; }
    .bar-pending, .bar-created { background: #f59e0b; }
    .status-count { font-size: 0.82rem; font-weight: 600; color: #0f172a; text-align: end; }
    .status-amount { font-size: 0.78rem; color: #64748b; text-align: end; }

    .gateway-bars { display: flex; flex-direction: column; gap: 10px; }
    .gateway-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; border-radius: 12px; background: #f8fafc; }
    .gateway-info strong { display: block; font-size: 0.85rem; color: #0f172a; }
    .gateway-info small { color: #94a3b8; font-size: 0.72rem; }
    .gateway-stats { display: flex; align-items: center; gap: 14px; }
    .gateway-rate { font-size: 0.85rem; font-weight: 700; }
    .gateway-rate.good { color: #16a34a; }
    .gateway-rate.warn { color: #f59e0b; }
    .gateway-rate.bad { color: #ef4444; }
    .gateway-amount { font-size: 0.82rem; color: #475569; }

    .trend-chart { display: flex; align-items: flex-end; gap: 6px; height: 160px; padding-top: 10px; }
    .trend-bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end; }
    .trend-bar { width: 100%; min-height: 4px; border-radius: 4px 4px 0 0; background: linear-gradient(180deg, #00a86b, #86efac); transition: height 0.4s ease; }
    .trend-label { font-size: 0.6rem; color: #94a3b8; writing-mode: vertical-rl; transform: rotate(180deg); max-height: 50px; overflow: hidden; }

    .merchant-ranking { display: flex; flex-direction: column; gap: 8px; }
    .rank-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; }
    .rank-item:nth-child(odd) { background: #f8fafc; }
    .rank-num { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; font-size: 0.78rem; font-weight: 700; background: #e2e8f0; color: #475569; flex-shrink: 0; }
    .rank-num.gold { background: #fef3c7; color: #92400e; }
    .rank-num.silver { background: #f1f5f9; color: #334155; }
    .rank-num.bronze { background: #fed7aa; color: #9a3412; }
    .rank-info { flex: 1; }
    .rank-info strong { display: block; font-size: 0.85rem; color: #0f172a; }
    .rank-info small { color: #94a3b8; font-size: 0.72rem; }
    .rank-amount { font-size: 0.85rem; font-weight: 700; color: #00a86b; }

    @media (max-width: 1100px) { .summary-grid { grid-template-columns: repeat(2, 1fr); } .charts-grid { grid-template-columns: 1fr; } .chart-card.wide { grid-column: auto; } }
    @media (max-width: 600px) { .summary-grid { grid-template-columns: 1fr; } .page-header { flex-direction: column; align-items: flex-start; gap: 12px; } }
  `]
})
export class Reports implements OnInit {
  private readonly http = inject(HttpClient);
  readonly loading = signal(true);
  readonly data = signal<ReportData | null>(null);
  period = 'month';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.http.get<{ data: ReportData }>('/api/v1/admin/reports', { params: { period: this.period } }).subscribe({
      next: (res) => { this.data.set(res.data); this.loading.set(false); },
      error: () => { this.loading.set(false); },
    });
  }

  maxDailyAmount(): number {
    const trend = this.data()?.dailyTrend ?? [];
    return Math.max(...trend.map(d => d.amount), 1);
  }

  barWidth(count: number, total: number): number {
    return total > 0 ? Math.max(2, (count / total) * 100) : 0;
  }

  trendHeight(amount: number, max: number): number {
    return max > 0 ? Math.max(4, (amount / max) * 100) : 0;
  }
}
