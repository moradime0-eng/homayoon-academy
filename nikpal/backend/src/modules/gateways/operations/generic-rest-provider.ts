// ============================================================================
// GENERIC REST PROVIDER SERVICE
// ----------------------------------------------------------------------------
// Base implementation for REST/JSON-based payment providers. Handles HTTP
// calls, connection testing, and standard request/response patterns.
// Provider-specific services extend this with their API contracts.
// ============================================================================

import https from 'https';
import http from 'http';
import { URL } from 'url';
import { decryptJSON } from '../../../platform/security/crypto';
import { createProviderCommunicationLog } from './provider-communication-log';
import { ExecutionStep, OperationExecutionResponse, OperationKind } from './operations.models';
import {
  ProviderOperationsService,
  ProviderCredentials,
  ProviderTerminalContext,
  PurchaseParams,
  VerifyParams,
  InquiryParams,
} from './provider-operations.interface';

export interface RestEndpointConfig {
  production: string;
  sandbox?: string;
}

export interface RestCallResult {
  statusCode: number;
  body: string;
  headers: Record<string, string>;
  durationMs: number;
}

export function restCall(
  urlStr: string,
  method: 'GET' | 'POST',
  body: unknown,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<RestCallResult> {
  const started = Date.now();
  const url = new URL(urlStr);
  const lib = url.protocol === 'https:' ? https : http;
  const payload = body ? JSON.stringify(body) : '';

  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        method,
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(method === 'POST' ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
        timeout: timeoutMs,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          const h: Record<string, string> = {};
          res.headers && Object.entries(res.headers).forEach(([k, v]) => { if (v) h[k] = String(v); });
          resolve({
            statusCode: res.statusCode ?? 0,
            body: data,
            headers: h,
            durationMs: Date.now() - started,
          });
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('TIMEOUT')));
    req.on('error', reject);
    if (method === 'POST' && payload) req.write(payload);
    req.end();
  });
}

export function buildSteps(): ExecutionStep[] {
  return [
    { key: 'prepare', labelKey: 'gateway.ops.steps.prepare', status: 'pending' },
    { key: 'validate', labelKey: 'gateway.ops.steps.validate', status: 'pending' },
    { key: 'connect', labelKey: 'gateway.ops.steps.connect', status: 'pending' },
    { key: 'call', labelKey: 'gateway.ops.steps.call', status: 'pending' },
    { key: 'wait', labelKey: 'gateway.ops.steps.wait', status: 'pending' },
    { key: 'receive', labelKey: 'gateway.ops.steps.receive', status: 'pending' },
    { key: 'parse', labelKey: 'gateway.ops.steps.parse', status: 'pending' },
    { key: 'finish', labelKey: 'gateway.ops.steps.finish', status: 'pending' },
  ];
}

export function markRunning(steps: ExecutionStep[], key: string): void {
  const s = steps.find((x) => x.key === key);
  if (s) { s.status = 'running'; s.startedAt = new Date().toISOString(); }
}

export function markDone(steps: ExecutionStep[], key: string): void {
  const s = steps.find((x) => x.key === key);
  if (s) { s.status = 'done'; s.finishedAt = new Date().toISOString(); }
}

export function markError(steps: ExecutionStep[], key: string, detail: string): void {
  const s = steps.find((x) => x.key === key);
  if (s) { s.status = 'error'; s.detail = detail; s.finishedAt = new Date().toISOString(); }
}

/**
 * Abstract base for REST-based providers. Subclasses override API-specific methods.
 */
export abstract class GenericRestProviderService implements ProviderOperationsService {
  abstract readonly providerCode: string;
  abstract readonly supportedOperations: OperationKind[];
  protected abstract readonly endpoints: RestEndpointConfig;

  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials {
    const decrypted = encrypted ? (decryptJSON<Record<string, unknown>>(encrypted) ?? {}) : {};
    return { ...fallback, ...decrypted };
  }

  protected endpoint(env: 'production' | 'sandbox'): string {
    return env === 'sandbox' ? (this.endpoints.sandbox ?? this.endpoints.production) : this.endpoints.production;
  }

  protected authHeaders(_creds: ProviderCredentials): Record<string, string> {
    return {};
  }

  async connectionTest(ctx: ProviderTerminalContext, timeoutMs = 30000): Promise<OperationExecutionResponse> {
    const steps = buildSteps();
    markRunning(steps, 'prepare'); markDone(steps, 'prepare');
    markRunning(steps, 'validate'); markDone(steps, 'validate');
    markRunning(steps, 'connect');
    try {
      markDone(steps, 'connect');
      markRunning(steps, 'call');
      const url = this.endpoint(ctx.environment);
      const res = await restCall(url, 'GET', null, this.authHeaders(ctx.credentials), timeoutMs);
      markDone(steps, 'call');
      markDone(steps, 'wait');
      markRunning(steps, 'receive');
      markDone(steps, 'receive');
      markRunning(steps, 'parse');
      markDone(steps, 'parse');
      markDone(steps, 'finish');
      const reachable = res.statusCode >= 200 && res.statusCode < 500;
      return {
        result: {
          status: reachable ? 'success' : 'failed',
          httpStatus: res.statusCode,
          providerMessage: reachable ? 'کانال ارتباطی در دسترس است.' : `خطای HTTP ${res.statusCode}`,
          responseTimeMs: res.durationMs,
          durationMs: res.durationMs,
          rawResponse: res.body,
        },
        steps,
      };
    } catch (err) {
      markError(steps, 'call', (err as Error).message);
      markDone(steps, 'finish');
      return {
        result: { status: 'failed', providerMessage: 'خطا در برقراری ارتباط با سرور.', rawResponse: (err as Error).message },
        steps,
      };
    }
  }

  async healthCheck(ctx: ProviderTerminalContext, timeoutMs = 30000): Promise<OperationExecutionResponse> {
    return this.connectionTest(ctx, timeoutMs);
  }

  abstract purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse>;
  abstract verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse>;
  abstract inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse>;
}