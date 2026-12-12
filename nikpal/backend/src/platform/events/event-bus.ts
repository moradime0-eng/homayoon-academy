type EventHandler<T> = (payload: T) => void | Promise<void>;

export type AppEventMap = {
  MerchantCreated: { merchantId: string };
  MerchantUpdated: { merchantId: string };
  MerchantDeleted: { merchantId: string };
  MerchantActivated: { merchantId: string };
  MerchantSuspended: { merchantId: string };
  MerchantArchived: { merchantId: string };
  PaymentSucceeded: { paymentId: string };
  PaymentFailed: { paymentId: string; reason: string };
  SettlementCreated: { settlementId: string };
  SettlementCompleted: { settlementId: string };
  NotificationRequested: { channel: 'email' | 'sms' | 'push'; target: string; template: string; data?: Record<string, any> };
  WebhookRequested: { targetUrl: string; event: string; payload: any };
};

export class EventBus {
  private handlers: { [K in keyof AppEventMap]?: EventHandler<AppEventMap[K]>[] } = {};

  on<K extends keyof AppEventMap>(event: K, handler: EventHandler<AppEventMap[K]>): void {
    if (!this.handlers[event]) this.handlers[event] = [] as any;
    (this.handlers[event] as EventHandler<AppEventMap[K]>[]).push(handler);
  }

  async emit<K extends keyof AppEventMap>(event: K, payload: AppEventMap[K]): Promise<void> {
    const hs = (this.handlers[event] || []) as EventHandler<AppEventMap[K]>[];
    for (const h of hs) await h(payload);
  }
}

export const eventBus = new EventBus();
