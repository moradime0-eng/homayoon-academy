import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayTerminal, TerminalStatus } from '../gateway.models';
import { GatewayConfirmDialog } from '../components/gateway-confirm-dialog';
import { TerminalConfigForm } from './terminal-config-form';
import { getProviderDefinition } from '../providers/provider-definitions';
import { pickSection } from '../providers/provider-config.models';

@Component({
  selector: 'gateway-terminal-manager',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslatePipe,
    MatButtonModule, MatCardModule, MatIconModule, MatMenuModule, MatTooltipModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatSnackBarModule, MatDialogModule,
    TerminalConfigForm
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-card class="term-card">
      <div class="term-head">
        <h3>{{ 'gateway.terminals.title' | translate }}</h3>
        <div class="term-head__actions">
          <button mat-flat-button color="primary" (click)="openAdd()"><mat-icon>add</mat-icon> {{ 'gateway.terminals.add' | translate }}</button>
        </div>
      </div>

      @if (terminals.length === 0) {
        <p class="empty-text">{{ 'gateway.terminals.empty' | translate }}</p>
      } @else {
        <div class="term-grid">
          @for (t of terminals; track t._id) {
            <div class="term-item" [class.off]="t.status !== 'active'">
              <div class="term-top">
                <div>
                  <strong>{{ t.terminalName || t.terminalId }}</strong>
                  <small>{{ t.terminalId }} · {{ t.acceptorId }}</small>
                </div>
                <span class="term-status" [class]="'st--' + t.status">{{ 'gateway.terminals.status' + (t.status.charAt(0).toUpperCase() + t.status.slice(1)) | translate }}</span>
              </div>
              <div class="term-meta">
                <div><small>{{ 'gateway.terminals.bankCode' | translate }}</small><span>{{ t.bankTerminalCode }}</span></div>
                <div><small>{{ 'gateway.terminals.psp' | translate }}</small><span>{{ t.psp }}</span></div>
                <div><small>{{ 'gateway.terminals.priority' | translate }}</small><span>{{ t.priority }}</span></div>
                <div><small>{{ 'gateway.terminals.weight' | translate }}</small><span>{{ t.weight }}</span></div>
                <div><small>{{ 'gateway.terminals.dailyLimit' | translate }}</small><span>{{ t.dailyLimit | number }}</span></div>
                <div><small>{{ 'gateway.terminals.successRate' | translate }}</small><span>{{ t.successRate | number:'1.1-1' }}%</span></div>
                <div><small>{{ 'gateway.terminals.responseTime' | translate }}</small><span>{{ t.responseTime | number:'1.0-0' }}ms</span></div>
              </div>
              <div class="term-actions">
                <button mat-stroked-button (click)="toggle(t)">
                  <mat-icon>{{ t.status === 'active' ? 'block' : 'check_circle' }}</mat-icon>
                  {{ t.status === 'active' ? ('gateway.terminals.disable' | translate) : ('gateway.terminals.enable' | translate) }}
                </button>
                <button mat-stroked-button (click)="openEdit(t)">
                  <mat-icon>edit</mat-icon> {{ 'common.edit' | translate }}
                </button>
                <button mat-flat-button color="primary" (click)="openOperations(t)">
                  <mat-icon>terminal</mat-icon> {{ 'gateway.terminals.operations' | translate }}
                </button>
                <button mat-icon-button color="warn" (click)="remove(t)" [matTooltip]="'common.delete' | translate"><mat-icon>delete</mat-icon></button>
              </div>
            </div>
          }
        </div>
      }
    </mat-card>

    @if (adding()) {
      <mat-card class="term-form">
        <h3>{{ 'gateway.terminals.newTitle' | translate }}</h3>
        <terminal-config-form #cfg [providerCode]="providerCode" [model]="null" />
        <div class="form-actions">
          <button mat-stroked-button (click)="adding.set(false)">{{ 'common.cancel' | translate }}</button>
          <button mat-flat-button color="primary" [disabled]="cfg.form().invalid" (click)="save(cfg)">{{ 'common.save' | translate }}</button>
        </div>
      </mat-card>
    }

    @if (editing(); as edit) {
      <mat-card class="term-form">
        <h3>{{ 'gateway.terminals.editTitle' | translate }}</h3>
        <terminal-config-form #editCfg [providerCode]="providerCode" [model]="asRecord(edit)" />
        <div class="form-actions">
          <button mat-stroked-button (click)="editing.set(null)">{{ 'common.cancel' | translate }}</button>
          <button mat-flat-button color="primary" [disabled]="editCfg.form().invalid" (click)="update(editCfg)">{{ 'common.save' | translate }}</button>
        </div>
      </mat-card>
    }
  `,
  styles: [`
    :host { display: block; }
    .term-card { padding: 18px 20px; border-radius: 18px; border: 1px solid #e8ecf1; }
    .term-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .term-head h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; }
    .empty-text { color: #94a3b8; font-size: 0.9rem; }
    .term-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
    .term-item { border: 1px solid #e8ecf1; border-radius: 14px; padding: 14px; background: #fff; }
    .term-item.off { opacity: 0.7; }
    .term-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .term-top strong { display: block; color: #0f172a; font-size: 0.9rem; }
    .term-top small { color: #94a3b8; font-size: 0.74rem; }
    .term-status { font-size: 0.7rem; font-weight: 700; padding: 3px 9px; border-radius: 999px; text-transform: uppercase; }
    .st--active { background: #dcfce7; color: #166534; }
    .st--inactive { background: #e2e8f0; color: #475569; }
    .st--suspended { background: #fee2e2; color: #991b1b; }
    .st--pending { background: #fef3c7; color: #92400e; }
    .term-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
    .term-meta > div { display: flex; flex-direction: column; gap: 2px; }
    .term-meta small { color: #94a3b8; font-size: 0.68rem; text-transform: uppercase; }
    .term-meta span { font-size: 0.82rem; font-weight: 600; color: #334155; }
    .term-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    @media (max-width: 420px) {
      .term-actions { flex-direction: column; align-items: stretch; }
      .term-actions button { width: 100%; }
    }
    .term-form { margin-top: 16px; padding: 18px 20px; border-radius: 18px; border: 1px solid #e8ecf1; }
    .term-form h3 { margin: 0 0 14px; font-size: 0.95rem; font-weight: 700; color: #0f172a; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    .form-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 12px; }
  `]
})
export class GatewayTerminalManager {
  @Input() gatewayId = '';
  @Input() providerCode = '';

  openOperations(t: GatewayTerminal): void {
    if (this.gatewayId) this.router.navigate(['/admin/gateways', this.gatewayId, 'operations', t._id]);
  }
  @Input() terminals: GatewayTerminal[] = [];
  @Output() changed = new EventEmitter<void>();

  private readonly api = inject(GatewayApiService);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);

  readonly adding = signal(false);
  readonly editing = signal<GatewayTerminal | null>(null);

  openAdd(): void {
    this.adding.set(true);
    this.editing.set(null);
  }

  openEdit(t: GatewayTerminal): void {
    this.editing.set(t);
    this.adding.set(false);
  }

  /** Cast terminal to Record for the config form's model input. */
  asRecord(t: GatewayTerminal): Record<string, unknown> {
    return {
      ...t,
      terminalId: t.terminalId,
      terminalName: t.terminalName,
      username: t.username ?? '',
      password: t.password ?? '',
      environment: t.environment ?? 'production',
      status: t.status,
      priority: t.priority,
      weight: t.weight,
      dailyLimit: t.dailyLimit,
      acceptorId: t.acceptorId,
      merchantId: t.merchantId,
      bankTerminalCode: t.bankTerminalCode,
    } as Record<string, unknown>;
  }

  save(cfg: TerminalConfigForm): void {
    if (cfg.form().invalid) {
      cfg.form().markAllAsTouched();
      this.snack.open(this.translate.instant('gateway.terminals.fixFields'), '', { duration: 4000 });
      return;
    }
    const values = cfg.value();
    const def = getProviderDefinition(this.providerCode);
    // Split provider credentials/config from internal routing fields.
    const credentials = def ? pickSection(def, 'credentials', values) : values;
    const payload = {
      ...values,
      credentials,
      psp: this.providerCode
    };
    this.api.addTerminal(this.gatewayId, payload).subscribe({
      next: () => {
        this.snack.open(this.translate.instant('gateway.terminals.created'), '', { duration: 2500 });
        this.adding.set(false);
        this.changed.emit();
      },
      error: (err) => {
        const msg = this.api.serverError(err);
        const detail = err?.error?.errors?.map((e: any) => e.msg).join(' — ') || '';
        this.snack.open(detail ? `${msg} (${detail})` : msg, '', { duration: 5000 });
      }
    });
  }

  update(cfg: TerminalConfigForm): void {
    const edit = this.editing();
    if (!edit || cfg.form().invalid) {
      if (cfg.form().invalid) cfg.form().markAllAsTouched();
      this.snack.open(this.translate.instant('gateway.terminals.fixFields'), '', { duration: 4000 });
      return;
    }
    const values = cfg.value();
    const def = getProviderDefinition(this.providerCode);
    const credentials = def ? pickSection(def, 'credentials', values) : values;
    const payload = {
      ...values,
      credentials,
      psp: this.providerCode
    };
    this.api.updateTerminal(this.gatewayId, edit._id, payload).subscribe({
      next: () => {
        this.snack.open(this.translate.instant('gateway.terminals.updated'), '', { duration: 2500 });
        this.editing.set(null);
        this.changed.emit();
      },
      error: (err) => {
        const msg = this.api.serverError(err);
        const detail = err?.error?.errors?.map((e: any) => e.msg).join(' — ') || '';
        this.snack.open(detail ? `${msg} (${detail})` : msg, '', { duration: 5000 });
      }
    });
  }

  toggle(t: GatewayTerminal): void {
    const next: TerminalStatus = t.status === 'active' ? 'inactive' : 'active';
    this.api.updateTerminal(this.gatewayId, t._id, { status: next }).subscribe({
      next: () => this.changed.emit(),
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }

  remove(t: GatewayTerminal): void {
    const ref = this.dialog.open(GatewayConfirmDialog, {
      data: {
        title: this.translate.instant('gateway.terminals.deleteTitle'),
        message: this.translate.instant('gateway.terminals.deleteMessage', { id: t.terminalName || t.terminalId }),
        confirmLabel: this.translate.instant('common.delete'),
        cancelLabel: this.translate.instant('common.cancel'),
        danger: true
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) {
        this.api.removeTerminal(this.gatewayId, t._id).subscribe({
          next: () => this.changed.emit(),
          error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
        });
      }
    });
  }
}


