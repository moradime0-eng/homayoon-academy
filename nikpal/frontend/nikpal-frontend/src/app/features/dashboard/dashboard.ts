import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartCurrencyPipe, SmartDatePipe, SmartNumberPipe } from '../../shared/pipes/smart-date.pipe';

interface DashboardData {
  merchants: { total: number; active: number };
  today: { transactions: number; successful: number; failed: number; amount: number };
  month: { amount: number };
  recentTransactions: any[];
  recentMerchants: any[];
  gateways: any[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe, SmartCurrencyPipe, SmartDatePipe, SmartNumberPipe],
  template: `
    @if (loading()) {
      <div class="loading-state"><mat-spinner diameter="40"></mat-spinner></div>
    } @else if (data(); as d) {
      <section class="dashboard">
        <div class="hero">
          <div class="hero-bg"></div>
          <div class="hero-content">
            <div class="hero-text">
              <p class="hero-eyebrow">{{ 'dashboard.eyebrow' | translate }}</p>
              <h1>{{ 'dashboard.welcome' | translate }}</h1>
              <p class="hero-sub">{{ 'dashboard.subtitle' | translate }}</p>
            </div>
            <div class="hero-stats">
              <div class="hero-stat">
                <span class="hero-stat-value">{{ d.today.transactions | smartNumber }}</span>
                <span class="hero-stat-label">{{ 'dashboard.todayTransactions' | translate }}</span>
              </div>
              <div class="hero-stat">
                <span class="hero-stat-value">{{ d.today.amount | smartCurrency }}</span>
                <span class="hero-stat-label">{{ 'dashboard.todayAmount' | translate }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card" routerLink="/admin/merchants">
            <div class="stat-icon merchants"><mat-icon>storefront</mat-icon></div>
            <div class="stat-body">
              <span class="stat-value">{{ d.merchants.total | smartNumber }}</span>
              <span class="stat-label">{{ 'dashboard.totalMerchants' | translate }}</span>
              <span class="stat-sub">{{ 'dashboard.activeMerchants' | translate }}: {{ d.merchants.active | smartNumber }}</span>
            </div>
          </div>
          <div class="stat-card" routerLink="/admin/transactions">
            <div class="stat-icon transactions"><mat-icon>payments</mat-icon></div>
            <div class="stat-body">
              <span class="stat-value">{{ d.today.successful | smartNumber }}</span>
              <span class="stat-label">{{ 'dashboard.successfulToday' | translate }}</span>
              <span class="stat-sub error">{{ 'dashboard.failedToday' | translate }}: {{ d.today.failed | smartNumber }}</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon month"><mat-icon>calendar_month</mat-icon></div>
            <div class="stat-body">
              <span class="stat-value">{{ d.month.amount | smartCurrency }}</span>
              <span class="stat-label">{{ 'dashboard.monthRevenue' | translate }}</span>
              <span class="stat-sub">{{ 'dashboard.thisMonth' | translate }}</span>
            </div>
          </div>
          <div class="stat-card" routerLink="/admin/gateways">
            <div class="stat-icon gateways"><mat-icon>lan</mat-icon></div>
            <div class="stat-body">
              <span class="stat-value">{{ d.gateways.length }}</span>
              <span class="stat-label">{{ 'dashboard.gateways' | translate }}</span>
              <span class="stat-sub">{{ 'dashboard.activeGateways' | translate }}</span>
            </div>
          </div>
        </div>

        <div class="main-grid">
          <mat-card class="content-card">
            <div class="card-header">
              <div><h3>{{ 'dashboard.recentTransactions' | translate }}</h3><p>{{ 'dashboard.recentTransactionsSub' | translate }}</p></div>
              <a mat-stroked-button routerLink="/admin/transactions">{{ 'dashboard.viewAll' | translate }}</a>
            </div>
            @if (d.recentTransactions.length > 0) {
              <table class="data-table">
                <thead><tr><th>{{ 'dashboard.paymentId' | translate }}</th><th>{{ 'dashboard.merchant' | translate }}</th><th>{{ 'dashboard.amount' | translate }}</th><th>{{ 'dashboard.status' | translate }}</th><th>{{ 'dashboard.date' | translate }}</th></tr></thead>
                <tbody>
                  @for (tx of d.recentTransactions; track tx._id) {
                    <tr>
                      <td class="mono">{{ tx.authority }}</td>
                      <td>{{ tx.merchantId }}</td>
                      <td class="amount">{{ tx.amount | smartCurrency }}</td>
                      <td><span class="badge" [ngClass]="'badge-' + tx.status.toLowerCase()">{{ 'payment.status.' + tx.status | translate }}</span></td>
                      <td>{{ tx.createdAt | smartDate:'medium' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            } @else {
              <div class="empty-state"><mat-icon>receipt_long</mat-icon><p>{{ 'dashboard.noTransactions' | translate }}</p></div>
            }
          </mat-card>

          <div class="sidebar-grid">
            <mat-card class="content-card">
              <div class="card-header">
                <div><h3>{{ 'dashboard.recentMerchants' | translate }}</h3></div>
                <a mat-stroked-button routerLink="/admin/merchants/new">{{ 'dashboard.newMerchant' | translate }}</a>
              </div>
              @if (d.recentMerchants.length > 0) {
                <div class="merchant-list">
                  @for (m of d.recentMerchants; track m._id) {
                    <a class="merchant-item" [routerLink]="['/admin/merchants', m._id]">
                      <div class="merchant-avatar" [style.background]="avatarColor(m.businessName)">{{ m.businessName.charAt(0) }}</div>
                      <div class="merchant-info"><strong>{{ m.businessName }}</strong><small>{{ m.code }}</small></div>
                      <span class="badge" [ngClass]="'badge-' + m.status">{{ 'merchant.status.' + m.status | translate }}</span>
                    </a>
                  }
                </div>
              } @else {
                <div class="empty-state"><mat-icon>storefront</mat-icon><p>{{ 'dashboard.noMerchants' | translate }}</p></div>
              }
            </mat-card>

            <mat-card class="content-card">
              <div class="card-header">
                <div><h3>{{ 'dashboard.gateways' | translate }}</h3></div>
                <a mat-stroked-button routerLink="/admin/gateways">{{ 'dashboard.manage' | translate }}</a>
              </div>
              @if (d.gateways.length > 0) {
                <div class="gateway-list">
                  @for (g of d.gateways; track g._id) {
                    <div class="gateway-item">
                      <div class="gateway-dot" [ngClass]="'dot-' + g.status"></div>
                      <div class="gateway-info"><strong>{{ g.displayName || g.name }}</strong><small>{{ g.providerCode }} · {{ g.environment }}</small></div>
                      <span class="badge" [ngClass]="'badge-' + g.status">{{ 'gateway.status.' + g.status | translate }}</span>
                    </div>
                  }
                </div>
              } @else {
                <div class="empty-state"><mat-icon>lan</mat-icon><p>{{ 'dashboard.noGateways' | translate }}</p></div>
              }
            </mat-card>
          </div>
        </div>
      </section>
    }
  `,
  styles: [`
    :host { display: block; }
    .loading-state { display: grid; place-items: center; padding: 120px 0; }
    .dashboard { display: flex; flex-direction: column; gap: 24px; }
    .hero { position: relative; border-radius: 22px; overflow: hidden; }
    .hero-bg { position: absolute; inset: 0; background: linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%); }
    .hero-bg::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 85% 30%, rgba(0,168,107,0.18) 0%, transparent 50%); }
    .hero-content { position: relative; display: flex; justify-content: space-between; align-items: center; gap: 32px; padding: 36px; }
    .hero-eyebrow { margin: 0; font-size: 0.75rem; font-weight: 600; color: rgba(255,255,255,0.45); text-transform: uppercase; letter-spacing: 0.08em; }
    .hero-text h1 { margin: 8px 0; color: white; font-size: 1.6rem; font-weight: 800; }
    .hero-sub { margin: 0; color: rgba(255,255,255,0.55); font-size: 0.88rem; }
    .hero-stats { display: flex; gap: 24px; }
    .hero-stat { text-align: center; }
    .hero-stat-value { display: block; font-size: 1.4rem; font-weight: 800; color: #00c9a7; }
    .hero-stat-label { font-size: 0.72rem; color: rgba(255,255,255,0.5); }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .stat-card { display: flex; align-items: center; gap: 16px; padding: 20px; background: white; border-radius: 16px; border: 1px solid #e2e8f0; cursor: pointer; transition: all 0.2s; text-decoration: none; color: inherit; }
    .stat-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.06); transform: translateY(-2px); }
    .stat-icon { width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; flex-shrink: 0; }
    .stat-icon mat-icon { color: white; font-size: 22px; width: 22px; height: 22px; }
    .stat-icon.merchants { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
    .stat-icon.transactions { background: linear-gradient(135deg, #10b981, #059669); }
    .stat-icon.month { background: linear-gradient(135deg, #f59e0b, #f97316); }
    .stat-icon.gateways { background: linear-gradient(135deg, #06b6d4, #0284c7); }
    .stat-body { display: flex; flex-direction: column; }
    .stat-value { font-size: 1.3rem; font-weight: 800; color: #0f172a; }
    .stat-label { font-size: 0.75rem; font-weight: 600; color: #64748b; margin-top: 2px; }
    .stat-sub { font-size: 0.72rem; color: #94a3b8; margin-top: 2px; }
    .stat-sub.error { color: #ef4444; }
    .main-grid { display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; }
    .sidebar-grid { display: flex; flex-direction: column; gap: 20px; }
    .content-card { padding: 24px; border-radius: 18px; border: 1px solid #e2e8f0; }
    .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .card-header h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
    .card-header p { margin: 2px 0 0; font-size: 0.78rem; color: #94a3b8; }
    .card-header a { border-radius: 10px; font-size: 0.78rem; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table th { text-align: start; padding: 10px 12px; font-size: 0.72rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #f1f5f9; }
    .data-table td { padding: 12px; font-size: 0.85rem; border-bottom: 1px solid #f8fafc; }
    .mono { font-family: monospace; font-size: 0.8rem; direction: ltr; }
    .amount { font-weight: 700; color: #00a86b; }
    .badge { display: inline-flex; padding: 3px 10px; border-radius: 999px; font-size: 0.68rem; font-weight: 700; }
    .badge-success, .badge-verified, .badge-active, .badge-online, .badge-settled { background: #dcfce7; color: #166534; }
    .badge-failed, .badge-cancelled, .badge-canceled, .badge-rejected, .badge-offline, .badge-request_failed, .badge-verify_failed, .badge-callback_failed, .badge-expired, .badge-unknown { background: #fee2e2; color: #991b1b; }
    .badge-pending, .badge-kyc_pending, .badge-maintenance, .badge-degraded, .badge-created, .badge-payment_requested, .badge-redirected_to_bank, .badge-callback_received, .badge-verifying, .badge-settling, .badge-preparing { background: #fef3c7; color: #92400e; }
    .badge-suspended, .badge-archived { background: #e2e8f0; color: #334155; }
    .merchant-list { display: flex; flex-direction: column; gap: 8px; }
    .merchant-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; text-decoration: none; color: inherit; transition: background 0.2s; }
    .merchant-item:hover { background: #f8fafc; }
    .merchant-avatar { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; color: white; font-weight: 700; font-size: 0.85rem; flex-shrink: 0; }
    .merchant-info { flex: 1; min-width: 0; }
    .merchant-info strong { display: block; font-size: 0.85rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .merchant-info small { color: #94a3b8; font-size: 0.72rem; font-family: monospace; }
    .gateway-list { display: flex; flex-direction: column; gap: 8px; }
    .gateway-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; }
    .gateway-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .dot-online { background: #22c55e; box-shadow: 0 0 0 4px rgba(34,197,94,0.15); }
    .dot-offline { background: #ef4444; box-shadow: 0 0 0 4px rgba(239,68,68,0.15); }
    .dot-maintenance, .dot-degraded { background: #f59e0b; box-shadow: 0 0 0 4px rgba(245,158,11,0.15); }
    .gateway-info { flex: 1; }
    .gateway-info strong { display: block; font-size: 0.85rem; color: #0f172a; }
    .gateway-info small { color: #94a3b8; font-size: 0.72rem; }
    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px 0; color: #94a3b8; }
    .empty-state mat-icon { font-size: 32px; width: 32px; height: 32px; }
    .empty-state p { margin: 0; font-size: 0.85rem; }
    @media (max-width: 1100px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } .main-grid { grid-template-columns: 1fr; } }
    @media (max-width: 600px) { .stats-grid { grid-template-columns: 1fr; } .hero-content { flex-direction: column; text-align: center; } .hero-stats { justify-content: center; } }
  `]
})
export class Dashboard implements OnInit {
  private readonly http = inject(HttpClient);
  readonly loading = signal(true);
  readonly data = signal<DashboardData | null>(null);

  ngOnInit(): void {
    this.http.get<{ data: DashboardData }>('/api/v1/admin/dashboard').subscribe({
      next: (res) => { this.data.set(res.data); this.loading.set(false); },
      error: () => { this.loading.set(false); },
    });
  }

  avatarColor(name: string): string {
    const colors = ['#6366f1', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#10b981'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }
}
