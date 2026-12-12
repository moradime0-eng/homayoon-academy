import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';
import { SmartDatePipe } from '../../shared/pipes/smart-date.pipe';

interface Webhook {
  _id: string;
  url: string;
  events: string[];
  status: string;
  description?: string;
  failureCount: number;
  lastTriggeredAt?: string;
  lastSuccessAt?: string;
  lastFailureAt?: string;
  lastFailureReason?: string;
  createdAt?: string;
}

interface Delivery {
  _id: string;
  event: string;
  url: string;
  statusCode?: number;
  error?: string;
  durationMs?: number;
  attempt: number;
  success: boolean;
  createdAt: string;
}

@Component({
  selector: 'app-merchant-webhooks',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSelectModule, MatChipsModule, MatMenuModule, MatProgressSpinnerModule, MatSnackBarModule, MatTooltipModule, TranslatePipe, SmartDatePipe],
  template: `
    <section class="webhooks-page">
      <div class="page-header">
        <div>
          <h1>{{ 'merchant.webhooks.title' | translate }}</h1>
          <p>{{ 'merchant.webhooks.subtitle' | translate }}</p>
        </div>
        <button mat-flat-button color="primary" (click)="showCreate.set(true)" [disabled]="webhooks().length >= 5">
          <mat-icon>add</mat-icon>
          {{ 'merchant.webhooks.add' | translate }}
        </button>
      </div>

      <!-- Create Form -->
      @if (showCreate()) {
        <mat-card class="create-card">
          <h3>{{ 'merchant.webhooks.createTitle' | translate }}</h3>
          <form [formGroup]="createForm" (ngSubmit)="createWebhook()">
            <div class="form-grid">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>{{ 'merchant.webhooks.url' | translate }}</mat-label>
                <input matInput formControlName="url" placeholder="https://example.com/webhook" dir="ltr" />
              </mat-form-field>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>{{ 'merchant.webhooks.events' | translate }}</mat-label>
                <mat-select formControlName="events" multiple>
                  <mat-option value="payment.success">{{ 'merchant.webhooks.eventSuccess' | translate }}</mat-option>
                  <mat-option value="payment.failed">{{ 'merchant.webhooks.eventFailed' | translate }}</mat-option>
                  <mat-option value="payment.pending">{{ 'merchant.webhooks.eventPending' | translate }}</mat-option>
                  <mat-option value="settlement.completed">{{ 'merchant.webhooks.eventSettlement' | translate }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>{{ 'merchant.webhooks.description' | translate }}</mat-label>
                <input matInput formControlName="description" />
              </mat-form-field>
            </div>
            <div class="form-actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="createForm.invalid || creating()">{{ creating() ? ('common.saving' | translate) : ('merchant.webhooks.create' | translate) }}</button>
              <button mat-stroked-button type="button" (click)="showCreate.set(false)">{{ 'common.cancel' | translate }}</button>
            </div>
          </form>
        </mat-card>
      }

      <!-- Secret Reveal -->
      @if (newSecret()) {
        <mat-card class="secret-card">
          <div class="secret-warning">
            <mat-icon>warning</mat-icon>
            <span>{{ 'merchant.webhooks.secretWarning' | translate }}</span>
          </div>
          <div class="secret-row">
            <label>{{ 'merchant.webhooks.secret' | translate }}</label>
            <code>{{ newSecret() }}</code>
            <button mat-icon-button (click)="copySecret()"><mat-icon>content_copy</mat-icon></button>
          </div>
          <button mat-stroked-button (click)="newSecret.set(null)">{{ 'common.close' | translate }}</button>
        </mat-card>
      }

      <!-- Webhook List -->
      @if (loading()) {
        <div class="loading-state"><mat-spinner diameter="36"></mat-spinner></div>
      } @else if (webhooks().length === 0) {
        <mat-card class="empty-card">
          <mat-icon>webhook</mat-icon>
          <h3>{{ 'merchant.webhooks.empty' | translate }}</h3>
          <p>{{ 'merchant.webhooks.emptyHint' | translate }}</p>
        </mat-card>
      } @else {
        @for (wh of webhooks(); track wh._id) {
          <mat-card class="webhook-card" [class.inactive]="wh.status === 'inactive'">
            <div class="webhook-header">
              <div class="webhook-info">
                <div class="webhook-url">{{ wh.url }}</div>
                <div class="webhook-meta">
                  <span class="status-badge" [ngClass]="'status-' + wh.status">{{ wh.status === 'active' ? ('merchant.webhooks.active' | translate) : ('merchant.webhooks.inactive' | translate) }}</span>
                  @if (wh.description) { <span class="webhook-desc">{{ wh.description }}</span> }
                </div>
              </div>
              <div class="webhook-actions">
                <button mat-icon-button [matMenuTriggerFor]="whMenu"><mat-icon>more_vert</mat-icon></button>
                <mat-menu #whMenu="matMenu">
                  <button mat-menu-item (click)="toggleStatus(wh)">
                    <mat-icon>{{ wh.status === 'active' ? 'pause' : 'play_arrow' }}</mat-icon>
                    {{ wh.status === 'active' ? ('merchant.webhooks.deactivate' | translate) : ('merchant.webhooks.activate' | translate) }}
                  </button>
                  <button mat-menu-item (click)="testWebhook(wh)">
                    <mat-icon>send</mat-icon>
                    {{ 'merchant.webhooks.test' | translate }}
                  </button>
                  <button mat-menu-item (click)="rotateSecret(wh)">
                    <mat-icon>key</mat-icon>
                    {{ 'merchant.webhooks.rotateSecret' | translate }}
                  </button>
                  <button mat-menu-item (click)="viewDeliveries(wh)">
                    <mat-icon>history</mat-icon>
                    {{ 'merchant.webhooks.viewDeliveries' | translate }}
                  </button>
                  <button mat-menu-item (click)="deleteWebhook(wh)" class="danger-item">
                    <mat-icon>delete</mat-icon>
                    {{ 'merchant.webhooks.delete' | translate }}
                  </button>
                </mat-menu>
              </div>
            </div>

            <div class="webhook-events">
              @for (evt of wh.events; track evt) {
                <span class="event-chip">{{ evt }}</span>
              }
            </div>

            <div class="webhook-stats">
              @if (wh.lastSuccessAt) {
                <span class="stat"><mat-icon>check_circle</mat-icon> {{ 'merchant.webhooks.lastSuccess' | translate }}: {{ wh.lastSuccessAt | smartDate:'medium' }}</span>
              }
              @if (wh.lastFailureAt) {
                <span class="stat error"><mat-icon>error</mat-icon> {{ 'merchant.webhooks.lastFailure' | translate }}: {{ wh.lastFailureAt | smartDate:'medium' }}</span>
              }
              @if (wh.failureCount > 0) {
                <span class="stat error"><mat-icon>warning</mat-icon> {{ wh.failureCount }} {{ 'merchant.webhooks.failures' | translate }}</span>
              }
            </div>
          </mat-card>
        }
      }

      <!-- Delivery Log Modal -->
      @if (selectedWebhook()) {
        <mat-card class="delivery-card">
          <div class="delivery-header">
            <h3>{{ 'merchant.webhooks.deliveryLog' | translate }}</h3>
            <button mat-icon-button (click)="selectedWebhook.set(null)"><mat-icon>close</mat-icon></button>
          </div>
          @if (deliveries().length === 0) {
            <p class="empty-delivery">{{ 'merchant.webhooks.noDeliveries' | translate }}</p>
          } @else {
            <table class="delivery-table">
              <thead><tr><th>{{ 'merchant.webhooks.event' | translate }}</th><th>{{ 'merchant.webhooks.status' | translate }}</th><th>{{ 'merchant.webhooks.response' | translate }}</th><th>{{ 'merchant.webhooks.duration' | translate }}</th><th>{{ 'merchant.webhooks.attempt' | translate }}</th><th>{{ 'merchant.webhooks.time' | translate }}</th></tr></thead>
              <tbody>
                @for (d of deliveries(); track d._id) {
                  <tr>
                    <td><span class="event-chip small">{{ d.event }}</span></td>
                    <td>
                      @if (d.success) { <span class="badge-success">OK</span> }
                      @else { <span class="badge-fail">{{ d.statusCode || d.error }}</span> }
                    </td>
                    <td class="mono">{{ d.statusCode || '-' }}</td>
                    <td>{{ d.durationMs }}ms</td>
                    <td>{{ d.attempt }}</td>
                    <td>{{ d.createdAt | smartDate:'medium' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </mat-card>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .webhooks-page { display: flex; flex-direction: column; gap: 20px; max-width: 900px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; }
    .page-header h1 { margin: 0; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
    .page-header p { margin: 4px 0 0; color: #64748b; font-size: 0.85rem; }

    .create-card { padding: 24px; border-radius: 18px; }
    .create-card h3 { margin: 0 0 16px; }
    .form-grid { display: flex; flex-direction: column; gap: 4px; }
    .full-width { width: 100%; }
    .form-actions { display: flex; gap: 10px; margin-top: 8px; }
    .form-actions button { border-radius: 12px; }

    .secret-card { padding: 20px; border-radius: 16px; background: #fef3c7; border: 1px solid #fbbf24; }
    .secret-warning { display: flex; align-items: center; gap: 8px; color: #92400e; margin-bottom: 12px; font-weight: 600; font-size: 0.85rem; }
    .secret-warning mat-icon { color: #f59e0b; }
    .secret-row { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
    .secret-row label { font-size: 0.75rem; font-weight: 600; color: #78350f; min-width: 50px; }
    .secret-row code { flex: 1; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; font-family: monospace; font-size: 0.82rem; direction: ltr; word-break: break-all; }

    .loading-state { display: grid; place-items: center; padding: 60px 0; }
    .empty-card { padding: 40px; text-align: center; border-radius: 18px; color: #94a3b8; }
    .empty-card mat-icon { font-size: 40px; width: 40px; height: 40px; margin-bottom: 12px; }
    .empty-card h3 { margin: 0; color: #475569; }
    .empty-card p { margin: 4px 0 0; font-size: 0.85rem; }

    .webhook-card { padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; }
    .webhook-card.inactive { opacity: 0.7; }
    .webhook-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .webhook-url { font-family: monospace; font-size: 0.9rem; font-weight: 600; color: #0f172a; direction: ltr; word-break: break-all; }
    .webhook-meta { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
    .webhook-desc { font-size: 0.78rem; color: #64748b; }

    .status-badge { padding: 3px 10px; border-radius: 999px; font-size: 0.68rem; font-weight: 700; }
    .status-active { background: #dcfce7; color: #166534; }
    .status-inactive { background: #fee2e2; color: #991b1b; }

    .webhook-events { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
    .event-chip { padding: 4px 10px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; font-size: 0.72rem; font-weight: 600; }
    .event-chip.small { padding: 2px 8px; font-size: 0.65rem; }

    .webhook-stats { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 12px; }
    .stat { display: flex; align-items: center; gap: 4px; font-size: 0.75rem; color: #64748b; }
    .stat mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .stat.error { color: #ef4444; }

    .delivery-card { padding: 20px; border-radius: 16px; }
    .delivery-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .delivery-header h3 { margin: 0; }
    .empty-delivery { text-align: center; color: #94a3b8; padding: 24px; }
    .delivery-table { width: 100%; border-collapse: collapse; }
    .delivery-table th { text-align: start; padding: 8px 10px; font-size: 0.72rem; font-weight: 600; color: #64748b; text-transform: uppercase; border-bottom: 1px solid #f1f5f9; }
    .delivery-table td { padding: 10px; font-size: 0.82rem; border-bottom: 1px solid #f8fafc; }
    .mono { font-family: monospace; font-size: 0.8rem; direction: ltr; }
    .badge-success { padding: 2px 8px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 0.7rem; font-weight: 700; }
    .badge-fail { padding: 2px 8px; border-radius: 999px; background: #fee2e2; color: #991b1b; font-size: 0.7rem; font-weight: 700; }

    .danger-item { color: #ef4444 !important; }
  `]
})
export class MerchantWebhooks implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);

  readonly webhooks = signal<Webhook[]>([]);
  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly showCreate = signal(false);
  readonly newSecret = signal<string | null>(null);
  readonly selectedWebhook = signal<Webhook | null>(null);
  readonly deliveries = signal<Delivery[]>([]);

  readonly createForm = this.fb.nonNullable.group({
    url: ['', [Validators.required]],
    events: [[] as string[], [Validators.required]],
    description: [''],
  });

  ngOnInit(): void { this.loadWebhooks(); }

  loadWebhooks(): void {
    this.loading.set(true);
    this.http.get<{ data: { webhooks: Webhook[] } }>('/api/v1/merchant/webhooks').subscribe({
      next: (res) => { this.webhooks.set(res.data.webhooks ?? []); this.loading.set(false); },
      error: () => { this.loading.set(false); },
    });
  }

  createWebhook(): void {
    if (this.createForm.invalid) return;
    this.creating.set(true);
    const { url, events, description } = this.createForm.getRawValue();
    this.http.post<{ data: { webhook: Webhook; secret: string } }>('/api/v1/merchant/webhooks', { url, events, description: description || undefined }).subscribe({
      next: (res) => {
        this.webhooks.update(list => [res.data.webhook, ...list]);
        this.newSecret.set(res.data.secret);
        this.showCreate.set(false);
        this.createForm.reset({ url: '', events: [], description: '' });
        this.creating.set(false);
        this.snack.open('وب‌هوک ایجاد شد.', undefined, { duration: 3000 });
      },
      error: (err) => {
        this.snack.open(err?.error?.message || 'خطا در ایجاد وب‌هوک.', undefined, { duration: 4000 });
        this.creating.set(false);
      },
    });
  }

  toggleStatus(wh: Webhook): void {
    const newStatus = wh.status === 'active' ? 'inactive' : 'active';
    this.http.put<{ data: { webhook: Webhook } }>(`/api/v1/merchant/webhooks/${wh._id}`, { status: newStatus }).subscribe({
      next: (res) => {
        this.webhooks.update(list => list.map(w => w._id === wh._id ? res.data.webhook : w));
        this.snack.open('وضعیت وب‌هوک تغییر کرد.', undefined, { duration: 3000 });
      },
    });
  }

  testWebhook(wh: Webhook): void {
    this.http.post(`/api/v1/merchant/webhooks/${wh._id}/test`, {}).subscribe({
      next: () => this.snack.open('وب‌هوک آزمایشی ارسال شد.', undefined, { duration: 3000 }),
      error: () => this.snack.open('خطا در ارسال وب‌هوک آزمایشی.', undefined, { duration: 4000 }),
    });
  }

  rotateSecret(wh: Webhook): void {
    this.http.post<{ data: { secret: string } }>(`/api/v1/merchant/webhooks/${wh._id}/rotate-secret`, {}).subscribe({
      next: (res) => {
        this.newSecret.set(res.data.secret);
        this.snack.open('رمز وب‌هوک تغییر کرد.', undefined, { duration: 3000 });
      },
    });
  }

  viewDeliveries(wh: Webhook): void {
    this.selectedWebhook.set(wh);
    this.http.get<{ data: { items: Delivery[] } }>(`/api/v1/merchant/webhooks/${wh._id}/deliveries`).subscribe({
      next: (res) => this.deliveries.set(res.data.items ?? []),
    });
  }

  deleteWebhook(wh: Webhook): void {
    if (!confirm('آیا از حذف وب‌هوک اطمینان دارید؟')) return;
    this.http.delete(`/api/v1/merchant/webhooks/${wh._id}`).subscribe({
      next: () => {
        this.webhooks.update(list => list.filter(w => w._id !== wh._id));
        this.snack.open('وب‌هوک حذف شد.', undefined, { duration: 3000 });
      },
    });
  }

  copySecret(): void {
    const s = this.newSecret();
    if (s) navigator.clipboard.writeText(s);
    this.snack.open('رمز وب‌هوک کپی شد.', undefined, { duration: 2500 });
  }
}