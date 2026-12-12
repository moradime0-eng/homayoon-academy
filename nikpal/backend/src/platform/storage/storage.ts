import fs from 'fs';
import path from 'path';
import { getConfig } from '../config/config';

export interface StoredFile {
  key: string;
  url: string;
  size: number;
  contentType?: string;
}

export interface StorageProvider {
  upload(key: string, data: Buffer, contentType?: string): Promise<StoredFile>;
  delete(key: string): Promise<void>;
  getUrl(key: string): string;
}

class LocalStorageProvider implements StorageProvider {
  private root: string;
  private baseUrl: string;

  constructor() {
    const cfg = getConfig();
    this.root = path.resolve(process.cwd(), cfg.storage.local.rootDir);
    this.baseUrl = cfg.storage.local.baseUrl;
    if (!fs.existsSync(this.root)) fs.mkdirSync(this.root, { recursive: true });
  }

  async upload(key: string, data: Buffer, contentType?: string): Promise<StoredFile> {
    const filePath = path.join(this.root, key);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    await fs.promises.writeFile(filePath, data);
    return { key, url: this.getUrl(key), size: data.length, contentType };
  }

  async delete(key: string): Promise<void> {
    const filePath = path.join(this.root, key);
    if (fs.existsSync(filePath)) await fs.promises.unlink(filePath);
  }

  getUrl(key: string): string {
    return `${this.baseUrl.replace(/\/$/, '')}/${key}`;
  }
}

export function createStorageProvider(): StorageProvider {
  const cfg = getConfig();
  switch (cfg.storage.provider) {
    case 'local':
      return new LocalStorageProvider();
    // Placeholders for future providers
    case 's3':
    case 'minio':
    case 'azure':
    case 'gcs':
      return new LocalStorageProvider();
    default:
      return new LocalStorageProvider();
  }
}

export const storageProvider = createStorageProvider();
