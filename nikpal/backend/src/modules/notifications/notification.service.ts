import { Response } from 'express';
import { NotificationModel, NotificationType, NotificationDocument } from './notification.model';
import { notificationLog } from '../../platform/logging/logger';

interface SSEClient {
  merchantId: string;
  res: Response;
  connectedAt: Date;
}

class NotificationService {
  private clients = new Map<string, SSEClient[]>();

  /**
   * Register an SSE connection for a merchant.
   */
  subscribe(merchantId: string, res: Response): void {
    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    // Send initial keepalive
    res.write('event: connected\ndata: {"status":"ok"}\n\n');

    const client: SSEClient = { merchantId, res, connectedAt: new Date() };
    const existing = this.clients.get(merchantId) || [];
    existing.push(client);
    this.clients.set(merchantId, existing);

    // Heartbeat every 30s to keep connection alive
    const heartbeat = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(heartbeat);
        this.removeClient(merchantId, res);
      }
    }, 30000);

    // Cleanup on disconnect
    res.on('close', () => {
      clearInterval(heartbeat);
      this.removeClient(merchantId, res);
    });

    notificationLog.info('SSE client connected', { merchantId, totalClients: this.getClientCount(merchantId) });
  }

  /**
   * Remove a disconnected SSE client.
   */
  private removeClient(merchantId: string, res: Response): void {
    const clients = this.clients.get(merchantId);
    if (!clients) return;
    const filtered = clients.filter(c => c.res !== res);
    if (filtered.length === 0) {
      this.clients.delete(merchantId);
    } else {
      this.clients.set(merchantId, filtered);
    }
    notificationLog.info('SSE client disconnected', { merchantId, remainingClients: filtered.length });
  }

  /**
   * Send an event to all connected clients for a merchant.
   */
  private broadcast(merchantId: string, event: string, data: unknown): void {
    const clients = this.clients.get(merchantId);
    if (!clients || clients.length === 0) return;

    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of clients) {
      try {
        client.res.write(payload);
      } catch {
        this.removeClient(merchantId, client.res);
      }
    }
  }

  /**
   * Get number of connected clients for a merchant.
   */
  getClientCount(merchantId: string): number {
    return this.clients.get(merchantId)?.length ?? 0;
  }

  /**
   * Create a notification and broadcast it via SSE.
   */
  async notify(
    merchantId: string,
    type: NotificationType,
    title: string,
    body: string,
    metadata?: Record<string, unknown>,
  ): Promise<NotificationDocument> {
    const notification = await NotificationModel.create({
      merchantId,
      type,
      title,
      body,
      metadata,
      status: 'unread',
    });

    const payload = {
      _id: notification._id,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      metadata: notification.metadata,
      status: notification.status,
      createdAt: notification.createdAt,
    };

    // Broadcast via SSE
    this.broadcast(merchantId, 'notification', payload);

    notificationLog.info('Notification created', { merchantId, type, title });
    return notification;
  }

  /**
   * Get unread count for a merchant.
   */
  async getUnreadCount(merchantId: string): Promise<number> {
    return NotificationModel.countDocuments({ merchantId, status: 'unread' });
  }

  /**
   * List notifications for a merchant.
   */
  async list(merchantId: string, page = 1, pageSize = 20) {
    const [items, total, unreadCount] = await Promise.all([
      NotificationModel.find({ merchantId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      NotificationModel.countDocuments({ merchantId }),
      NotificationModel.countDocuments({ merchantId, status: 'unread' }),
    ]);
    return { items, total, unreadCount, page, pageSize };
  }

  /**
   * Mark a notification as read.
   */
  async markAsRead(notificationId: string, merchantId: string): Promise<boolean> {
    const result = await NotificationModel.findOneAndUpdate(
      { _id: notificationId, merchantId, status: 'unread' },
      { $set: { status: 'read', readAt: new Date() } },
    );
    if (result) {
      this.broadcast(merchantId, 'read', { _id: notificationId });
    }
    return !!result;
  }

  /**
   * Mark all notifications as read for a merchant.
   */
  async markAllAsRead(merchantId: string): Promise<number> {
    const result = await NotificationModel.updateMany(
      { merchantId, status: 'unread' },
      { $set: { status: 'read', readAt: new Date() } },
    );
    this.broadcast(merchantId, 'read-all', {});
    return result.modifiedCount;
  }
}

export const notificationService = new NotificationService();