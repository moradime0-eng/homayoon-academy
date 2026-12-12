import crypto from 'crypto';
import { WebhookModel, WebhookDeliveryModel, WebhookEvent, WebhookDocument } from './webhook.model';
import { webhookLog } from '../../platform/logging/logger';

interface DeliveryPayload {
  event: WebhookEvent;
  data: Record<string, unknown>;
  timestamp: string;
  deliveryId: string;
  [key: string]: unknown;
}

class WebhookService {
  /**
   * Trigger webhooks for a given event.
   * Called from payment service when a transaction status changes.
   */
  async trigger(merchantId: string, event: WebhookEvent, data: Record<string, unknown>): Promise<void> {
    const webhooks = await WebhookModel.find({
      merchantId,
      status: 'active',
      events: event,
      deletedAt: { $exists: false },
    }).lean();

    if (webhooks.length === 0) return;

    const deliveryId = crypto.randomUUID();
    const timestamp = new Date().toISOString();

    for (const webhook of webhooks) {
      // Fire and forget — don't block the caller
      this.deliver(webhook, { event, data, timestamp, deliveryId }, 1).catch((err) => {
        webhookLog.error('Webhook delivery failed unexpectedly', { webhookId: webhook._id, error: (err as Error).message });
      });
    }
  }

  /**
   * Deliver a webhook payload with retry logic.
   * Retries up to 3 times with exponential backoff.
   */
  private async deliver(webhook: WebhookDocument | any, payload: DeliveryPayload, attempt: number): Promise<void> {
    const startTime = Date.now();
    const signature = this.sign(JSON.stringify(payload), webhook.secret);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': payload.event,
          'X-Webhook-Delivery': payload.deliveryId,
          'User-Agent': 'NikPal-Webhook/1.0',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      const durationMs = Date.now() - startTime;
      const responseBody = await response.text().catch(() => '');

      const success = response.status >= 200 && response.status < 300;

      // Log delivery
      await WebhookDeliveryModel.create({
        webhookId: webhook._id,
        merchantId: webhook.merchantId,
        event: payload.event,
        url: webhook.url,
        payload,
        statusCode: response.status,
        responseBody: responseBody.slice(0, 2000), // limit storage
        durationMs,
        attempt,
        success,
      });

      // Update webhook status
      const update: any = { lastTriggeredAt: new Date() };
      if (success) {
        update.lastSuccessAt = new Date();
        update.failureCount = 0;
      } else {
        update.lastFailureAt = new Date();
        update.lastFailureReason = `HTTP ${response.status}: ${responseBody.slice(0, 500)}`;
        update.failureCount = (webhook.failureCount || 0) + 1;
        // Auto-disable after 10 consecutive failures
        if (update.failureCount >= 10) {
          update.status = 'inactive';
        }
      }

      await WebhookModel.findByIdAndUpdate(webhook._id, { $set: update });

      // Retry on server errors (5xx) or network issues
      if (!success && response.status >= 500 && attempt < 3) {
        const delay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
        setTimeout(() => {
          this.deliver(webhook, payload, attempt + 1).catch(() => {});
        }, delay);
      }

      webhookLog.info('Webhook delivered', {
        webhookId: webhook._id,
        event: payload.event,
        url: webhook.url,
        status: response.status,
        attempt,
        durationMs,
        success,
      });
    } catch (err) {
      const durationMs = Date.now() - startTime;
      const errorMsg = (err as Error).message || 'Unknown error';

      await WebhookDeliveryModel.create({
        webhookId: webhook._id,
        merchantId: webhook.merchantId,
        event: payload.event,
        url: webhook.url,
        payload,
        error: errorMsg,
        durationMs,
        attempt,
        success: false,
      });

      await WebhookModel.findByIdAndUpdate(webhook._id, {
        $set: {
          lastTriggeredAt: new Date(),
          lastFailureAt: new Date(),
          lastFailureReason: errorMsg,
        },
        $inc: { failureCount: 1 },
      });

      // Retry on network errors
      if (attempt < 3) {
        const delay = Math.pow(2, attempt) * 1000;
        setTimeout(() => {
          this.deliver(webhook, payload, attempt + 1).catch(() => {});
        }, delay);
      }

      webhookLog.warn('Webhook delivery failed', {
        webhookId: webhook._id,
        event: payload.event,
        url: webhook.url,
        attempt,
        error: errorMsg,
      });
    }
  }

  /**
   * Generate HMAC-SHA256 signature for webhook payload.
   */
  private sign(payload: string, secret: string): string {
    return `sha256=${crypto.createHmac('sha256', secret).update(payload).digest('hex')}`;
  }

  /**
   * Verify a webhook signature (used by merchants to verify incoming webhooks).
   */
  verifySignature(payload: string, secret: string, signature: string): boolean {
    const expected = this.sign(payload, secret);
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }

  /**
   * Generate a random webhook secret.
   */
  generateSecret(): string {
    return `whsec_${crypto.randomBytes(32).toString('base64url')}`;
  }
}

export const webhookService = new WebhookService();