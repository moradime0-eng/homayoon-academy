import { Types } from 'mongoose';
import { TransactionAttrs, TransactionModel, TransactionStatus } from './transaction.model';
import { MerchantModel } from '../merchants/merchant.model';
import { GatewayModel, GatewayTerminalModel } from '../gateways/gateway.model';
import { selectTerminal } from '../gateways/terminal-routing.service';
import { createDriver } from './drivers';
import { decryptJSON } from '../../platform/security/crypto';
import { getConfig } from '../../platform/config/config';
import { auditService } from '../audit/audit.service';
import { PaymentEventModel, PaymentEventType } from './payment-event.model';
import { OrderCounterModel } from './order-counter.model';
import { paymentsLog } from '../../platform/logging/logger';

function generateAuthority(): string {
  return `TXN-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

/**
 * Atomically increments a MongoDB counter to produce a unique numeric orderId.
 * This is the single source of truth for Mellat (and other numeric-orderId)
 * providers — distinct from idempotency, which is keyed separately.
 */
async function generateNumericOrderId(): Promise<string> {
  const counter = await OrderCounterModel.findOneAndUpdate(
    { key: 'payment_order_id' },
    { $inc: { seq: 1 }, $setOnInsert: { key: 'payment_order_id' } },
    { upsert: true, new: true },
  );
  return String(counter.seq);
}

const paymentLocks = new Map<string, Promise<unknown>>();

async function withPaymentLock<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = paymentLocks.get(key) ?? Promise.resolve();
  const current = previous.then(work, work);
  paymentLocks.set(key, current);
  try {
    return await current;
  } finally {
    if (paymentLocks.get(key) === current) paymentLocks.delete(key);
  }
}

function isRetryableVerificationFailure(statusCode?: string, message?: string): boolean {
  const value = `${statusCode ?? ''} ${message ?? ''}`.toLowerCase();
  return /timeout|timed out|etimedout|econn|network|socket/.test(value);
}

const PAYMENT_STATE_ALIASES: Record<string, TransactionStatus> = {
  PENDING: 'PAYMENT_REQUESTED',
  FAILED: 'REQUEST_FAILED',
  CANCELED: 'CANCELLED',
  CANCELLED: 'CANCELLED',
  VERIFICATION_FAILED: 'VERIFY_FAILED',
  CALLBACK_FAILED: 'CALLBACK_FAILED',
  REQUEST_FAILED: 'REQUEST_FAILED',
  PAYMENT_REQUESTED: 'PAYMENT_REQUESTED',
  REDIRECTED_TO_BANK: 'REDIRECTED_TO_BANK',
  CALLBACK_RECEIVED: 'CALLBACK_RECEIVED',
  VERIFYING: 'VERIFYING',
  VERIFIED: 'VERIFIED',
  SUCCESS: 'SUCCESS',
  CREATED: 'CREATED',
  EXPIRED: 'EXPIRED',
  UNKNOWN: 'UNKNOWN',
};

const PAYMENT_STATE_GRAPH: Record<TransactionStatus, TransactionStatus[]> = {
  CREATED: ['PAYMENT_REQUESTED', 'REQUEST_FAILED', 'EXPIRED', 'UNKNOWN'],
  PAYMENT_REQUESTED: ['REDIRECTED_TO_BANK', 'REQUEST_FAILED', 'EXPIRED', 'UNKNOWN'],
  REDIRECTED_TO_BANK: ['CALLBACK_RECEIVED', 'CANCELLED', 'EXPIRED', 'UNKNOWN'],
  CALLBACK_RECEIVED: ['VERIFYING', 'CALLBACK_FAILED', 'CANCELLED', 'UNKNOWN'],
  VERIFYING: ['VERIFIED', 'VERIFY_FAILED', 'UNKNOWN'],
  VERIFIED: ['SUCCESS', 'UNKNOWN'],
  SUCCESS: [],
  REQUEST_FAILED: [],
  CALLBACK_FAILED: [],
  VERIFY_FAILED: ['VERIFYING'],
  CANCELLED: [],
  CANCELED: [],
  EXPIRED: [],
  UNKNOWN: [],
  PENDING: ['PAYMENT_REQUESTED', 'REQUEST_FAILED', 'EXPIRED', 'UNKNOWN'],
  FAILED: ['REQUEST_FAILED', 'EXPIRED', 'UNKNOWN'],
};

export function normalizePaymentState(state?: string | null): TransactionStatus | null {
  if (!state) {
    return null;
  }

  const key = String(state).trim().toUpperCase();
  return PAYMENT_STATE_ALIASES[key] ?? (key as TransactionStatus);
}

export function canTransitionPaymentState(currentState?: string | null, nextState?: string | null): boolean {
  const current = normalizePaymentState(currentState);
  const next = normalizePaymentState(nextState);

  if (!current || !next) {
    return false;
  }

  if (current === next) {
    return true;
  }

  return PAYMENT_STATE_GRAPH[current]?.includes(next) ?? false;
}

export function resolvePaymentDriverContext({
  gateway,
  inputSandbox,
}: {
  gateway: { providerCode: string; environment: 'production' | 'sandbox' };
  inputSandbox?: boolean;
}): {
  providerCode: string;
  environment: 'production' | 'sandbox';
  shouldUseSandboxFallback: boolean;
} {
  const explicitSandbox = inputSandbox === true;

  // The selected environment is immutable for this payment attempt. A provider failure
  // must remain a provider failure and must NEVER silently degrade to sandbox.
  // Sandbox is used ONLY when the user explicitly requests it (inputSandbox === true)
  // or the gateway itself is configured as sandbox.
  if (explicitSandbox || gateway.environment === 'sandbox') {
    return {
      providerCode: 'dummy',
      environment: 'sandbox',
      shouldUseSandboxFallback: true,
    };
  }

  return {
    providerCode: gateway.providerCode,
    environment: gateway.environment,
    shouldUseSandboxFallback: false,
  };
}

export interface PaymentRequestInput {
  merchantId: string;
  amount: number;
  callbackUrl: string;
  merchantOrderId?: string;
  description?: string;
  /** Optional: specific terminal ID to use for this payment */
  terminalId?: string;
  /** Optional: force sandbox mode regardless of gateway environment */
  sandbox?: boolean;
  idempotencyKey?: string;
  resultRedirectUrl?: string;
}

export interface PaymentRequestResult {
  success: boolean;
  authority: string;
  paymentUrl: string;
  message?: string;
  details?: unknown;
  code?: string;
}

export interface PublicPaymentRequestInput {
  merchant: { _id: unknown; merchantId: string; status: string; isActive: boolean; defaultGatewayId?: string; defaultTerminalId?: string };
  amount: number;
  merchantOrderId: string;
  callbackUrl: string;
  internalCallbackUrl: string;
}

export interface CreatePaymentEventInput {
  transactionId: string;
  merchantId?: string;
  terminalId?: string;
  provider?: string;
  eventType: PaymentEventType;
  status?: TransactionStatus | string;
  providerCode?: string;
  providerMessage?: string;
  errorType?: string;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
  durationMs?: number;
}

function normalizePaymentEventStatus(status?: TransactionStatus | string): string | undefined {
  if (!status) return undefined;
  const normalized = String(status).trim().toUpperCase();
  if (normalized === 'CANCELED') return 'CANCELLED';
  if (normalized === 'FAILED') return 'REQUEST_FAILED';
  if (normalized === 'PENDING') return 'PAYMENT_REQUESTED';
  return normalized;
}

function maskSensitiveData(value: unknown): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return value;
    if (/^(?:[A-Za-z0-9+/=]{32,}|[A-Fa-f0-9]{32,})$/.test(trimmed)) {
      return `${trimmed.slice(0, 4)}${'*'.repeat(Math.min(12, trimmed.length - 4))}`;
    }
    return value.replace(
      /(<(?:password|userPassword|apiKey|secret|token|authorization|cardNumber|pan|cvv|cvc|pin|privateKey|sessionKey|signature)\b[^>]*>)[\s\S]*?(<\/[^>]+>)/gi,
      '$1********$2',
    );
  }

  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveData(item));
  }

  if (value && typeof value === 'object') {
    const clone: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
      if (/(password|secret|token|key|authorization|card|pan|cvv|privateKey)/i.test(key)) {
        clone[key] = '[REDACTED]';
      } else {
        clone[key] = maskSensitiveData(item);
      }
      return;
    });
    return clone;
  }

  return value;
}

export class PaymentService {
  async recordPaymentEvent(input: CreatePaymentEventInput): Promise<any> {
    const sanitizedMetadata = input.metadata ? maskSensitiveData(input.metadata) as Record<string, unknown> : undefined;
    const event = await PaymentEventModel.create({
      transactionId: input.transactionId,
      merchantId: input.merchantId,
      terminalId: input.terminalId,
      provider: input.provider,
      eventType: input.eventType,
      status: normalizePaymentEventStatus(input.status) as any,
      providerCode: input.providerCode,
      providerMessage: input.providerMessage,
      errorType: input.errorType,
      errorMessage: input.errorMessage,
      metadata: sanitizedMetadata,
      durationMs: input.durationMs,
    });

    return (event as any).toObject ? (event as any).toObject() : event;
  }

  async listPaymentEventsByTransactionId(transactionId: string): Promise<any[]> {
    return PaymentEventModel.find({ transactionId })
      .sort({ createdAt: 1 })
      .lean();
  }

  async transitionPaymentState(
    transactionId: string,
    newState: TransactionStatus,
    updates: Partial<Record<'referenceNumber' | 'gatewayTrackingCode' | 'paidAt', any>> = {},
  ): Promise<{ success: boolean; transaction?: any; message: string }> {
    const transaction = await TransactionModel.findById(transactionId);
    if (!transaction) {
      return { success: false, message: 'تراکنش یافت نشد.' };
    }

    const currentState = normalizePaymentState(transaction.status);
    const targetState = normalizePaymentState(newState);

    if (!currentState || !targetState) {
      return { success: false, message: 'وضعیت تراکنش نامعتبر است.' };
    }

    if (!canTransitionPaymentState(currentState, targetState)) {
      return {
        success: false,
        message: `انتقال وضعیت نامعتبر است: ${currentState} -> ${targetState}`,
      };
    }

    Object.assign(transaction, updates, { status: targetState });
    if (targetState === 'SUCCESS' && !transaction.paidAt) {
      transaction.paidAt = new Date();
    }

    await transaction.save();

    // Trigger webhooks for terminal states
    try {
      const { webhookService } = require('../webhooks/webhook.service');
      const webhookEventMap: Record<string, string> = {
        'SUCCESS': 'payment.success',
        'VERIFIED': 'payment.success',
        'FAILED': 'payment.failed',
        'REQUEST_FAILED': 'payment.failed',
        'CANCELLED': 'payment.failed',
        'CANCELED': 'payment.failed',
        'VERIFY_FAILED': 'payment.failed',
        'PAYMENT_REQUESTED': 'payment.pending',
      };
      const webhookEvent = webhookEventMap[targetState];
      if (webhookEvent && transaction.merchantId) {
        webhookService.trigger(transaction.merchantId, webhookEvent as any, {
          authority: transaction.authority,
          amount: transaction.amount,
          status: targetState,
          merchantOrderId: transaction.merchantOrderId,
          referenceNumber: transaction.referenceNumber,
          paidAt: transaction.paidAt?.toISOString(),
        }).catch(() => {});
      }
    } catch {
      // webhook import/trigger should never block payment flow
    }

    // Trigger notifications for terminal states
    try {
      const { notificationService } = require('../notifications/notification.service');
      const notificationMap: Record<string, { type: string; title: string; body: string }> = {
        'SUCCESS': { type: 'payment.success', title: 'پرداخت موفق', body: `تراکنش ${transaction.authority} به مبلغ ${transaction.amount} ریال با موفقیت انجام شد.` },
        'VERIFIED': { type: 'payment.success', title: 'پرداخت تایید شد', body: `تراکنش ${transaction.authority} به مبلغ ${transaction.amount} ریال تایید شد.` },
        'FAILED': { type: 'payment.failed', title: 'پرداخت ناموفق', body: `تراکنش ${transaction.authority} ناموفق بود.` },
        'REQUEST_FAILED': { type: 'payment.failed', title: 'خطای پرداخت', body: `درخواست پرداخت ${transaction.authority} با خطا مواجه شد.` },
        'CANCELLED': { type: 'payment.failed', title: 'پرداخت لغو شد', body: `تراکنش ${transaction.authority} توسط کاربر لغو شد.` },
        'CANCELED': { type: 'payment.failed', title: 'پرداخت لغو شد', body: `تراکنش ${transaction.authority} توسط کاربر لغو شد.` },
      };
      const notificationInfo = notificationMap[targetState];
      if (notificationInfo && transaction.merchantId) {
        notificationService.notify(
          transaction.merchantId,
          notificationInfo.type as any,
          notificationInfo.title,
          notificationInfo.body,
          { authority: transaction.authority, amount: transaction.amount, status: targetState },
        ).catch(() => {});
      }
    } catch {
      // notification should never block payment flow
    }

    return { success: true, transaction, message: 'وضعیت تراکنش به‌روزرسانی شد.' };
  }

  /**
   * Lightweight merchant list for the payment form dropdown.
   */
  async listMerchants(): Promise<{ merchantId: string; businessName: string; code: string }[]> {
    const merchants = await MerchantModel.find()
      .select('merchantId businessName code')
      .sort({ businessName: 1 })
      .lean();
    return merchants.map((m) => ({
      merchantId: m.merchantId,
      businessName: m.businessName,
      code: m.code,
    }));
  }

  /**
   * Lists all terminals across all gateways as a flat list for the payment form.
   */
  async listGatewaysWithTerminals(): Promise<{ gatewayId: string; displayName: string; providerCode: string; environment: string; terminals: { _id: string; terminalName: string; terminalId: string }[] }[]> {
    const gateways = await GatewayModel.find({ deletedAt: { $exists: false } }).sort({ priority: 1 }).lean();
    const result = [];
    for (const g of gateways) {
      const terminals = await GatewayTerminalModel.find({ gatewayId: String(g._id), deletedAt: { $exists: false } }).select('_id terminalName terminalId').lean();
      if (terminals.length > 0) {
        result.push({
          gatewayId: String(g._id),
          displayName: g.displayName,
          providerCode: g.providerCode,
          environment: g.environment,
          terminals: terminals.map((t) => ({ _id: t._id.toString(), terminalName: t.terminalName, terminalId: t.terminalId ?? '' })),
        });
      }
    }
    return result;
  }

  /**
   * Creates a payment request:
   * 1. Validates merchant
   * 2. Finds the gateway
   * 3. Generates authority
   * 4. Creates transaction
   * 5. Calls gateway driver
   * 6. Saves paymentUrl
   * 7. Returns result
   */
  async requestPayment(input: PaymentRequestInput): Promise<PaymentRequestResult> {
    if (input.idempotencyKey?.trim()) {
      return withPaymentLock(`request:${input.merchantId}:${input.idempotencyKey.trim()}`, () => this.requestPaymentInternal(input));
    }
    return this.requestPaymentInternal(input);
  }

  async requestPublicPayment(input: PublicPaymentRequestInput): Promise<PaymentRequestResult> {
    if (!input.merchant.isActive || input.merchant.status !== 'active') {
      return {
        success: false,
        authority: '',
        paymentUrl: '',
        code: 'MERCHANT_INACTIVE',
        message: 'پذیرنده فعال نیست.',
      };
    }

    const merchantReferences = [input.merchant.merchantId, String(input.merchant._id)].filter(Boolean);

    let selectedTerminal: { _id: unknown } | null = null;

    // 1. If merchant has a defaultTerminalId, try to use it directly
    if (input.merchant.defaultTerminalId) {
      const terminal = await GatewayTerminalModel.findOne({
        _id: input.merchant.defaultTerminalId,
        status: 'active',
        deletedAt: { $exists: false },
      }).lean();
      if (terminal) {
        const gateway = await GatewayModel.findOne({
          _id: terminal.gatewayId,
          status: 'online',
          deletedAt: { $exists: false },
        }).lean();
        if (gateway) {
          selectedTerminal = terminal;
        }
      }
    }

    // 2. If no terminal yet and merchant has a defaultGatewayId, find first active terminal on it
    if (!selectedTerminal && input.merchant.defaultGatewayId) {
      const gateway = await GatewayModel.findOne({
        _id: input.merchant.defaultGatewayId,
        status: 'online',
        deletedAt: { $exists: false },
      }).lean();
      if (gateway) {
        const terminal = await GatewayTerminalModel.findOne({
          gatewayId: String(gateway._id),
          status: 'active',
          deletedAt: { $exists: false },
        }).lean();
        if (terminal) {
          selectedTerminal = terminal;
        }
      }
    }

    // 3. Fallback: find gateways assigned to this merchant (or global), sorted by priority
    if (!selectedTerminal) {
      const gateways = await GatewayModel.find({
        $or: [
          { merchantAssignment: { $in: merchantReferences } },
          { merchantAssignment: { $size: 0 } },
        ],
        status: 'online',
        deletedAt: { $exists: false },
      }).sort({ priority: 1 }).lean();

      for (const gateway of gateways) {
        const terminal = await GatewayTerminalModel.findOne({
          gatewayId: String(gateway._id),
          status: 'active',
          deletedAt: { $exists: false },
        }).lean();
        if (terminal) {
          selectedTerminal = terminal;
          break;
        }
      }
    }

    if (!selectedTerminal) {
      return {
        success: false,
        authority: '',
        paymentUrl: '',
        code: 'NO_DEFAULT_GATEWAY',
        message: 'درگاه پرداخت پیش‌فرضی برای این پذیرنده تنظیم نشده است.',
      };
    }

    const result = await this.requestPayment({
      merchantId: input.merchant.merchantId,
      amount: input.amount,
      merchantOrderId: input.merchantOrderId,
      callbackUrl: input.internalCallbackUrl,
      resultRedirectUrl: input.callbackUrl,
      terminalId: String(selectedTerminal._id),
    });

    if (!result.success) {
      return { ...result, code: 'PAYMENT_CREATE_FAILED' };
    }
    return result;
  }

  private async requestPaymentInternal(input: PaymentRequestInput): Promise<PaymentRequestResult> {
    const cfg = getConfig();

    console.log(`[PAYMENT_FLOW] requestPaymentInternal: merchantId=${input.merchantId}, amount=${input.amount}, terminalId=${input.terminalId ?? 'auto'}, sandbox=${input.sandbox ?? false}`);

    // 1. Validate merchant — try by _id (ObjectId) first, then by merchantId (custom code)
    let merchant = await MerchantModel.findOne({
      _id: input.merchantId,
      deletedAt: { $exists: false },
    }).catch(() => null);
    if (!merchant) {
      merchant = await MerchantModel.findOne({
        merchantId: input.merchantId,
        deletedAt: { $exists: false },
      });
    }
    if (!merchant) {
      return { success: false, authority: '', paymentUrl: '', message: 'پذیرنده یافت نشد.' };
    }

    if (input.idempotencyKey?.trim()) {
      const existing = await TransactionModel.findOne({ merchantId: input.merchantId, idempotencyKey: input.idempotencyKey.trim() }).lean();
      if (existing) {
        return {
          success: existing.status !== 'REQUEST_FAILED',
          authority: existing.authority,
          paymentUrl: existing.paymentUrl ?? '',
          message: 'درخواست پرداخت قبلاً ثبت شده است.',
        };
      }
    }

    // 2. Resolve gateway — if a specific terminal is chosen, derive the gateway from it
    let gateway: any = null;
    let terminalId: string | undefined;
    let credentials: Record<string, any> = {};

    if (input.terminalId) {
      // Specific terminal requested → find its gateway
      const terminal = await GatewayTerminalModel.findOne({
        _id: input.terminalId,
        deletedAt: { $exists: false },
      });
      if (!terminal) {
        return { success: false, authority: '', paymentUrl: '', message: 'پایانه مورد نظر یافت نشد.' };
      }
      terminalId = terminal._id.toString();
      gateway = await GatewayModel.findOne({
        _id: terminal.gatewayId,
        deletedAt: { $exists: false },
      });
      if (!gateway) {
        return { success: false, authority: '', paymentUrl: '', message: 'درگاه پایانه یافت نشد.' };
      }
      if (!['active', 'pending'].includes(terminal.status)) {
        return { success: false, authority: '', paymentUrl: '', message: 'پایانه انتخاب‌شده فعال نیست.' };
      }
      if (terminal.credentials) {
        const decrypted = decryptJSON<Record<string, any>>(terminal.credentials);
        if (decrypted) credentials = decrypted;
      }
      // Merge terminal's own terminalId (the bank terminal number) into credentials
      // so the Mellat driver can use it. This is NOT inside the encrypted credentials.
      if (terminal.terminalId && !credentials.terminalId) {
        credentials.terminalId = terminal.terminalId;
      }
      // Merge terminal's merchantId into credentials for providers like ZarinPal
      // where merchantId is an "information" field, not part of the encrypted blob.
      if (terminal.merchantId && !credentials.merchantId) {
        credentials.merchantId = terminal.merchantId;
      }
    } else {
      // No specific terminal → find gateway by default config
      const gatewayCode = cfg.payment?.defaultGateway;
      if (gatewayCode) {
        gateway = await GatewayModel.findOne({
          providerCode: gatewayCode,
          deletedAt: { $exists: false },
        });
      }

      if (!gateway) {
        // Fallback: use any online production gateway (exclude dummy/sandbox)
        gateway = await GatewayModel.findOne({
          status: 'online',
          providerCode: { $ne: 'dummy' },
          environment: { $ne: 'sandbox' },
          deletedAt: { $exists: false },
        }).sort({ priority: 1 });
      }

      if (!gateway && !input.sandbox) {
        // No real gateway found and sandbox not explicitly requested — surface the error
        return {
          success: false,
          authority: '',
          paymentUrl: '',
          message: 'هیچ درگاه پرداخت فعالی برای این پذیرنده یافت نشد. لطفاً ابتدا یک درگاه پرداخت ایجاد و فعال کنید.',
        };
      }

      if (!gateway) {
        // Sandbox explicitly requested and no real gateway exists — create a virtual sandbox gateway
        gateway = await GatewayModel.create({
          gatewayId: new Types.ObjectId().toString(),
          code: 'GW-SANDBOX',
          name: 'درگاه آزمایشی',
          displayName: 'درگاه آزمایشی',
          provider: 'dummy',
          providerCode: 'dummy',
          type: 'bank',
          environment: 'sandbox',
          status: 'online',
          priority: 99,
          weight: 1,
          routingStrategy: 'priority',
          merchantAssignment: [],
          supportedCurrencies: ['IRR'],
          supportedMethods: ['card'],
          settlementAccount: '',
          merchantAccount: '',
          terminalIds: [],
          terminalCount: 0,
          apiEndpoint: '',
          verifyEndpoint: '',
          refundEndpoint: '',
          healthStatus: 'online',
          successRate: 0,
          failureRate: 0,
          avgResponseTime: 0,
          timeout: 30000,
          dailyLimit: 0,
          monthlyLimit: 0,
          maxTransaction: 0,
          minTransaction: 0,
          feeModel: 'percent',
          settlementDelay: 24,
          notes: [],
          createdBy: new Types.ObjectId(),
        });
      }

      // Auto-select terminal using gateway routing strategy
      if (gateway.environment !== 'sandbox' && !input.sandbox) {
        let allTerminals = await GatewayTerminalModel.find({
          gatewayId: String(gateway._id),
          status: 'active',
          deletedAt: { $exists: false },
        }).lean();

        // Respect merchant's assignedTerminals if mode is 'assigned'
        if (merchant.terminalRoutingMode === 'assigned' && merchant.assignedTerminals?.length) {
          const assignedIds = new Set(merchant.assignedTerminals.map(String));
          allTerminals = allTerminals.filter((t) => assignedIds.has(String(t._id)));
        }

        if (allTerminals.length > 0) {
          const selected = selectTerminal(
            allTerminals,
            gateway.routingStrategy || 'priority',
            String(gateway._id)
          );
          terminalId = String(selected._id);
          paymentsLog.info('Terminal selected by routing', {
            strategy: gateway.routingStrategy || 'priority',
            terminalId,
            terminalName: (selected as any).terminalName || selected.terminalId,
            totalCandidates: allTerminals.length,
            merchantRoutingMode: merchant.terminalRoutingMode || 'all',
          });
          if (selected.credentials) {
            const decrypted = decryptJSON<Record<string, any>>(selected.credentials);
            if (decrypted) credentials = decrypted;
          }
          // Merge terminal's own terminalId (the bank terminal number) into credentials
          if (selected.terminalId && !credentials.terminalId) {
            credentials.terminalId = selected.terminalId;
          }
          // Merge terminal's merchantId into credentials for providers like ZarinPal
          if (selected.merchantId && !credentials.merchantId) {
            credentials.merchantId = selected.merchantId;
          }
        }
      }
    }

    console.log(`[PAYMENT_FLOW] Gateway selected: _id=${gateway._id}, providerCode=${gateway.providerCode}, name=${gateway.displayName}, env=${gateway.environment}, status=${gateway.status}, terminalId=${terminalId ?? 'none'}`);

    // 3. Determine sandbox mode (explicit flag, or gateway environment)
    const driverContext = resolvePaymentDriverContext({
      gateway: {
        providerCode: gateway.providerCode,
        environment: gateway.environment,
      },
      inputSandbox: input.sandbox,
    });
    const isSandbox = driverContext.shouldUseSandboxFallback;

    console.log(`[PAYMENT_FLOW] Gateway resolved: providerCode=${gateway.providerCode}, gatewayEnv=${gateway.environment}, driverProviderCode=${driverContext.providerCode}, isSandbox=${isSandbox}, terminalId=${terminalId ?? 'none'}`);

    // 3.5. Enforce gateway limits
    if (!isSandbox) {
      // Check min/max transaction amount
      if (gateway.minTransaction > 0 && input.amount < gateway.minTransaction) {
        return { success: false, authority: '', paymentUrl: '', message: `مبلغ تراکنش کمتر از حداقل (${gateway.minTransaction.toLocaleString()} ریال) است.` };
      }
      if (gateway.maxTransaction > 0 && input.amount > gateway.maxTransaction) {
        return { success: false, authority: '', paymentUrl: '', message: `مبلغ تراکنش بیشتر از سقف (${gateway.maxTransaction.toLocaleString()} ریال) است.` };
      }

      // Check daily limit
      if (gateway.dailyLimit > 0) {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const dailyResult = await TransactionModel.aggregate([
          { $match: { gatewayId: String(gateway._id), status: { $in: ['SUCCESS', 'VERIFIED'] }, createdAt: { $gte: todayStart } } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]);
        const dailyTotal = dailyResult[0]?.total ?? 0;
        if (dailyTotal + input.amount > gateway.dailyLimit) {
          return { success: false, authority: '', paymentUrl: '', message: `سقف روزانه درگاه (${gateway.dailyLimit.toLocaleString()} ریال) پر شده است.` };
        }
      }

      // Check monthly limit
      if (gateway.monthlyLimit > 0) {
        const monthStart = new Date();
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);
        const monthlyResult = await TransactionModel.aggregate([
          { $match: { gatewayId: String(gateway._id), status: { $in: ['SUCCESS', 'VERIFIED'] }, createdAt: { $gte: monthStart } } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]);
        const monthlyTotal = monthlyResult[0]?.total ?? 0;
        if (monthlyTotal + input.amount > gateway.monthlyLimit) {
          return { success: false, authority: '', paymentUrl: '', message: `سقف ماهانه درگاه (${gateway.monthlyLimit.toLocaleString()} ریال) پر شده است.` };
        }
      }
    }

    // 4. Generate authority and a server-side numeric orderId (for Mellat & numeric-order providers)
    const authority = generateAuthority();
    const orderId = await generateNumericOrderId();

    // 4.5. Calculate fee based on gateway fee configuration
    let fee = 0;
    if (gateway.feePercentage > 0) {
      fee += Math.round((input.amount * gateway.feePercentage) / 100);
    }
    if (gateway.feeFixed > 0) {
      fee += gateway.feeFixed;
    }
    // Fee must never exceed the transaction amount
    if (fee > input.amount) {
      fee = input.amount;
    }

    // 5. Create transaction
    const transaction = await TransactionModel.create({
      merchantId: input.merchantId,
      merchantOrderId: input.merchantOrderId,
      gatewayId: String(gateway._id),
      terminalId,
      authority,
      orderId,
      idempotencyKey: input.idempotencyKey?.trim() || undefined,
      amount: input.amount,
      fee,
      status: 'CREATED',
      callbackUrl: input.callbackUrl,
      resultRedirectUrl: input.resultRedirectUrl,
      description: input.description,
    });

    await this.transitionPaymentState(String(transaction._id), 'PAYMENT_REQUESTED');
    await this.recordPaymentEvent({
      transactionId: String(transaction._id),
      merchantId: input.merchantId,
      terminalId,
      provider: gateway.providerCode,
      eventType: 'PAYMENT_CREATED',
      status: 'CREATED',
      metadata: { authority, amount: input.amount, callbackUrl: input.callbackUrl },
    });

    const driver = createDriver({
      providerCode: driverContext.providerCode,
      environment: driverContext.environment,
      credentials: isSandbox ? {} : credentials,
      baseUrl: `http://localhost:${cfg.server?.port ?? 3000}`,
    });

    console.log(`[PAYMENT_FLOW] Driver created: ${driver.constructor.name}, calling createPayment...`);

    const result = await driver.createPayment({
      amount: input.amount,
      authority,
      callbackUrl: input.callbackUrl,
      description: input.description,
      orderId,
    });

    console.log(`[PAYMENT_FLOW] createPayment result: success=${result.success}, hasPaymentUrl=${!!result.paymentUrl}, token=${result.token ? 'yes' : 'no'}, message=${result.message?.substring(0, 80)}`);

    await this.recordPaymentEvent({
      transactionId: String(transaction._id),
      merchantId: input.merchantId,
      terminalId,
      provider: gateway.providerCode,
      eventType: result.success ? 'PAYMENT_REQUEST_SUCCESS' : 'PAYMENT_REQUEST_FAILED',
      status: result.success ? 'PAYMENT_REQUESTED' : 'REQUEST_FAILED',
      providerCode: gateway.providerCode,
      providerMessage: result.message,
      errorType: result.success ? undefined : 'payment_request_error',
      errorMessage: result.success ? undefined : result.message,
      metadata: { amount: input.amount, sandbox: isSandbox, fallback: false },
      durationMs: 0,
    });

    // 7. Save paymentUrl and update status
    // NOTE: There is intentionally NO automatic sandbox fallback here. A production
    // PSP failure must surface to the frontend and must never degrade to a sandbox
    // payment. Sandbox is only ever used when explicitly requested.
    if (result.success) {
      transaction.paymentUrl = result.paymentUrl;
      if (result.token) transaction.referenceNumber = result.token;
      await this.transitionPaymentState(String(transaction._id), 'REDIRECTED_TO_BANK', {
        referenceNumber: result.token,
      });
      await this.recordPaymentEvent({
        transactionId: String(transaction._id),
        merchantId: input.merchantId,
        terminalId,
        provider: gateway.providerCode,
        eventType: 'REDIRECT_STARTED',
        status: 'REDIRECTED_TO_BANK',
        providerCode: gateway.providerCode,
        providerMessage: result.message,
        metadata: { paymentUrl: result.paymentUrl, fallback: false },
      });
      await transaction.save();

      await auditService.record({
        action: 'security_event',
        actor: new Types.ObjectId(input.merchantId),
        target: transaction._id as Types.ObjectId,
        metadata: { event: 'payment_request_created', authority, amount: input.amount, terminalId, sandbox: isSandbox },
        success: true,
      });

      return { success: true, authority, paymentUrl: result.paymentUrl, message: result.message };
    }

    await this.transitionPaymentState(String(transaction._id), 'REQUEST_FAILED');
    await this.recordPaymentEvent({
      transactionId: String(transaction._id),
      merchantId: input.merchantId,
      terminalId,
      provider: gateway.providerCode,
      eventType: 'PAYMENT_REQUEST_FAILED',
      status: 'REQUEST_FAILED',
      providerCode: gateway.providerCode,
      providerMessage: result.message,
      errorType: 'payment_request_error',
      errorMessage: result.message ?? 'خطا در ایجاد درخواست پرداخت.',
      metadata: {
        providerStatusCode: (result.details as any)?.statusCode,
        rawResponse: (result.details as any)?.rawResponse,
        details: result.details,
      },
    });

    return {
      success: false,
      authority,
      paymentUrl: '',
      message: result.message ?? 'خطا در ایجاد درخواست پرداخت.',
      details: result.details,
    };
  }

  /**
   * Handles callback from payment gateway
   */
  async handleCallback(params: {
    authority: string;
    status: string;
    referenceNumber?: string;
    orderId?: string;
  }): Promise<{ success: boolean; message: string; transaction?: any; code?: string }> {
    return withPaymentLock(`callback:${params.authority}`, () => this.handleCallbackInternal(params));
  }

  private async handleCallbackInternal(params: {
    authority: string;
    status: string;
    referenceNumber?: string;
    orderId?: string;
  }): Promise<{ success: boolean; message: string; transaction?: any; code?: string }> {
    if (!params.authority || !String(params.authority).trim()) {
      return { success: false, message: 'authority الزامی است.' };
    }
    if (!params.status || !String(params.status).trim()) {
      return { success: false, message: 'status callback الزامی است.' };
    }

    const transaction = await TransactionModel.findOne({ authority: params.authority })
      ?? await TransactionModel.findOne({ referenceNumber: params.authority });
    if (!transaction) {
      return { success: false, message: 'تراکنش یافت نشد.', code: 'PAYMENT_NOT_FOUND' };
    }

    const currentStatus = normalizePaymentState(transaction.status);
    if (currentStatus === 'SUCCESS' || currentStatus === 'VERIFIED') {
      return { success: true, transaction, message: 'تراکنش قبلاً تایید شده است.', code: 'ALREADY_COMPLETED' };
    }

    const hasCallbackAlready = await PaymentEventModel.exists({
      transactionId: String(transaction._id),
      eventType: 'CALLBACK_RECEIVED',
    });

    if (hasCallbackAlready) {
      return { success: currentStatus === 'CALLBACK_RECEIVED' || currentStatus === 'VERIFYING', transaction, message: 'callback تکراری است و نادیده گرفته شد.', code: 'DUPLICATE_CALLBACK' };
    }

    const isSuccess = params.status === 'OK' || params.status === '0';
    const isCanceled = params.status === 'Cancel';

    if (isSuccess) {
      if (!transaction.orderId && params.orderId && /^\d+$/.test(params.orderId)) {
        transaction.orderId = params.orderId;
        await transaction.save();
      }
      const transition = await this.transitionPaymentState(String(transaction._id), 'CALLBACK_RECEIVED', {
        paidAt: new Date(),
        ...(params.referenceNumber ? { referenceNumber: params.referenceNumber } : {}),
      });
      if (!transition.success) {
        return { success: false, message: transition.message };
      }
      await this.recordPaymentEvent({
        transactionId: String(transaction._id),
        merchantId: transaction.merchantId,
        terminalId: transaction.terminalId,
        provider: 'callback',
        eventType: 'CALLBACK_RECEIVED',
        status: 'CALLBACK_RECEIVED',
        providerMessage: 'callback successful',
        metadata: { status: params.status, referenceNumber: params.referenceNumber, authority: params.authority },
      });

      const verification = await this.verifyPayment(transaction.authority);
      return {
        success: verification.success,
        transaction: verification.transaction,
        message: verification.message,
        code: verification.success ? 'PAYMENT_VERIFIED' : 'VERIFY_FAILED',
      };
    }

    if (isCanceled) {
      const transition = await this.transitionPaymentState(String(transaction._id), 'CANCELLED');
      if (!transition.success) {
        return { success: false, message: transition.message };
      }
      await this.recordPaymentEvent({
        transactionId: String(transaction._id),
        merchantId: transaction.merchantId,
        terminalId: transaction.terminalId,
        provider: 'callback',
        eventType: 'PAYMENT_CANCELLED',
        status: 'CANCELLED',
        metadata: { status: params.status, authority: params.authority },
      });
      return { success: false, transaction, message: 'پرداخت لغو شد.', code: 'PAYMENT_CANCELLED' };
    }

    const transition = await this.transitionPaymentState(String(transaction._id), 'CALLBACK_FAILED');
    if (!transition.success) {
      return { success: false, message: transition.message };
    }
    await this.recordPaymentEvent({
      transactionId: String(transaction._id),
      merchantId: transaction.merchantId,
      terminalId: transaction.terminalId,
      provider: 'callback',
      eventType: 'CALLBACK_FAILED',
      status: 'CALLBACK_FAILED',
      errorType: 'callback_error',
      errorMessage: 'callback rejected',
      metadata: { status: params.status, authority: params.authority },
    });
    return { success: false, transaction, message: 'پرداخت ناموفق.', code: 'CALLBACK_FAILED' };
  }

  /**
   * Verifies a payment
   */
  async verifyPayment(authority: string, merchantId?: string): Promise<{
    success: boolean;
    transaction?: any;
    message: string;
  }> {
    return withPaymentLock(`verify:${authority}`, () => this.verifyPaymentInternal(authority, merchantId));
  }

  private async verifyPaymentInternal(authority: string, merchantId?: string): Promise<{
    success: boolean;
    transaction?: any;
    message: string;
  }> {
    paymentsLog.info('PAYMENT VERIFY SERVICE START', { authority });
    if (!authority || !String(authority).trim()) {
      paymentsLog.warn('PAYMENT VERIFY STOPPED: missing authority');
      return { success: false, message: 'authority الزامی است.' };
    }

    const transaction = await TransactionModel.findOne({
      authority,
      ...(merchantId ? { merchantId } : {}),
    });
    if (!transaction) {
      paymentsLog.warn('PAYMENT VERIFY STOPPED: transaction not found', { authority });
      return { success: false, message: 'تراکنش یافت نشد.' };
    }

    const currentStatus = normalizePaymentState(transaction.status);
    paymentsLog.info('PAYMENT VERIFY TRANSACTION', {
      authority,
      transactionId: String(transaction._id),
      status: transaction.status,
      normalizedStatus: currentStatus,
      orderId: transaction.orderId ?? null,
      referenceNumber: transaction.referenceNumber ?? null,
      gatewayId: transaction.gatewayId,
    });
    if (currentStatus === 'VERIFIED' || currentStatus === 'SUCCESS') {
      paymentsLog.info('PAYMENT VERIFY STOPPED: already completed', { authority, status: currentStatus });
      return { success: true, transaction, message: 'تراکنش قبلاً تایید شده.' };
    }

    if (
      currentStatus !== 'CALLBACK_RECEIVED' &&
      currentStatus !== 'REDIRECTED_TO_BANK' &&
      currentStatus !== 'VERIFY_FAILED' &&
      currentStatus !== 'VERIFYING'
    ) {
      paymentsLog.warn('PAYMENT VERIFY STOPPED: invalid transaction status', {
        authority,
        status: transaction.status,
        normalizedStatus: currentStatus,
      });
      return { success: false, transaction, message: 'تراکنش هنوز پرداخت نشده.' };
    }

    const verifyTransition = await this.transitionPaymentState(String(transaction._id), 'VERIFYING');
    if (!verifyTransition.success) {
      return { success: false, transaction, message: verifyTransition.message };
    }

    const cfg = getConfig();
    let credentials: Record<string, any> = {};
    let providerCode = 'dummy';
    let environment: 'production' | 'sandbox' = 'sandbox';

    const gateway = await GatewayModel.findOne({ _id: transaction.gatewayId });
    if (gateway) {
      providerCode = gateway.providerCode;
      environment = gateway.environment;

      if (gateway.environment === 'production') {
        // Verify with the same terminal used to create the payment. Selecting
        // the first active terminal can load different or empty credentials.
        const terminal = transaction.terminalId
          ? await GatewayTerminalModel.findOne({
              _id: transaction.terminalId,
              gatewayId: transaction.gatewayId,
              deletedAt: { $exists: false },
            })
          : await GatewayTerminalModel.findOne({
              gatewayId: transaction.gatewayId,
              status: 'active',
              deletedAt: { $exists: false },
            });
        if (terminal?.credentials) {
          const decrypted = decryptJSON<Record<string, any>>(terminal.credentials);
          if (decrypted) credentials = decrypted;
        }
        if (terminal?.terminalId && !credentials.terminalId) {
          credentials.terminalId = terminal.terminalId;
        }
        if (terminal?.merchantId && !credentials.merchantId) {
          credentials.merchantId = terminal.merchantId;
        }
        paymentsLog.info('PAYMENT VERIFY CREDENTIAL SOURCE', {
          authority,
          transactionTerminalId: transaction.terminalId ?? null,
          loadedTerminalId: terminal?._id ? String(terminal._id) : null,
          bankTerminalId: terminal?.terminalId ?? null,
          hasUsername: Boolean(credentials.username),
          hasPassword: Boolean(credentials.password),
          hasTerminalId: Boolean(credentials.terminalId),
          hasMerchantId: Boolean(credentials.merchantId),
        });
      }
    }

    const driver = createDriver({
      providerCode: environment === 'sandbox' ? 'dummy' : providerCode,
      environment,
      credentials,
      baseUrl: `http://localhost:${cfg.server?.port ?? 3000}`,
    });

    await this.recordPaymentEvent({
      transactionId: String(transaction._id),
      merchantId: transaction.merchantId,
      terminalId: transaction.terminalId,
      provider: gateway?.providerCode ?? 'dummy',
      eventType: 'VERIFY_REQUEST_SENT',
      status: 'VERIFYING',
      providerCode: gateway?.providerCode ?? 'dummy',
      providerMessage: 'درخواست تایید به ارائه‌دهنده ارسال شد.',
      metadata: {
        authority,
        amount: transaction.amount,
        orderId: transaction.orderId,
        request: { authority, amount: transaction.amount, orderId: transaction.orderId },
      },
    });

    const providerAuthority = transaction.referenceNumber ?? authority;
    const result = await driver.verifyPayment({
      authority: providerAuthority,
      amount: transaction.amount,
      orderId: transaction.orderId,
    });
    paymentsLog.info('PAYMENT VERIFY DRIVER RESULT', {
      authority,
      providerAuthority,
      orderId: transaction.orderId ?? null,
      success: result.success,
      providerCode: result.providerCode,
      statusCode: result.statusCode,
      message: result.message,
    });

    if (result.success) {
      const verifiedTransition = await this.transitionPaymentState(String(transaction._id), 'VERIFIED', {
        ...(result.referenceNumber ? { referenceNumber: result.referenceNumber } : {}),
        ...(result.gatewayTrackingCode ? { gatewayTrackingCode: result.gatewayTrackingCode } : {}),
      });
      if (!verifiedTransition.success) {
        return { success: false, transaction, message: verifiedTransition.message };
      }

      await this.recordPaymentEvent({
        transactionId: String(transaction._id),
        merchantId: transaction.merchantId,
        terminalId: transaction.terminalId,
        provider: gateway?.providerCode ?? 'dummy',
        eventType: 'VERIFY_SUCCESS',
        status: 'VERIFIED',
        providerCode: result.providerCode ?? gateway?.providerCode ?? 'dummy',
        providerMessage: result.message,
        metadata: {
          referenceNumber: result.referenceNumber,
          gatewayTrackingCode: result.gatewayTrackingCode,
          providerStatusCode: result.statusCode,
          rawResponse: result.rawResponse,
          details: result.details ?? result,
        },
      });

      const finalTransition = await this.transitionPaymentState(String(transaction._id), 'SUCCESS');
      if (!finalTransition.success) {
        return { success: false, transaction, message: finalTransition.message };
      }

      await this.recordPaymentEvent({
        transactionId: String(transaction._id),
        merchantId: transaction.merchantId,
        terminalId: transaction.terminalId,
        provider: gateway?.providerCode ?? 'dummy',
        eventType: 'PAYMENT_SUCCESS',
        status: 'SUCCESS',
        providerCode: result.providerCode ?? gateway?.providerCode ?? 'dummy',
        providerMessage: result.message,
        metadata: {
          referenceNumber: result.referenceNumber,
          gatewayTrackingCode: result.gatewayTrackingCode,
          providerStatusCode: result.statusCode,
          rawResponse: result.rawResponse,
        },
      });

      return { success: true, transaction: finalTransition.transaction ?? verifiedTransition.transaction, message: 'تراکنش تایید شد.' };
    }

    const retryable = isRetryableVerificationFailure(result.statusCode, result.message);
    const failedTransition = await this.transitionPaymentState(String(transaction._id), 'VERIFY_FAILED');
    if (!failedTransition.success) return { success: false, transaction, message: failedTransition.message };

    await this.recordPaymentEvent({
      transactionId: String(transaction._id),
      merchantId: transaction.merchantId,
      terminalId: transaction.terminalId,
      provider: gateway?.providerCode ?? 'dummy',
      eventType: 'VERIFY_FAILED',
      status: 'VERIFY_FAILED',
      providerCode: result.providerCode ?? gateway?.providerCode ?? 'dummy',
      errorType: retryable ? 'provider_timeout' : 'verification_error',
      errorMessage: result.message ?? 'خطای تایید.',
      metadata: {
        providerStatusCode: result.statusCode,
        rawResponse: result.rawResponse,
        parsedResponse: result.details?.parsedResponse,
        providerError: {
          category: retryable ? 'NETWORK_ERROR' : 'PROVIDER_ERROR',
          code: result.statusCode,
          message: result.message ?? 'خطای تایید.',
        },
        details: result.details ?? result,
      },
    });

    return { success: false, transaction, message: result.message ?? 'خطای تایید.' };
  }

  /**
   * Lists transactions
   */
  async list(filter: any, page = 1, pageSize = 20) {
    const query: any = {};
    if (filter.merchantId) {
      const ids = String(filter.merchantId).split(',').map((s: string) => s.trim()).filter(Boolean);
      query.merchantId = ids.length === 1 ? ids[0] : { $in: ids };
    }
    if (filter.gatewayId) {
      const ids = String(filter.gatewayId).split(',').map((s: string) => s.trim()).filter(Boolean);
      query.gatewayId = ids.length === 1 ? ids[0] : { $in: ids };
    }
    if (filter.terminalId) {
      const ids = String(filter.terminalId).split(',').map((s: string) => s.trim()).filter(Boolean);
      query.terminalId = ids.length === 1 ? ids[0] : { $in: ids };
    }
    if (filter.status) query.status = filter.status;
    if (filter.authority) query.authority = { $regex: filter.authority, $options: 'i' };

    if (filter.amountMin !== undefined && filter.amountMin !== '') {
      query.amount = { ...query.amount, $gte: Number(filter.amountMin) };
    }
    if (filter.amountMax !== undefined && filter.amountMax !== '') {
      query.amount = { ...query.amount, $lte: Number(filter.amountMax) };
    }

    if (filter.from || filter.to) {
      query.createdAt = {
        ...(filter.from ? { $gte: new Date(filter.from) } : {}),
        ...(filter.to ? { $lte: new Date(filter.to) } : {}),
      };
    }

    const [items, total] = await Promise.all([
      TransactionModel.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      TransactionModel.countDocuments(query),
    ]);

    return { items, total, page, pageSize };
  }

  /**
   * Gets transaction by authority
   */
  async getByAuthority(authority: string) {
    return TransactionModel.findOne({ authority }).lean();
  }

  async getByMerchantAuthority(authority: string, merchantId: string) {
    return TransactionModel.findOne({ authority, merchantId }).lean();
  }

  async getByOrderId(orderId: string): Promise<TransactionAttrs | null> {
    return TransactionModel.findOne({ orderId }).lean();
  }
}

export const paymentService = new PaymentService();
