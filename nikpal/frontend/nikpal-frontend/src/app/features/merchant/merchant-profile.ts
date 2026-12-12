import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartDatePipe } from '../../shared/pipes/smart-date.pipe';

interface MerchantProfileData {
  _id: string;
  merchantId: string;
  code: string;
  businessName: string;
  legalName: string;
  ownerFullName: string;
  nationalId: string;
  registrationNumber: string;
  economicCode?: string;
  contactPerson: string;
  mobile: string;
  email: string;
  website?: string;
  description?: string;
  status: string;
  riskLevel: string;
  isSandboxEnabled: boolean;
  isActive: boolean;
  apiKey?: string;
  apiKeyActive: boolean;
  apiKeyCreatedAt?: string;
  apiKeyLastUsedAt?: string;
  apiKeyCount: number;
  webhookCount: number;
  tags: string[];
  feeProfile?: string;
  settlementProfile?: string;
  settlementIban?: string;
  settlementBankName?: string;
  settlementAccountHolder?: string;
  defaultGatewayId?: string;
  defaultTerminalId?: string;
  createdAt: string;
  updatedAt?: string;
}

@Component({
  selector: 'app-merchant-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, MatCardModule, MatChipsModule, MatIconModule, MatDividerModule, MatFormFieldModule, MatInputModule, MatButtonModule, TranslatePipe, SmartDatePipe],
  template: `
    @if (loading()) {
      <div class="loading-state">
        <mat-icon class="spin">sync</mat-icon>
        <p>{{ 'merchant.profile.loading' | translate }}</p>
      </div>
    } @else if (merchant(); as m) {
      <section class="profile-page">
        <!-- Header -->
        <div class="profile-header">
          <div class="avatar" [style.background]="avatarColor(m.businessName)">
            {{ m.businessName.charAt(0).toUpperCase() }}
          </div>
          <div class="header-info">
            <h1>{{ m.businessName }}</h1>
            <p class="merchant-code">{{ m.code }}</p>
            <div class="header-badges">
              <span class="badge" [ngClass]="'badge-' + m.status">{{ 'merchant.status.' + m.status | translate }}</span>
              <span class="badge badge-risk" [ngClass]="'risk-' + m.riskLevel">{{ 'merchant.risk.' + m.riskLevel | translate }}</span>
            </div>
          </div>
        </div>

        <div class="profile-grid">
          <!-- Business Info -->
          <mat-card class="info-card">
            <div class="card-header">
              <mat-icon>business</mat-icon>
              <h3>{{ 'merchant.profile.businessInfo' | translate }}</h3>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <label>{{ 'merchant.profile.businessName' | translate }}</label>
                <span>{{ m.businessName }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.legalName' | translate }}</label>
                <span>{{ m.legalName }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.registrationNumber' | translate }}</label>
                <span class="mono">{{ m.registrationNumber }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.economicCode' | translate }}</label>
                <span class="mono">{{ m.economicCode || '—' }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.nationalId' | translate }}</label>
                <span class="mono">{{ m.nationalId }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.website' | translate }}</label>
                @if (m.website) {
                  <a [href]="m.website" target="_blank" class="link">{{ m.website }}</a>
                } @else {
                  <span>—</span>
                }
              </div>
              @if (m.description) {
                <div class="info-item full-width">
                  <label>{{ 'merchant.profile.description' | translate }}</label>
                  <span>{{ m.description }}</span>
                </div>
              }
            </div>
          </mat-card>

          <!-- Owner & Contact -->
          <mat-card class="info-card">
            <div class="card-header">
              <mat-icon>person</mat-icon>
              <h3>{{ 'merchant.profile.ownerContact' | translate }}</h3>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <label>{{ 'merchant.profile.ownerFullName' | translate }}</label>
                <span>{{ m.ownerFullName }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.contactPerson' | translate }}</label>
                <span>{{ m.contactPerson }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.mobile' | translate }}</label>
                <span class="mono ltr">{{ m.mobile }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.email' | translate }}</label>
                <span class="ltr">{{ m.email }}</span>
              </div>
            </div>
          </mat-card>

          <!-- Account Status -->
          <mat-card class="info-card">
            <div class="card-header">
              <mat-icon>shield</mat-icon>
              <h3>{{ 'merchant.profile.accountStatus' | translate }}</h3>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <label>{{ 'merchant.profile.status' | translate }}</label>
                <span class="badge badge-sm" [ngClass]="'badge-' + m.status">{{ 'merchant.status.' + m.status | translate }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.riskLevel' | translate }}</label>
                <span class="badge badge-sm" [ngClass]="'risk-' + m.riskLevel">{{ 'merchant.risk.' + m.riskLevel | translate }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.sandbox' | translate }}</label>
                <span>{{ m.isSandboxEnabled ? ('common.yes' | translate) : ('common.no' | translate) }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.registeredAt' | translate }}</label>
                <span>{{ m.createdAt | smartDate:'medium' }}</span>
              </div>
            </div>
          </mat-card>

          <!-- API Access -->
          <mat-card class="info-card full-width">
            <div class="card-header">
              <mat-icon>vpn_key</mat-icon>
              <h3>{{ 'merchant.profile.apiAccess' | translate }}</h3>
            </div>

            @if (newApiSecret()) {
              <div class="secret-reveal">
                <div class="secret-warning">
                  <mat-icon>warning</mat-icon>
                  <span>{{ 'merchant.profile.secretWarning' | translate }}</span>
                </div>
                <div class="secret-row">
                  <label>{{ 'merchant.profile.apiKey' | translate }}</label>
                  <code class="secret-value">{{ newApiKey() }}</code>
                  <button mat-icon-button (click)="copyToClipboard(newApiKey()!)" [attr.aria-label]="'common.copy' | translate">
                    <mat-icon>content_copy</mat-icon>
                  </button>
                </div>
                <div class="secret-row">
                  <label>{{ 'merchant.profile.apiSecret' | translate }}</label>
                  <code class="secret-value">{{ newApiSecret() }}</code>
                  <button mat-icon-button (click)="copyToClipboard(newApiSecret()!)" [attr.aria-label]="'common.copy' | translate">
                    <mat-icon>content_copy</mat-icon>
                  </button>
                </div>
              </div>
            }

            <div class="info-grid">
              <div class="info-item">
                <label>{{ 'merchant.profile.apiKey' | translate }}</label>
                <span class="mono ltr">{{ m.apiKey || '—' }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.apiKeyStatus' | translate }}</label>
                <span class="badge badge-sm" [ngClass]="m.apiKeyActive ? 'badge-active' : 'badge-inactive'">
                  {{ m.apiKeyActive ? ('merchant.profile.active' | translate) : ('merchant.profile.inactive' | translate) }}
                </span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.apiKeyCreated' | translate }}</label>
                <span>{{ m.apiKeyCreatedAt ? (m.apiKeyCreatedAt | smartDate:'medium') : '—' }}</span>
              </div>
              <div class="info-item">
                <label>{{ 'merchant.profile.apiKeyLastUsed' | translate }}</label>
                <span>{{ m.apiKeyLastUsedAt ? (m.apiKeyLastUsedAt | smartDate:'medium') : '—' }}</span>
              </div>
            </div>

            <div class="api-actions">
              @if (!m.apiKey) {
                <button mat-flat-button color="primary" (click)="generateApiCredentials()" [disabled]="generating()">
                  <mat-icon>vpn_key</mat-icon>
                  {{ 'merchant.profile.generateKey' | translate }}
                </button>
              } @else {
                <button mat-stroked-button color="warn" (click)="regenerateApiCredentials()" [disabled]="generating()">
                  <mat-icon>refresh</mat-icon>
                  {{ 'merchant.profile.regenerateKey' | translate }}
                </button>
              }
            </div>
          </mat-card>

          <!-- Settlement Account -->
          <mat-card class="info-card full-width">
            <div class="card-header">
              <mat-icon>account_balance</mat-icon>
              <h3>{{ 'merchant.profile.settlementAccount' | translate }}</h3>
            </div>

            @if (editingSettlement()) {
              <div class="settlement-form">
                <mat-form-field appearance="outline" class="full-width">
                  <mat-label>{{ 'merchant.profile.iban' | translate }}</mat-label>
                  <input matInput [(ngModel)]="settlementIban" placeholder="IR00 0000 0000 0000 0000 0000 00" dir="ltr" />
                </mat-form-field>
                <div class="form-row-2">
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'merchant.profile.bankName' | translate }}</mat-label>
                    <input matInput [(ngModel)]="settlementBankName" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'merchant.profile.accountHolder' | translate }}</mat-label>
                    <input matInput [(ngModel)]="settlementAccountHolder" />
                  </mat-form-field>
                </div>
                <div class="form-actions-row">
                  <button mat-flat-button color="primary" (click)="saveSettlementAccount()" [disabled]="savingSettlement()">
                    {{ savingSettlement() ? ('common.saving' | translate) : ('common.save' | translate) }}
                  </button>
                  <button mat-stroked-button type="button" (click)="editingSettlement.set(false)">
                    {{ 'common.cancel' | translate }}
                  </button>
                </div>
              </div>
            } @else {
              <div class="info-grid">
                <div class="info-item full-width">
                  <label>{{ 'merchant.profile.iban' | translate }}</label>
                  <span class="mono ltr">{{ settlementIban || '—' }}</span>
                </div>
                <div class="info-item">
                  <label>{{ 'merchant.profile.bankName' | translate }}</label>
                  <span>{{ settlementBankName || '—' }}</span>
                </div>
                <div class="info-item">
                  <label>{{ 'merchant.profile.accountHolder' | translate }}</label>
                  <span>{{ settlementAccountHolder || '—' }}</span>
                </div>
              </div>
              <div class="api-actions">
                <button mat-stroked-button color="primary" (click)="editingSettlement.set(true)">
                  <mat-icon>edit</mat-icon>
                  {{ settlementIban ? ('common.edit' | translate) : ('merchant.profile.addSettlement' | translate) }}
                </button>
              </div>
            }
          </mat-card>

          <!-- Tags -->
          @if (m.tags?.length) {
            <mat-card class="info-card full-width">
              <div class="card-header">
                <mat-icon>label</mat-icon>
                <h3>{{ 'merchant.profile.tags' | translate }}</h3>
              </div>
              <div class="tags-list">
                @for (tag of m.tags; track tag) {
                  <span class="tag-chip">{{ tag }}</span>
                }
              </div>
            </mat-card>
          }
        </div>
      </section>
    }
  `,
  styles: [`
    :host { display: block; }
    .loading-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 80px 0; color: #64748b; }
    .spin { animation: spin 1.2s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .profile-page { display: flex; flex-direction: column; gap: 24px; max-width: 1100px; }

    .profile-header { display: flex; align-items: center; gap: 20px; padding: 28px 32px; background: white; border-radius: 20px; border: 1px solid #e2e8f0; }
    .avatar {
      width: 72px; height: 72px; border-radius: 20px; display: grid; place-items: center;
      color: white; font-weight: 900; font-size: 2rem; flex-shrink: 0;
    }
    .header-info h1 { margin: 0; font-size: 1.6rem; font-weight: 800; color: #0f172a; }
    .merchant-code { margin: 4px 0 10px; color: #64748b; font-family: monospace; font-size: 0.85rem; }
    .header-badges { display: flex; gap: 8px; flex-wrap: wrap; }

    .profile-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
    .full-width { grid-column: 1 / -1; }

    .info-card { padding: 24px; border-radius: 18px; border: 1px solid #e2e8f0; }
    .card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 20px; }
    .card-header mat-icon { color: #00a86b; font-size: 22px; width: 22px; height: 22px; }
    .card-header h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }

    .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 18px; }
    .info-item { display: flex; flex-direction: column; gap: 4px; }
    .info-item.full-width { grid-column: 1 / -1; }
    .info-item label { font-size: 0.72rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; }
    .info-item span, .info-item a { font-size: 0.9rem; color: #0f172a; font-weight: 500; }

    .mono { font-family: monospace; }
    .ltr { direction: ltr; text-align: left; }
    .link { color: #0284c7; text-decoration: none; }
    .link:hover { text-decoration: underline; }

    .badge { display: inline-flex; padding: 4px 12px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
    .badge-sm { padding: 3px 10px; }
    .badge-active { background: #dcfce7; color: #166534; }
    .badge-inactive { background: #fee2e2; color: #991b1b; }
    .badge-active { background: #dcfce7; color: #166534; }
    .badge-pending, .badge-kyc_pending { background: #fef3c7; color: #92400e; }
    .badge-suspended, .badge-rejected { background: #fee2e2; color: #991b1b; }
    .badge-archived { background: #e2e8f0; color: #334155; }
    .risk-low { background: #dcfce7; color: #166534; }
    .risk-medium { background: #fef3c7; color: #92400e; }
    .risk-high { background: #fee2e2; color: #991b1b; }
    .risk-critical { background: #fecaca; color: #7f1d1d; }

    .tags-list { display: flex; flex-wrap: wrap; gap: 8px; }
    .tag-chip { padding: 6px 14px; border-radius: 999px; background: #f1f5f9; color: #334155; font-size: 0.82rem; font-weight: 500; }

    .secret-reveal { background: #fef3c7; border: 1px solid #fbbf24; border-radius: 12px; padding: 16px; margin-bottom: 20px; }
    .secret-warning { display: flex; align-items: center; gap: 8px; color: #92400e; margin-bottom: 14px; font-size: 0.85rem; font-weight: 600; }
    .secret-warning mat-icon { color: #f59e0b; font-size: 20px; width: 20px; height: 20px; }
    .secret-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
    .secret-row label { font-size: 0.75rem; font-weight: 600; color: #78350f; min-width: 80px; }
    .secret-value { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; font-family: monospace; font-size: 0.82rem; word-break: break-all; flex: 1; direction: ltr; color: #78350f; }
    .secret-row button { flex-shrink: 0; }

    .api-actions { margin-top: 16px; display: flex; gap: 12px; }
    .api-actions button { border-radius: 12px; }

    .settlement-form { display: flex; flex-direction: column; gap: 12px; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-actions-row { display: flex; gap: 10px; margin-top: 4px; }
    .form-actions-row button { border-radius: 12px; }

    @media (max-width: 768px) {
      .profile-grid { grid-template-columns: 1fr; }
      .info-grid { grid-template-columns: 1fr; }
      .profile-header { flex-direction: column; text-align: center; }
    }
  `]
})
export class MerchantProfile implements OnInit {
  private readonly http = inject(HttpClient);
  readonly merchant = signal<MerchantProfileData | null>(null);
  readonly loading = signal(true);
  readonly generating = signal(false);
  readonly newApiKey = signal<string | null>(null);
  readonly newApiSecret = signal<string | null>(null);

  readonly editingSettlement = signal(false);
  readonly savingSettlement = signal(false);
  settlementIban = '';
  settlementBankName = '';
  settlementAccountHolder = '';

  ngOnInit(): void {
    this.http.get<{ data: { merchant: MerchantProfileData } }>('/api/v1/merchant/profile').subscribe({
      next: (res) => {
        this.merchant.set(res.data.merchant);
        this.settlementIban = res.data.merchant.settlementIban || '';
        this.settlementBankName = res.data.merchant.settlementBankName || '';
        this.settlementAccountHolder = res.data.merchant.settlementAccountHolder || '';
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); },
    });
  }

  saveSettlementAccount(): void {
    this.savingSettlement.set(true);
    this.http.put<{ data: { settlementIban: string; settlementBankName: string; settlementAccountHolder: string } }>('/api/v1/merchant/settlement-account', {
      settlementIban: this.settlementIban,
      settlementBankName: this.settlementBankName,
      settlementAccountHolder: this.settlementAccountHolder,
    }).subscribe({
      next: (res) => {
        this.settlementIban = res.data.settlementIban;
        this.settlementBankName = res.data.settlementBankName;
        this.settlementAccountHolder = res.data.settlementAccountHolder;
        this.editingSettlement.set(false);
        this.savingSettlement.set(false);
      },
      error: () => { this.savingSettlement.set(false); },
    });
  }

  generateApiCredentials(): void {
    this.generating.set(true);
    this.http.post<{ data: { merchant: MerchantProfileData; apiSecret: string } }>('/api/v1/merchant/api-credentials', {}).subscribe({
      next: (res) => {
        this.merchant.set(res.data.merchant);
        this.newApiKey.set(res.data.merchant.apiKey ?? null);
        this.newApiSecret.set(res.data.apiSecret);
        this.generating.set(false);
      },
      error: () => { this.generating.set(false); },
    });
  }

  regenerateApiCredentials(): void {
    this.generating.set(true);
    this.http.post<{ data: { merchant: MerchantProfileData; apiSecret: string } }>('/api/v1/merchant/api-credentials', { confirmRegenerate: true }).subscribe({
      next: (res) => {
        this.merchant.set(res.data.merchant);
        this.newApiKey.set(res.data.merchant.apiKey ?? null);
        this.newApiSecret.set(res.data.apiSecret);
        this.generating.set(false);
      },
      error: () => { this.generating.set(false); },
    });
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text);
  }

  avatarColor(name: string): string {
    const colors = ['#00a86b', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }
}