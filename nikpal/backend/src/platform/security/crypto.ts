import crypto from 'crypto';
import { getConfig } from '../config/config';

// Lightweight AES-256-GCM encryption for provider credentials at rest.
// Key is derived from a configured secret (fallback for dev only).

function getKey(): Buffer {
  const secret = getConfig().security?.credentialSecret ?? 'dev-only-insecure-secret-change-me';
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptJSON(value: unknown): string {
  if (value === undefined || value === null) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const json = JSON.stringify(value);
  const enc = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptJSON<T = unknown>(payload: string): T | null {
  if (!payload) return null;
  try {
    const [ivHex, tagHex, dataHex] = payload.split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return JSON.parse(dec.toString('utf8')) as T;
  } catch {
    return null;
  }
}
