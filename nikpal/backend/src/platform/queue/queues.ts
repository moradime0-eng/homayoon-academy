import { Queue, QueueEvents, Worker, JobsOptions, Processor, ConnectionOptions } from 'bullmq';
import { getConfig } from '../config/config';

export type QueueName = 'notifications' | 'settlement' | 'webhook' | 'reports' | 'dlq';

export interface QueueHandles {
  queue: Queue;
  events: QueueEvents;
  worker?: Worker;
}

export class QueueManager {
  private readonly connection: ConnectionOptions;
  private readonly prefix: string;

  constructor() {
    const cfg = getConfig();
    this.connection = {
      host: cfg.redis.host,
      port: cfg.redis.port,
      db: cfg.redis.db,
      password: cfg.redis.password ?? undefined,
      maxRetriesPerRequest: 1,
    } as ConnectionOptions;
    this.prefix = cfg.queue.prefix;
  }

  create(name: QueueName, processor?: Processor, defaultJobOpts?: JobsOptions): QueueHandles {
    const queue = new Queue(name, { connection: this.connection, prefix: this.prefix, defaultJobOptions: defaultJobOpts });
    const events = new QueueEvents(name, { connection: this.connection, prefix: this.prefix });
    const handles: QueueHandles = { queue, events };
    if (processor) {
      handles.worker = new Worker(name, processor, { connection: this.connection, prefix: this.prefix });
    }
    return handles;
  }
}

export const queueManager = new QueueManager();
export const notificationsQueue = queueManager.create('notifications');
export const settlementQueue = queueManager.create('settlement');
export const webhookQueue = queueManager.create('webhook');
export const reportsQueue = queueManager.create('reports');
export const deadLetterQueue = queueManager.create('dlq');
