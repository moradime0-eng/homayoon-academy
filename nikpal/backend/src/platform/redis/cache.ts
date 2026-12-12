import Redis from 'ioredis';
import { getConfig } from '../config/config';

export interface CacheOptions {
  ttlSeconds?: number;
  prefix?: string;
}

export class CacheService {
  private client: Redis | null = null;
  private readonly prefix: string;
  private ready = false;

  constructor() {
    const cfg = getConfig();
    this.prefix = cfg.redis.keyPrefix;
    if (cfg.redis.enabled) {
      try {
        this.client = new Redis({
          host: cfg.redis.host,
          port: cfg.redis.port,
          db: cfg.redis.db,
          password: cfg.redis.password,
          keyPrefix: cfg.redis.keyPrefix,
          enableAutoPipelining: true,
          maxRetriesPerRequest: 1,
        });
        this.client.on('ready', () => {
          this.ready = true;
        });
        this.client.on('end', () => {
          this.ready = false;
        });
        this.client.on('error', () => {
          // Fail silently to allow graceful degradation
        });
      } catch {
        this.client = null;
      }
    }
  }

  available(): boolean {
    return this.client != null && this.ready;
  }

  private k(key: string, prefix?: string): string {
    return `${prefix ?? this.prefix}${key}`;
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client) return null;
    const raw = await this.client.get(this.k(key));
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async set<T>(key: string, value: T, opts?: CacheOptions): Promise<boolean> {
    if (!this.client) return false;
    const payload = JSON.stringify(value);
    if (opts?.ttlSeconds && opts.ttlSeconds > 0) {
      await this.client.set(this.k(key, opts.prefix), payload, 'EX', opts.ttlSeconds);
    } else {
      await this.client.set(this.k(key, opts?.prefix), payload);
    }
    return true;
  }

  async del(key: string): Promise<boolean> {
    if (!this.client) return false;
    await this.client.del(this.k(key));
    return true;
  }

  async ttl(key: string): Promise<number | null> {
    if (!this.client) return null;
    const t = await this.client.ttl(this.k(key));
    return t;
  }
}

export const cacheService = new CacheService();
