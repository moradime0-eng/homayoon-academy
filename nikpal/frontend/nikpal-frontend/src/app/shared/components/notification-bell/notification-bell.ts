import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatRippleModule } from '@angular/material/core';
import { TranslatePipe } from '@ngx-translate/core';
import { NotificationService, Notification } from '../../../core/notifications/notification.service';
import { SmartDatePipe } from '../../pipes/smart-date.pipe';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatMenuModule, MatBadgeModule, MatRippleModule, TranslatePipe, SmartDatePipe],
  template: `
    <button mat-icon-button [matMenuTriggerFor]="notifMenu" class="bell-btn" [matBadge]="notificationService.unreadCount()" [matBadgeHidden]="notificationService.unreadCount() === 0" matBadgeColor="warn" matBadgeSize="small">
      <mat-icon>notifications</mat-icon>
    </button>

    <mat-menu #notifMenu="matMenu" class="notif-menu" xPosition="before">
      <div class="notif-header" (click)="$event.stopPropagation()">
        <h3>{{ 'merchant.notifications.title' | translate }}</h3>
        @if (notificationService.unreadCount() > 0) {
          <button mat-button color="primary" (click)="markAllRead()">
            {{ 'merchant.notifications.markAllRead' | translate }}
          </button>
        }
      </div>

      <div class="notif-list" (click)="$event.stopPropagation()">
        @if (notificationService.notifications().length === 0) {
          <div class="notif-empty">
            <mat-icon>notifications_none</mat-icon>
            <p>{{ 'merchant.notifications.empty' | translate }}</p>
          </div>
        } @else {
          @for (notif of notificationService.notifications().slice(0, 20); track notif._id) {
            <div class="notif-item" [class.unread]="notif.status === 'unread'" (click)="onNotificationClick(notif)">
              <div class="notif-icon" [ngClass]="'icon-' + notif.type">
                @switch (notif.type) {
                  @case ('payment.success') { <mat-icon>check_circle</mat-icon> }
                  @case ('payment.failed') { <mat-icon>error</mat-icon> }
                  @case ('settlement.completed') { <mat-icon>account_balance</mat-icon> }
                  @default { <mat-icon>info</mat-icon> }
                }
              </div>
              <div class="notif-content">
                <strong>{{ notif.title }}</strong>
                <p>{{ notif.body }}</p>
                <small>{{ notif.createdAt | smartDate:'medium' }}</small>
              </div>
              @if (notif.status === 'unread') {
                <div class="unread-dot"></div>
              }
            </div>
          }
        }
      </div>
    </mat-menu>
  `,
  styles: [`
    .bell-btn { position: relative; }
    .notif-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 16px; min-width: 320px;
    }
    .notif-header h3 { margin: 0; font-size: 0.9rem; font-weight: 700; color: #0f172a; }
    .notif-list { max-height: 400px; overflow-y: auto; }
    .notif-empty {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      padding: 32px 16px; color: #94a3b8;
    }
    .notif-empty mat-icon { font-size: 32px; width: 32px; height: 32px; }
    .notif-empty p { margin: 0; font-size: 0.82rem; }
    .notif-item {
      display: flex; align-items: flex-start; gap: 12px;
      padding: 12px 16px; cursor: pointer; transition: background 0.15s;
      border-bottom: 1px solid #f8fafc;
    }
    .notif-item:hover { background: #f8fafc; }
    .notif-item.unread { background: #f0fdf4; }
    .notif-icon {
      width: 32px; height: 32px; border-radius: 10px;
      display: grid; place-items: center; flex-shrink: 0;
    }
    .notif-icon mat-icon { font-size: 18px; width: 18px; height: 18px; color: white; }
    .icon-payment\\.success { background: #22c55e; }
    .icon-payment\\.failed { background: #ef4444; }
    .icon-settlement\\.completed { background: #3b82f6; }
    .icon-system, .icon-info { background: #6366f1; }
    .notif-content { flex: 1; min-width: 0; }
    .notif-content strong { display: block; font-size: 0.82rem; color: #0f172a; margin-bottom: 2px; }
    .notif-content p { margin: 0; font-size: 0.75rem; color: #64748b; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .notif-content small { color: #94a3b8; font-size: 0.68rem; }
    .unread-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #00a86b; flex-shrink: 0; margin-top: 6px;
    }
  `]
})
export class NotificationBell implements OnInit {
  readonly notificationService = inject(NotificationService);

  ngOnInit(): void {
    this.notificationService.loadNotifications();
    this.notificationService.connect();
  }

  onNotificationClick(notif: Notification): void {
    if (notif.status === 'unread') {
      this.notificationService.markAsRead(notif._id);
    }
  }

  markAllRead(): void {
    this.notificationService.markAllAsRead();
  }
}