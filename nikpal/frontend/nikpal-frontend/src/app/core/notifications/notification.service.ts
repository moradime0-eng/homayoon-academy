import { Injectable, inject, signal, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';

export interface Notification {
  _id: string;
  type: string;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
  status: 'unread' | 'read';
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly zone = inject(NgZone);
  private eventSource: EventSource | null = null;

  readonly notifications = signal<Notification[]>([]);
  readonly unreadCount = signal(0);
  readonly connected = signal(false);

  /**
   * Connect to SSE stream for real-time notifications.
   */
  connect(): void {
    if (this.eventSource) return;
    const token = this.auth.accessToken();
    if (!token) return;

    // SSE doesn't support custom headers, so we pass token as query param
    // The backend should accept this for the stream endpoint
    const url = `/api/v1/merchant/notifications/stream?token=${encodeURIComponent(token)}`;

    this.zone.runOutsideAngular(() => {
      this.eventSource = new EventSource(url);

      this.eventSource.addEventListener('connected', () => {
        this.zone.run(() => this.connected.set(true));
      });

      this.eventSource.addEventListener('notification', (event: MessageEvent) => {
        this.zone.run(() => {
          try {
            const notification = JSON.parse(event.data) as Notification;
            this.notifications.update(list => [notification, ...list].slice(0, 100));
            this.unreadCount.update(c => c + 1);
          } catch {}
        });
      });

      this.eventSource.addEventListener('read', (event: MessageEvent) => {
        this.zone.run(() => {
          try {
            const data = JSON.parse(event.data);
            if (data._id) {
              this.notifications.update(list =>
                list.map(n => n._id === data._id ? { ...n, status: 'read' as const } : n)
              );
              this.unreadCount.update(c => Math.max(0, c - 1));
            }
          } catch {}
        });
      });

      this.eventSource.addEventListener('read-all', () => {
        this.zone.run(() => {
          this.notifications.update(list => list.map(n => ({ ...n, status: 'read' as const })));
          this.unreadCount.set(0);
        });
      });

      this.eventSource.onerror = () => {
        this.zone.run(() => {
          this.connected.set(false);
          this.eventSource?.close();
          this.eventSource = null;
          // Reconnect after 5s
          setTimeout(() => this.connect(), 5000);
        });
      };
    });
  }

  /**
   * Disconnect from SSE stream.
   */
  disconnect(): void {
    this.eventSource?.close();
    this.eventSource = null;
    this.connected.set(false);
  }

  /**
   * Load initial notifications.
   */
  loadNotifications(): void {
    this.http.get<{ data: { items: Notification[]; unreadCount: number } }>('/api/v1/merchant/notifications').subscribe({
      next: (res) => {
        this.notifications.set(res.data.items ?? []);
        this.unreadCount.set(res.data.unreadCount ?? 0);
      },
    });
  }

  /**
   * Mark a notification as read.
   */
  markAsRead(notificationId: string): void {
    this.http.patch(`/api/v1/merchant/notifications/${notificationId}/read`, {}).subscribe({
      next: () => {
        this.notifications.update(list =>
          list.map(n => n._id === notificationId ? { ...n, status: 'read' as const } : n)
        );
        this.unreadCount.update(c => Math.max(0, c - 1));
      },
    });
  }

  /**
   * Mark all notifications as read.
   */
  markAllAsRead(): void {
    this.http.patch('/api/v1/merchant/notifications/read-all', {}).subscribe({
      next: () => {
        this.notifications.update(list => list.map(n => ({ ...n, status: 'read' as const })));
        this.unreadCount.set(0);
      },
    });
  }
}