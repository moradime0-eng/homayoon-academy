import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil, finalize } from 'rxjs';

import { MerchantAccountDto, MerchantApiService, MerchantDto, TimelineEntry, MerchantNote } from '../merchant-api.service';
import { MerchantStatusChip } from '../components/merchant-status-chip';
import { MerchantRiskChip } from '../components/merchant-risk-chip';
import { MerchantSkeleton } from '../components/merchant-skeleton';
import { MerchantConfirmDialog } from '../components/merchant-confirm-dialog';
import { MerchantApiCredentialsDialog } from '../components/merchant-api-credentials-dialog';

@Component({
  selector: 'app-merchant-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, RouterLink, TranslatePipe,
    MatButtonModule, MatCardModule, MatChipsModule, MatFormFieldModule, MatIconModule, MatInputModule,
    MatMenuModule, MatSnackBarModule, MatTabsModule, MatTooltipModule, MatDialogModule, MatProgressSpinnerModule,
    MerchantStatusChip, MerchantRiskChip, MerchantSkeleton
  ],
  template: `
    <section class="page" *ngIf="!loading() && merchant(); else loadingTpl">
      <!-- Header -->
      <header class="detail-header">
        <div class="header-left">
          <button mat-icon-button routerLink="/admin/merchants" [attr.aria-label]="'merchant.details.back' | translate">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="avatar" [style.background]="avatarColor(merchant()!.businessName)">
            {{ merchant()!.businessName.charAt(0).toUpperCase() }}
          </div>
          <div>
            <p class="eyebrow">{{ 'merchant.details.eyebrow' | translate }}</p>
            <h1>{{ merchant()!.businessName }}</h1>
            <p class="code">{{ merchant()!.code }}</p>
          </div>
        </div>
        <div class="header-actions">
          <merchant-status-chip [status]="merchant()!.status" [label]="statusLabel(merchant()!.status)" />
          <merchant-risk-chip [level]="merchant()!.riskLevel" [label]="riskLabel(merchant()!.riskLevel)" />
          <button mat-stroked-button [routerLink]="['/admin/merchants', merchant()!._id, 'edit']">
            <mat-icon>edit</mat-icon> {{ 'merchant.details.edit' | translate }}
          </button>
          <button mat-icon-button [matMenuTriggerFor]="moreMenu" [attr.aria-label]="'common.actions' | translate">
            <mat-icon>more_vert</mat-icon>
          </button>
          <mat-menu #moreMenu="matMenu">
            <button mat-menu-item (click)="toggleStatus()">
              <mat-icon>{{ merchant()!.status === 'active' ? 'block' : 'check_circle' }}</mat-icon>
              {{ merchant()!.status === 'active' ? ('merchant.details.suspend' | translate) : ('merchant.details.activate' | translate) }}
            </button>
            <button mat-menu-item (click)="confirmDelete()">
              <mat-icon color="warn">delete</mat-icon> {{ 'merchant.details.delete' | translate }}
            </button>
          </mat-menu>
        </div>
      </header>

      <!-- Tabs -->
      <mat-card class="tabs-card">
        <nav mat-tab-nav-bar [tabPanel]="tabPanel">
          <a mat-tab-link [active]="activeTab() === 'overview'" (click)="activeTab.set('overview')">{{ 'merchant.details.tabOverview' | translate }}</a>
          <a mat-tab-link [active]="activeTab() === 'terminals'" (click)="activeTab.set('terminals'); loadTerminals()">{{ 'merchant.details.tabTerminals' | translate }}</a>
          <a mat-tab-link [active]="activeTab() === 'timeline'" (click)="activeTab.set('timeline'); loadTimeline()">{{ 'merchant.details.tabTimeline' | translate }}</a>
          <a mat-tab-link [active]="activeTab() === 'notes'" (click)="activeTab.set('notes'); loadNotes()">{{ 'merchant.details.tabNotes' | translate }}</a>
          <a mat-tab-link [active]="activeTab() === 'settings'" (click)="activeTab.set('settings')">{{ 'merchant.details.tabSettings' | translate }}</a>
        </nav>
      </mat-card>

      <mat-tab-nav-panel #tabPanel>
        <!-- Overview Tab -->
        <div class="tab-content" *ngIf="activeTab() === 'overview'">
          <div class="overview-grid">
            <mat-card class="info-card">
              <h3>{{ 'merchant.details.businessInfo' | translate }}</h3>
              <div class="info-grid">
                <div class="info-item"><label>{{ 'merchant.details.legalName' | translate }}</label><span>{{ merchant()!.legalName }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.registrationNumber' | translate }}</label><span>{{ merchant()!.registrationNumber }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.economicCode' | translate }}</label><span>{{ merchant()!.economicCode || '—' }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.website' | translate }}</label><span>{{ merchant()!.website || '—' }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.description' | translate }}</label><span>{{ merchant()!.description || '—' }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.tags' | translate }}</label>
                  <mat-chip-set>
                    <mat-chip *ngFor="let t of merchant()!.tags">{{ t }}</mat-chip>
                  </mat-chip-set>
                </div>
              </div>
            </mat-card>

            <mat-card class="info-card">
              <h3>{{ 'merchant.details.ownerContact' | translate }}</h3>
              <div class="info-grid">
                <div class="info-item"><label>{{ 'merchant.details.ownerFullName' | translate }}</label><span>{{ merchant()!.ownerFullName }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.nationalId' | translate }}</label><span>{{ merchant()!.nationalId }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.contactPerson' | translate }}</label><span>{{ merchant()!.contactPerson }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.mobile' | translate }}</label><span dir="ltr">{{ merchant()!.mobile }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.email' | translate }}</label><span dir="ltr">{{ merchant()!.email }}</span></div>
              </div>
            </mat-card>

            <mat-card class="info-card">
              <h3>{{ 'merchant.details.platform' | translate }}</h3>
              <div class="info-grid">
                <div class="info-item"><label>{{ 'merchant.details.sandbox' | translate }}</label><span>{{ merchant()!.isSandboxEnabled ? ('merchant.details.enabled' | translate) : ('merchant.details.disabled' | translate) }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.isActive' | translate }}</label><span>{{ merchant()!.isActive ? ('merchant.details.yes' | translate) : ('merchant.details.no' | translate) }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.apiKeys' | translate }}</label><span>{{ merchant()!.apiKeyCount }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.webhooks' | translate }}</label><span>{{ merchant()!.webhookCount }}</span></div>
                <div class="info-item"><label>{{ 'merchant.details.created' | translate }}</label><span>{{ merchant()!.createdAt | date:'yyyy/MM/dd HH:mm' }}</span></div>
              </div>
            </mat-card>

            <mat-card class="info-card api-card">
              <div class="card-heading">
                <h3>{{ 'merchant.details.apiAccess' | translate }}</h3>
                <span class="api-status" [class.active]="merchant()!.apiKeyActive">
                  {{ merchant()!.apiKeyActive ? ('merchant.details.enabled' | translate) : ('merchant.details.disabled' | translate) }}
                </span>
              </div>
              <div class="info-grid">
                <div class="info-item"><label>{{ 'merchant.apiCredentials.apiKey' | translate }}</label><span dir="ltr" class="mono">{{ merchant()!.apiKey || '—' }}</span></div>
                <div class="info-item"><label>{{ 'merchant.apiCredentials.createdAt' | translate }}</label><span>{{ merchant()!.apiKeyCreatedAt ? (merchant()!.apiKeyCreatedAt | date:'yyyy/MM/dd HH:mm') : '—' }}</span></div>
                <div class="info-item"><label>{{ 'merchant.apiCredentials.lastUsedAt' | translate }}</label><span>{{ merchant()!.apiKeyLastUsedAt ? (merchant()!.apiKeyLastUsedAt | date:'yyyy/MM/dd HH:mm') : '—' }}</span></div>
              </div>
              <button mat-stroked-button color="primary" class="api-action" (click)="generateApiCredentials()">
                <mat-icon>vpn_key</mat-icon>
                {{ merchant()!.apiKey ? ('merchant.apiCredentials.regenerate' | translate) : ('merchant.apiCredentials.generate' | translate) }}
              </button>
            </mat-card>
          </div>
        </div>

        <!-- Terminals Tab -->
        <div class="tab-content" *ngIf="activeTab() === 'terminals'">
          <mat-card class="info-card">
            <h3>{{ 'merchant.terminals.title' | translate }}</h3>
            <p class="danger-desc">{{ 'merchant.terminals.description' | translate }}</p>

            <div class="routing-mode-toggle">
              <mat-card class="mode-option" [class.active]="terminalRoutingMode() === 'all'" (click)="terminalRoutingMode.set('all')">
                <mat-icon>dns</mat-icon>
                <strong>{{ 'merchant.terminals.modeAll' | translate }}</strong>
                <small>{{ 'merchant.terminals.modeAllDesc' | translate }}</small>
              </mat-card>
              <mat-card class="mode-option" [class.active]="terminalRoutingMode() === 'assigned'" (click)="terminalRoutingMode.set('assigned')">
                <mat-icon>tune</mat-icon>
                <strong>{{ 'merchant.terminals.modeAssigned' | translate }}</strong>
                <small>{{ 'merchant.terminals.modeAssignedDesc' | translate }}</small>
              </mat-card>
            </div>

            @if (terminalRoutingMode() === 'assigned') {
              <div class="terminal-list">
                @if (terminalsLoading()) {
                  <p class="empty-msg">{{ 'common.loading' | translate }}</p>
                } @else if (allTerminals().length === 0) {
                  <p class="empty-msg">{{ 'merchant.terminals.noTerminals' | translate }}</p>
                } @else {
                  @for (t of allTerminals(); track t._id) {
                    <div class="terminal-item" [class.selected]="selectedTerminalIds().has(t._id)" (click)="toggleTerminal(t._id)">
                      <div class="terminal-check">
                        <mat-icon>{{ selectedTerminalIds().has(t._id) ? 'check_box' : 'check_box_outline_blank' }}</mat-icon>
                      </div>
                      <div class="terminal-info">
                        <strong>{{ t.terminalName || t.terminalId || ('merchant.terminals.unnamed' | translate) }}</strong>
                        <small>{{ t.psp }} · {{ t.terminalId }}</small>
                      </div>
                      <span class="terminal-status" [class.active]="t.status === 'active'">
                        {{ t.status === 'active' ? ('merchant.terminals.active' | translate) : t.status }}
                      </span>
                    </div>
                  }
                }
              </div>

              <div class="terminals-actions">
                <button mat-flat-button color="primary" (click)="saveTerminalAssignment()" [disabled]="terminalsSaving()">
                  @if (terminalsSaving()) { <mat-spinner diameter="20"></mat-spinner> }
                  {{ 'merchant.terminals.save' | translate }}
                </button>
              </div>
            }
          </mat-card>
        </div>

        <!-- Timeline Tab -->
        <div class="tab-content" *ngIf="activeTab() === 'timeline'">
          <div class="timeline" *ngIf="timeline().length > 0; else emptyTimeline">
            <div class="tl-item" *ngFor="let e of timeline()">
              <div class="tl-dot"></div>
              <div class="tl-content">
                <strong>{{ e.title }}</strong>
                <span class="tl-meta">{{ e.actor }} &middot; {{ e.at | date:'yyyy/MM/dd HH:mm' }}</span>
              </div>
            </div>
          </div>
          <ng-template #emptyTimeline>
            <merchant-skeleton height="200px" *ngIf="timelineLoading()"></merchant-skeleton>
            <p class="empty-msg" *ngIf="!timelineLoading()">{{ 'merchant.details.emptyTimeline' | translate }}</p>
          </ng-template>
        </div>

        <!-- Notes Tab -->
        <div class="tab-content" *ngIf="activeTab() === 'notes'">
          <div class="notes-list" *ngIf="notes().length > 0; else emptyNotes">
            <mat-card class="note-card" *ngFor="let n of notes()">
              <div class="note-header">
                <strong>{{ n.title }}</strong>
                <span>{{ n.author }} &middot; {{ n.createdAt | date:'yyyy/MM/dd' }}</span>
              </div>
              <p>{{ n.content }}</p>
            </mat-card>
          </div>
          <ng-template #emptyNotes>
            <merchant-skeleton height="200px" *ngIf="notesLoading()"></merchant-skeleton>
            <p class="empty-msg" *ngIf="!notesLoading()">{{ 'merchant.details.emptyNotes' | translate }}</p>
          </ng-template>
        </div>

        <!-- Settings Tab -->
        <div class="tab-content" *ngIf="activeTab() === 'settings'">
          <mat-card class="info-card merchant-account-card">
            <h3>حساب پنل پذیرنده</h3>

            @if (accountLoading()) {
              <p class="empty-msg">در حال بارگذاری حساب پنل...</p>
            } @else if (account(); as accountData) {
              <div class="account-summary">
                <div class="account-row"><label>نام کاربری</label><strong>{{ accountData.username }}</strong></div>
                <div class="account-row"><label>وضعیت</label><strong>{{ accountData.isActive ? 'فعال' : 'غیرفعال' }}</strong></div>
                <div class="account-row"><label>آخرین ورود</label><strong>{{ accountData.lastLogin ? (accountData.lastLogin | date: 'yyyy/MM/dd HH:mm') : 'هیچ‌وقت' }}</strong></div>
              </div>

              <div class="danger-actions account-actions">
                <button mat-stroked-button color="primary" (click)="toggleMerchantAccount()" [disabled]="accountActionBusy">
                  {{ accountData.isActive ? 'غیرفعال‌سازی حساب' : 'فعال‌سازی حساب' }}
                </button>
              </div>

              <div class="password-form">
                <mat-form-field appearance="outline">
                  <mat-label>رمز عبور جدید</mat-label>
                  <input matInput type="password" [(ngModel)]="merchantAccountPassword" name="merchantAccountPassword" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>تأیید رمز عبور</mat-label>
                  <input matInput type="password" [(ngModel)]="merchantAccountConfirmPassword" name="merchantAccountConfirmPassword" />
                </mat-form-field>

                <button mat-flat-button color="primary" (click)="changeMerchantAccountPassword()" [disabled]="accountActionBusy || !merchantAccountPassword || !merchantAccountConfirmPassword">
                  تغییر رمز عبور
                </button>
              </div>
            } @else {
              <div class="password-form">
                <mat-form-field appearance="outline">
                  <mat-label>نام کاربری</mat-label>
                  <input matInput [(ngModel)]="merchantAccountUsername" name="merchantAccountUsername" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>رمز عبور</mat-label>
                  <input matInput type="password" [(ngModel)]="merchantAccountPassword" name="merchantAccountPassword" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>تأیید رمز عبور</mat-label>
                  <input matInput type="password" [(ngModel)]="merchantAccountConfirmPassword" name="merchantAccountConfirmPassword" />
                </mat-form-field>

                <button mat-flat-button color="primary" (click)="createMerchantAccount()" [disabled]="accountActionBusy || !merchantAccountUsername || !merchantAccountPassword || !merchantAccountConfirmPassword">
                  ایجاد حساب پنل پذیرنده
                </button>
              </div>
            }
          </mat-card>

          <mat-card class="info-card">
            <h3>{{ 'merchant.details.dangerZone' | translate }}</h3>
            <p class="danger-desc">{{ 'merchant.details.dangerDesc' | translate }}</p>
            <div class="danger-actions">
              <button mat-stroked-button color="warn" (click)="toggleStatus()">
                {{ merchant()!.status === 'active' ? ('merchant.details.suspendMerchant' | translate) : ('merchant.details.activateMerchant' | translate) }}
              </button>
              <button mat-flat-button color="warn" (click)="confirmDelete()">{{ 'merchant.details.deleteMerchant' | translate }}</button>
            </div>
          </mat-card>
        </div>
      </mat-tab-nav-panel>
    </section>

    <ng-template #loadingTpl>
      <div class="page">
        <merchant-skeleton height="80px"></merchant-skeleton>
        <merchant-skeleton height="48px"></merchant-skeleton>
        <merchant-skeleton height="300px"></merchant-skeleton>
      </div>
    </ng-template>
  `,
  styles: [`
    :host { display: block; }
    .page { padding: 24px; display: flex; flex-direction: column; gap: 20px; max-width: 1200px; margin: 0 auto; }
    .detail-header {
      display: flex; justify-content: space-between; align-items: center;
      gap: 16px; flex-wrap: wrap;
    }
    .header-left { display: flex; align-items: center; gap: 14px; }
    .avatar {
      width: 52px; height: 52px; border-radius: 16px;
      display: grid; place-items: center;
      color: #fff; font-weight: 700; font-size: 1.3rem; flex-shrink: 0;
    }
    .eyebrow { margin: 0; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #00a86b; }
    .detail-header h1 { margin: 0; font-size: 1.4rem; font-weight: 800; color: #0f172a; }
    .code { margin: 2px 0 0; color: #94a3b8; font-size: 0.82rem; font-family: monospace; }
    .header-actions { display: flex; align-items: center; gap: 8px; }
    .tabs-card { border-radius: 16px; border: 1px solid #e8ecf1; overflow: hidden; }
    .tab-content { padding-top: 20px; }
    .overview-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 16px; }
    .info-card { border-radius: 16px; padding: 20px; border: 1px solid #e8ecf1; }
    .info-card h3 { margin: 0 0 16px; font-size: 1rem; font-weight: 700; color: #0f172a; }
    .card-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .card-heading h3 { margin-bottom: 16px; }
    .api-status { color: #64748b; background: #f1f5f9; border-radius: 999px; padding: 4px 10px; font-size: .75rem; font-weight: 700; }
    .api-status.active { color: #047857; background: #d1fae5; }
    .api-action { margin-top: 18px; }
    .mono { font-family: monospace; word-break: break-all; }
    .info-grid { display: flex; flex-direction: column; gap: 14px; }
    .info-item { display: flex; flex-direction: column; gap: 2px; }
    .info-item label { font-size: 0.72rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #94a3b8; }
    .info-item span { font-size: 0.9rem; color: #0f172a; font-weight: 500; }
    .timeline { position: relative; padding-inline-start: 28px; }
    .timeline::before {
      content: ''; position: absolute; inset-inline-start: 8px; top: 0; bottom: 0;
      width: 2px; background: #e2e8f0;
    }
    .tl-item { position: relative; padding-bottom: 24px; }
    .tl-dot {
      position: absolute; inset-inline-start: -24px; top: 4px;
      width: 12px; height: 12px; border-radius: 50%;
      background: #00a86b; border: 2px solid #fff; box-shadow: 0 0 0 2px #00a86b;
    }
    .tl-content strong { display: block; color: #0f172a; font-size: 0.9rem; }
    .tl-meta { color: #94a3b8; font-size: 0.78rem; }
    .notes-list { display: flex; flex-direction: column; gap: 12px; }
    .note-card { border-radius: 14px; padding: 16px; border: 1px solid #e8ecf1; }
    .note-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .note-header strong { color: #0f172a; font-size: 0.9rem; }
    .note-header span { color: #94a3b8; font-size: 0.75rem; }
    .note-card p { margin: 0; color: #475569; font-size: 0.85rem; line-height: 1.6; }
    .empty-msg { text-align: center; color: #94a3b8; padding: 40px 0; }
    .danger-desc { color: #64748b; font-size: 0.85rem; margin-bottom: 16px; }
    .danger-actions { display: flex; gap: 12px; flex-wrap: wrap; }
    .merchant-account-card { display: flex; flex-direction: column; gap: 18px; }
    .account-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
    .account-row { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 12px; background: #f8fafc; }
    .account-row label { color: #64748b; font-size: 0.7rem; font-weight: 700; }
    .account-row strong { color: #0f172a; font-size: 0.95rem; }
    .password-form { display: grid; gap: 12px; }
    .account-actions { margin-top: 4px; }
    .routing-mode-toggle { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .mode-option {
      padding: 16px; border-radius: 14px; cursor: pointer; border: 2px solid #e8ecf1;
      transition: all 0.2s; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px;
    }
    .mode-option mat-icon { font-size: 28px; width: 28px; height: 28px; color: #94a3b8; }
    .mode-option strong { font-size: 0.9rem; color: #334155; }
    .mode-option small { color: #94a3b8; font-size: 0.75rem; }
    .mode-option.active { border-color: #00a86b; background: #ecfdf5; }
    .mode-option.active mat-icon { color: #00a86b; }
    .terminal-list { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; }
    .terminal-item {
      display: flex; align-items: center; gap: 12px; padding: 12px 16px;
      border: 1px solid #e8ecf1; border-radius: 12px; cursor: pointer; transition: all 0.2s;
    }
    .terminal-item:hover { background: #f8fafc; }
    .terminal-item.selected { border-color: #00a86b; background: #ecfdf5; }
    .terminal-check mat-icon { color: #94a3b8; font-size: 22px; width: 22px; height: 22px; }
    .terminal-item.selected .terminal-check mat-icon { color: #00a86b; }
    .terminal-info { flex: 1; }
    .terminal-info strong { display: block; font-size: 0.88rem; color: #0f172a; }
    .terminal-info small { color: #94a3b8; font-size: 0.75rem; }
    .terminal-status { font-size: 0.7rem; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: #e2e8f0; color: #475569; }
    .terminal-status.active { background: #dcfce7; color: #166534; }
    .terminals-actions { margin-top: 16px; display: flex; justify-content: flex-end; }
    @media (max-width: 768px) {
      .page { padding: 16px; }
      .overview-grid { grid-template-columns: 1fr; }
      .routing-mode-toggle { grid-template-columns: 1fr; }
    }
  `]
})
export class MerchantDetails implements OnInit, OnDestroy {
  private api = inject(MerchantApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private snack = inject(MatSnackBar);
  private translate = inject(TranslateService);
  private dialog = inject(MatDialog);
  private http = inject(HttpClient);
  private destroy$ = new Subject<void>();

  merchant = signal<MerchantDto | null>(null);
  loading = signal(true);
  activeTab = signal('overview');
  account = signal<MerchantAccountDto | null>(null);
  accountLoading = signal(false);
  accountActionBusy = false;
  merchantAccountUsername = '';
  merchantAccountPassword = '';
  merchantAccountConfirmPassword = '';

  timeline = signal<TimelineEntry[]>([]);
  timelineLoading = signal(false);
  notes = signal<MerchantNote[]>([]);
  notesLoading = signal(false);
  // Terminal assignment
  terminalRoutingMode = signal<'all' | 'assigned'>('all');
  allTerminals = signal<any[]>([]);
  selectedTerminalIds = signal<Set<string>>(new Set());
  terminalsLoading = signal(false);
  terminalsSaving = signal(false);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = params.get('id');
      if (!id) { this.router.navigate(['/admin/merchants']); return; }
      this.loadMerchant(id);
    });
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  private loadMerchant(id: string): void {
    this.loading.set(true);
    this.api.get(id).pipe(takeUntil(this.destroy$), finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.merchant.set(res.data.merchant);
          this.loadMerchantAccount(res.data.merchant._id);
        },
        error: () => {
          this.snack.open(this.translate.instant('merchant.details.loadError'), undefined, { duration: 4000 });
          this.router.navigate(['/admin/merchants']);
        }
      });
  }

  private loadMerchantAccount(id: string): void {
    this.accountLoading.set(true);
    this.api.getAccount(id).pipe(takeUntil(this.destroy$), finalize(() => this.accountLoading.set(false)))
      .subscribe({
        next: (res) => this.account.set(res.data.account ?? null),
        error: () => this.account.set(null),
      });
  }

  createMerchantAccount(): void {
    const merchant = this.merchant();
    if (!merchant) return;

    const username = this.merchantAccountUsername.trim();
    if (username.length < 3) {
      this.snack.open('نام کاربری باید حداقل ۳ کاراکتر باشد.', undefined, { duration: 3000 });
      return;
    }
    if (this.merchantAccountPassword.length < 8 || this.merchantAccountPassword !== this.merchantAccountConfirmPassword) {
      this.snack.open('رمز عبور و تأیید آن باید یکسان و حداقل ۸ کاراکتر باشد.', undefined, { duration: 3000 });
      return;
    }

    this.accountActionBusy = true;
    this.api.createAccount(merchant._id, {
      username,
      password: this.merchantAccountPassword,
      confirmPassword: this.merchantAccountConfirmPassword,
    }).pipe(takeUntil(this.destroy$), finalize(() => { this.accountActionBusy = false; }))
      .subscribe({
        next: (res) => {
          this.account.set(res.data.account);
          this.merchantAccountUsername = '';
          this.merchantAccountPassword = '';
          this.merchantAccountConfirmPassword = '';
          this.snack.open('حساب پنل پذیرنده ایجاد شد.', undefined, { duration: 3000 });
        },
        error: (err) => this.snack.open(err?.error?.message || 'ایجاد حساب پنل پذیرنده ناموفق بود.', undefined, { duration: 4000 })
      });
  }

  changeMerchantAccountPassword(): void {
    const merchant = this.merchant();
    if (!merchant || !this.account()) return;
    if (this.merchantAccountPassword.length < 8 || this.merchantAccountPassword !== this.merchantAccountConfirmPassword) {
      this.snack.open('رمز عبور و تأیید آن باید یکسان و حداقل ۸ کاراکتر باشد.', undefined, { duration: 3000 });
      return;
    }

    this.accountActionBusy = true;
    this.api.changeAccountPassword(merchant._id, {
      password: this.merchantAccountPassword,
      confirmPassword: this.merchantAccountConfirmPassword,
    }).pipe(takeUntil(this.destroy$), finalize(() => { this.accountActionBusy = false; }))
      .subscribe({
        next: () => {
          this.merchantAccountPassword = '';
          this.merchantAccountConfirmPassword = '';
          this.snack.open('رمز عبور حساب پنل پذیرنده تغییر کرد.', undefined, { duration: 3000 });
        },
        error: (err) => this.snack.open(err?.error?.message || 'تغییر رمز عبور حساب ناموفق بود.', undefined, { duration: 4000 })
      });
  }

  toggleMerchantAccount(): void {
    const merchant = this.merchant();
    const account = this.account();
    if (!merchant || !account) return;

    this.accountActionBusy = true;
    this.api.toggleAccount(merchant._id, !account.isActive)
      .pipe(takeUntil(this.destroy$), finalize(() => { this.accountActionBusy = false; }))
      .subscribe({
        next: (res) => {
          this.account.set(res.data.account);
          this.snack.open('وضعیت حساب پنل پذیرنده به‌روزرسانی شد.', undefined, { duration: 3000 });
        },
        error: (err) => this.snack.open(err?.error?.message || 'به‌روزرسانی وضعیت حساب پنل ناموفق بود.', undefined, { duration: 4000 })
      });
  }

  loadTimeline(): void {
    if (this.timeline().length > 0) return;
    const m = this.merchant();
    if (!m) return;
    this.timelineLoading.set(true);
    this.api.timeline(m._id).pipe(takeUntil(this.destroy$), finalize(() => this.timelineLoading.set(false)))
      .subscribe({ next: (res) => this.timeline.set(res.data.timeline ?? []) });
  }

  loadNotes(): void {
    if (this.notes().length > 0) return;
    const m = this.merchant();
    if (!m) return;
    this.notesLoading.set(true);
    this.api.listNotes(m._id).pipe(takeUntil(this.destroy$), finalize(() => this.notesLoading.set(false)))
      .subscribe({ next: (res) => this.notes.set(res.data.notes ?? []) });
  }

  loadTerminals(): void {
    const m = this.merchant();
    if (!m) return;
    // Initialize routing mode from merchant data
    this.terminalRoutingMode.set((m as any).terminalRoutingMode || 'all');
    const assigned = (m as any).assignedTerminals || [];
    this.selectedTerminalIds.set(new Set(assigned.map(String)));

    if (this.allTerminals().length > 0) return; // already loaded
    this.terminalsLoading.set(true);
    this.http.get<any>('/api/gateways/terminals/all', { withCredentials: true })
      .pipe(takeUntil(this.destroy$), finalize(() => this.terminalsLoading.set(false)))
      .subscribe({
        next: (res) => this.allTerminals.set(res.data?.terminals ?? []),
        error: () => this.allTerminals.set([])
      });
  }

  toggleTerminal(terminalId: string): void {
    const current = new Set(this.selectedTerminalIds());
    if (current.has(terminalId)) {
      current.delete(terminalId);
    } else {
      current.add(terminalId);
    }
    this.selectedTerminalIds.set(current);
  }

  saveTerminalAssignment(): void {
    const m = this.merchant();
    if (!m) return;
    this.terminalsSaving.set(true);
    const payload = {
      terminalRoutingMode: this.terminalRoutingMode(),
      assignedTerminals: this.terminalRoutingMode() === 'assigned' ? [...this.selectedTerminalIds()] : [],
    };
    this.http.patch<any>(`/api/merchants/${m._id}/terminals`, payload, { withCredentials: true })
      .pipe(takeUntil(this.destroy$), finalize(() => this.terminalsSaving.set(false)))
      .subscribe({
        next: () => {
          this.snack.open(this.translate.instant('merchant.terminals.saved'), undefined, { duration: 3000 });
        },
        error: (err) => this.snack.open(err?.error?.message || 'خطا در ذخیره پایانه‌ها', undefined, { duration: 4000 })
      });
  }

  toggleStatus(): void {
    const m = this.merchant();
    if (!m) return;
    const newStatus = m.status === 'active' ? 'suspended' : 'active';
    this.api.patchStatus(m._id, newStatus).subscribe({
      next: () => {
        this.snack.open(this.translate.instant('merchant.details.statusUpdated'), undefined, { duration: 3000 });
        this.loadMerchant(m._id);
      },
      error: () => this.snack.open(this.translate.instant('merchant.details.statusUpdateError'), undefined, { duration: 4000 })
    });
  }

  confirmDelete(): void {
    const m = this.merchant();
    if (!m) return;
    this.dialog.open(MerchantConfirmDialog, {
      width: '420px',
      data: {
        title: this.translate.instant('merchant.details.deleteTitle'),
        message: this.translate.instant('merchant.details.deleteMessage', { name: m.businessName }),
        confirmLabel: this.translate.instant('merchant.details.deleteConfirm'),
        cancelLabel: this.translate.instant('merchant.details.deleteCancel'),
        danger: true
      }
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.api.remove(m._id).subscribe({
        next: () => {
          this.snack.open(this.translate.instant('merchant.details.deleted'), undefined, { duration: 3000 });
          this.router.navigate(['/admin/merchants']);
        },
        error: () => this.snack.open(this.translate.instant('merchant.details.deleteError'), undefined, { duration: 4000 })
      });
    });
  }

  generateApiCredentials(): void {
    const merchant = this.merchant();
    if (!merchant) return;
    const generate = () => this.api.generateApiCredentials(merchant._id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        this.merchant.set({ ...merchant, ...res.data.merchant });
        this.dialog.open(MerchantApiCredentialsDialog, {
          width: '600px',
          maxWidth: '92vw',
          data: { apiKey: res.data.merchant.apiKey, apiSecret: res.data.apiSecret },
        });
      },
      error: () => this.snack.open(this.translate.instant('merchant.apiCredentials.error'), undefined, { duration: 4000 }),
    });

    if (!merchant.apiKey) {
      generate();
      return;
    }

    this.dialog.open(MerchantConfirmDialog, {
      width: '420px',
      data: {
        title: this.translate.instant('merchant.apiCredentials.regenerateTitle'),
        message: this.translate.instant('merchant.apiCredentials.regenerateMessage'),
        confirmLabel: this.translate.instant('merchant.apiCredentials.regenerateConfirm'),
        cancelLabel: this.translate.instant('common.cancel'),
        danger: true,
      },
    }).afterClosed().pipe(takeUntil(this.destroy$)).subscribe((confirmed) => {
      if (confirmed) generate();
    });
  }

  statusLabel(s: string): string {
    return this.translate.instant(`merchant.status.${s}`);
  }

  riskLabel(r: string): string {
    return this.translate.instant(`merchant.risk.${r}`);
  }

  avatarColor(name: string): string {
    const colors = ['#00a86b','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#06b6d4','#ec4899','#84cc16'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }
}