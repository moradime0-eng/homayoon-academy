import { Types } from 'mongoose';
import {
  GatewayModel,
  GatewayDocument,
  GatewayAttrs,
  GatewayTerminalModel,
  GatewayTerminalAttrs,
  GatewayStatus,
} from './gateway.model';
import { RoutingRuleModel, RoutingRuleAttrs } from './routing-rule.model';
import { getConfig } from '../../platform/config/config';
import { encryptJSON, decryptJSON } from '../../platform/security/crypto';
import { auditService } from '../audit/audit.service';

function pad(n: number, width: number): string {
  const s = n.toString();
  return s.length >= width ? s : '0'.repeat(width - s.length) + s;
}

export class GatewayService {
  private async generateCode(): Promise<string> {
    const cfg = getConfig();
    const prefix = cfg.gateway?.codePrefix ?? 'GW-';
    const padLen = cfg.gateway?.codePadLength ?? 6;
    const counter = await GatewayCounterModel.findOneAndUpdate(
      { key: 'gateway_code' },
      { $inc: { seq: 1 }, $setOnInsert: { key: 'gateway_code' } },
      { upsert: true, new: true },
    );
    return `${prefix}${pad(counter.seq ?? 0, padLen)}`;
  }

  async list(filter: any, page = 1, pageSize = 20, sort: any = { priority: 1 }) {
    const query: any = { deletedAt: { $exists: false } };
    if (filter.q) {
      query.$or = [
        { name: { $regex: filter.q, $options: 'i' } },
        { displayName: { $regex: filter.q, $options: 'i' } },
        { code: { $regex: filter.q, $options: 'i' } },
        { provider: { $regex: filter.q, $options: 'i' } },
      ];
    }
    if (filter.status) query.status = filter.status;
    if (filter.provider) query.providerCode = filter.provider;
    if (filter.merchant) query.merchantAssignment = filter.merchant;
    if (filter.currency) query.supportedCurrencies = filter.currency;
    if (filter.environment) query.environment = filter.environment;
    if (filter.health) query.healthStatus = filter.health;

    const sortField = (filter.sort as string) || 'priority';
    const sortDir = (filter.sortDir as string) === 'desc' ? -1 : 1;
    const sortObj: any = { [sortField]: sortDir };

    const [items, total] = await Promise.all([
      GatewayModel.find(query).sort(sortObj).skip((page - 1) * pageSize).limit(pageSize).lean(),
      GatewayModel.countDocuments(query),
    ]);

    return { items, total, page, pageSize };
  }

  async getById(id: string): Promise<GatewayDocument | null> {
    return GatewayModel.findOne({ _id: id, deletedAt: { $exists: false } });
  }

  async create(data: Partial<GatewayAttrs>, actorId: string) {
    const code = await this.generateCode();
    const doc = await GatewayModel.create({
      gatewayId: new Types.ObjectId().toString(),
      code,
      name: data.name,
      displayName: data.displayName,
      provider: data.provider ?? data.providerCode,
      providerCode: data.providerCode,
      type: data.type ?? 'psp',
      environment: data.environment ?? 'production',
      status: data.status ?? 'offline',
      priority: data.priority ?? 1,
      weight: data.weight ?? 1,
      routingStrategy: data.routingStrategy ?? 'priority',
      merchantAssignment: data.merchantAssignment ?? [],
      supportedCurrencies: data.supportedCurrencies ?? ['IRR'],
      supportedMethods: data.supportedMethods ?? ['card'],
      settlementAccount: data.settlementAccount ?? '',
      merchantAccount: data.merchantAccount ?? '',
      terminalIds: [],
      terminalCount: 0,
      apiEndpoint: data.apiEndpoint ?? '',
      verifyEndpoint: data.verifyEndpoint ?? '',
      refundEndpoint: data.refundEndpoint ?? '',
      healthStatus: data.status === 'online' ? 'online' : 'offline',
      successRate: 0,
      failureRate: 0,
      avgResponseTime: 0,
      timeout: data.timeout ?? 30000,
      dailyLimit: data.dailyLimit ?? 0,
      monthlyLimit: data.monthlyLimit ?? 0,
      maxTransaction: data.maxTransaction ?? 0,
      minTransaction: data.minTransaction ?? 0,
      feeModel: data.feeModel ?? 'percent',
      settlementDelay: data.settlementDelay ?? 24,
      notes: [],
      metadata: data.metadata ?? {},
      createdBy: new Types.ObjectId(actorId),
    });

    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: doc._id as Types.ObjectId, metadata: { event: 'gateway_created', code }, success: true });
    return doc;
  }

  async update(id: string, data: Partial<GatewayAttrs>, actorId: string) {
    const before = await GatewayModel.findOne({ _id: id, deletedAt: { $exists: false } });
    if (!before) return null;
    delete (data as any).code;
    delete (data as any).gatewayId;
    delete (data as any).notes;
    const updated = await GatewayModel.findByIdAndUpdate(id, { $set: { ...data, updatedBy: new Types.ObjectId(actorId) } }, { new: true });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'gateway_updated' }, success: true });
    return updated;
  }

  async patchStatus(id: string, status: GatewayStatus, reason: string | undefined, actorId: string) {
    const current = await GatewayModel.findOne({ _id: id, deletedAt: { $exists: false } });
    if (!current) return null;
    const updated = await GatewayModel.findByIdAndUpdate(
      id,
      { $set: { status, healthStatus: status === 'online' ? 'online' : status === 'maintenance' ? 'maintenance' : 'offline', updatedBy: new Types.ObjectId(actorId) } },
      { new: true },
    );
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'gateway_status_changed', status, reason }, success: true });
    return updated;
  }

  async softDelete(id: string, actorId: string) {
    const updated = await GatewayModel.findOneAndUpdate(
      { _id: id, deletedAt: { $exists: false } },
      { $set: { deletedAt: new Date(), status: 'offline', healthStatus: 'offline', updatedBy: new Types.ObjectId(actorId) } },
      { new: true },
    );
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'gateway_deleted' }, success: true });
    return updated;
  }

  // Notes
  async listNotes(id: string) {
    const doc = await GatewayModel.findOne({ _id: id, deletedAt: { $exists: false } }, { notes: 1 });
    return doc?.notes?.filter((n) => !n.deleted) ?? [];
  }

  async addNote(id: string, note: { title: string; content: string; author: string }) {
    const _id = new Types.ObjectId();
    await GatewayModel.findByIdAndUpdate(id, { $push: { notes: { _id, title: note.title, content: note.content, author: new Types.ObjectId(note.author) } } });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(note.author), target: new Types.ObjectId(id), metadata: { event: 'gateway_note_added' }, success: true });
    return _id.toString();
  }

  async updateNote(id: string, noteId: string, note: { title?: string; content?: string }, actorId: string) {
    const set: any = {};
    if (note.title !== undefined) set['notes.$.title'] = note.title;
    if (note.content !== undefined) set['notes.$.content'] = note.content;
    await GatewayModel.updateOne({ _id: id, 'notes._id': new Types.ObjectId(noteId) }, { $set: set });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'gateway_note_updated' }, success: true });
  }

  async removeNote(id: string, noteId: string, actorId: string) {
    await GatewayModel.updateOne({ _id: id, 'notes._id': new Types.ObjectId(noteId) }, { $set: { 'notes.$.deleted': true } });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'gateway_note_removed' }, success: true });
  }

  // Terminals
  async listTerminals(gatewayId: string) {
    const terminals = await GatewayTerminalModel.find({ gatewayId, deletedAt: { $exists: false } }).lean();
    return terminals.map((t) => {
      const doc: any = { ...t };
      if (doc.credentials) {
        const decrypted = decryptJSON<Record<string, unknown>>(doc.credentials);
        if (decrypted) {
          // Spread decrypted credentials into the top level so the frontend form can populate them
          Object.assign(doc, decrypted);
        }
      }
      return doc;
    });
  }

  async addTerminal(gatewayId: string, data: Partial<GatewayTerminalAttrs>, actorId: string) {
    // Auto-generate terminalId for API-based providers that don't use one.
    if (!data.terminalId || !data.terminalId.trim()) {
      data.terminalId = `auto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    // Provider-specific required credentials.
    const creds = (data.credentials ?? {}) as Record<string, unknown>;
    if (data.psp === 'mellat') {
      if (!creds['username'] || !String(creds['username']).trim()) throw new Error('MELLAT_USERNAME_REQUIRED');
      if (!creds['password'] || !String(creds['password']).trim()) throw new Error('MELLAT_PASSWORD_REQUIRED');
    }
    const credentials = data.credentials ? encryptJSON(data.credentials) : undefined;
    try {
      const terminal = await GatewayTerminalModel.create({
        gatewayId,
        terminalId: data.terminalId,
        terminalName: data.terminalName ?? '',
        acceptorId: data.acceptorId ?? '',
        merchantId: data.merchantId ?? '',
        bankTerminalCode: data.bankTerminalCode ?? '',
        psp: data.psp ?? '',
        status: data.status ?? 'active',
        priority: data.priority ?? 1,
        weight: data.weight ?? 1,
        dailyLimit: data.dailyLimit ?? 0,
        successRate: data.successRate ?? 0,
        responseTime: data.responseTime ?? 0,
        credentials,
        config: data.config ?? {},
      });
      await this.recountTerminals(gatewayId);
      await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(gatewayId), metadata: { event: 'gateway_terminal_added', terminalId: (terminal as any).terminalId }, success: true });
      return terminal;
    } catch (err) {
      if ((err as any).name === 'ValidationError') {
        const fields = Object.keys((err as any).errors ?? {}).join('، ');
        throw new Error(`TERMINAL_VALIDATION_FAILED:${fields}`);
      }
      throw err;
    }
  }

  async updateTerminal(gatewayId: string, terminalId: string, data: Partial<GatewayTerminalAttrs>, actorId: string) {
    const set: Record<string, unknown> = { ...data };
    if (data.credentials) set.credentials = encryptJSON(data.credentials);
    const updated = await GatewayTerminalModel.findOneAndUpdate(
      { _id: terminalId, gatewayId, deletedAt: { $exists: false } },
      { $set: set },
      { new: true },
    );
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(gatewayId), metadata: { event: 'gateway_terminal_updated' }, success: true });
    return updated;
  }

  async removeTerminal(gatewayId: string, terminalId: string, actorId: string) {
    const updated = await GatewayTerminalModel.findOneAndUpdate(
      { _id: terminalId, gatewayId, deletedAt: { $exists: false } },
      { $set: { deletedAt: new Date() } },
      { new: true },
    );
    await this.recountTerminals(gatewayId);
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(gatewayId), metadata: { event: 'gateway_terminal_removed' }, success: true });
    return updated;
  }

  private async recountTerminals(gatewayId: string) {
    const count = await GatewayTerminalModel.countDocuments({ gatewayId, deletedAt: { $exists: false } });
    await GatewayModel.findByIdAndUpdate(gatewayId, { $set: { terminalCount: count } });
  }

  // Routing rules
  async listRoutingRules() {
    return RoutingRuleModel.find({ deletedAt: { $exists: false } }).sort({ priority: 1 }).lean();
  }

  async createRoutingRule(data: Partial<RoutingRuleAttrs>, actorId: string) {
    const doc = await RoutingRuleModel.create({
      name: data.name ?? 'Rule',
      strategy: data.strategy ?? 'priority',
      enabled: data.enabled ?? true,
      priority: data.priority ?? 1,
      gatewayIds: data.gatewayIds ?? [],
      backupGatewayId: data.backupGatewayId,
      conditions: data.conditions ?? [],
      createdBy: new Types.ObjectId(actorId),
    });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: doc._id as Types.ObjectId, metadata: { event: 'routing_rule_created' }, success: true });
    return doc;
  }

  async updateRoutingRule(ruleId: string, data: Partial<RoutingRuleAttrs>, actorId: string) {
    const updated = await RoutingRuleModel.findByIdAndUpdate(ruleId, { $set: { ...data, updatedBy: new Types.ObjectId(actorId) } }, { new: true });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(ruleId), metadata: { event: 'routing_rule_updated' }, success: true });
    return updated;
  }

  async removeRoutingRule(ruleId: string, actorId: string) {
    const updated = await RoutingRuleModel.findOneAndUpdate({ _id: ruleId, deletedAt: { $exists: false } }, { $set: { deletedAt: new Date() } }, { new: true });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(ruleId), metadata: { event: 'routing_rule_removed' }, success: true });
    return updated;
  }

  // Settlement
  async getSettlement(id: string) {
    const doc = await GatewayModel.findOne({ _id: id, deletedAt: { $exists: false } }, { settlementAccount: 1, settlementDelay: 1, feeModel: 1, merchantAccount: 1, supportedCurrencies: 1 });
    if (!doc) return null;
    return {
      settlementAccount: doc.settlementAccount,
      merchantAccount: doc.merchantAccount,
      settlementDelay: doc.settlementDelay,
      feeModel: doc.feeModel,
      currency: doc.supportedCurrencies?.[0] ?? 'IRT',
    };
  }

  async updateSettlement(id: string, data: any, actorId: string) {
    const set: any = {};
    if (data.settlementAccount !== undefined) set.settlementAccount = data.settlementAccount;
    if (data.merchantAccount !== undefined) set.merchantAccount = data.merchantAccount;
    if (data.settlementDelay !== undefined) set.settlementDelay = data.settlementDelay;
    if (data.feeModel !== undefined) set.feeModel = data.feeModel;
    if (data.currency !== undefined) set.supportedCurrencies = [data.currency];
    const updated = await GatewayModel.findByIdAndUpdate(id, { $set: { ...set, updatedBy: new Types.ObjectId(actorId) } }, { new: true });
    await auditService.record({ action: 'security_event', actor: new Types.ObjectId(actorId), target: new Types.ObjectId(id), metadata: { event: 'gateway_settlement_updated' }, success: true });
    return updated;
  }

  // Health (synthesized snapshot)
  async health(id: string) {
    const doc = await this.getById(id);
    if (!doc) return null;
    const now = new Date();
    return {
      gatewayId: doc.gatewayId,
      healthStatus: doc.healthStatus,
      apiStatus: doc.healthStatus,
      verifyStatus: doc.healthStatus,
      settlementStatus: doc.status === 'online' ? 'online' : 'offline',
      lastPing: now.toISOString(),
      responseTime: doc.avgResponseTime,
      errorRate: doc.failureRate,
      successRate: doc.successRate,
      uptime: doc.status === 'online' ? 99.9 : doc.status === 'degraded' ? 95.0 : 0,
    };
  }

  // Analytics (synthesized)
  async analytics(id: string) {
    const doc = await this.getById(id);
    if (!doc) return null;
    const series = (base: number, variance: number) =>
      Array.from({ length: 24 }, (_, i) => ({
        t: new Date(Date.now() - (23 - i) * 3600_000).toISOString(),
        value: Math.max(0, Math.round(base + Math.random() * variance)),
      }));
    return {
      revenueSeries: series(500000, 200000),
      transactionSeries: series(120, 60),
      responseTimeSeries: series(doc.avgResponseTime || 200, 80),
      failureReasons: [
        { reason: 'timeout', count: Math.round(doc.failureRate * 10) },
        { reason: 'insufficient_funds', count: Math.round(doc.failureRate * 6) },
        { reason: 'card_error', count: Math.round(doc.failureRate * 4) },
        { reason: 'duplicate', count: Math.round(doc.failureRate * 2) },
      ],
      providerComparison: [
        { provider: doc.providerCode, successRate: doc.successRate, volume: Math.round(doc.dailyLimit / 1000) },
      ],
      peakHours: Array.from({ length: 24 }, (_, h) => ({ hour: h, count: Math.round(20 + 80 * Math.sin((h / 24) * Math.PI)) })),
      successRate: doc.successRate,
    };
  }

  /**
   * Test connection to a gateway.
   * Sandbox mode: always succeeds (dummy driver).
   * Production mode: attempts a real API call using the gateway's driver.
   */
  async testConnection(gatewayId: string): Promise<{ success: boolean; message: string; details?: any }> {
    const gateway = await GatewayModel.findOne({ _id: gatewayId, deletedAt: { $exists: false } });
    if (!gateway) {
      return { success: false, message: 'درگاه یافت نشد.' };
    }

    // Sandbox mode — always succeeds (dummy driver)
    if (gateway.environment === 'sandbox') {
      await auditService.record({
        action: 'security_event',
        actor: new Types.ObjectId(),
        target: gateway._id as Types.ObjectId,
        metadata: { event: 'gateway_test_connection', mode: 'sandbox', success: true },
        success: true,
      });
      return {
        success: true,
        message: 'اتصال موفق (حالت آزمایشی). درگاه در حالت sandbox فعال است.',
        details: { mode: 'sandbox', provider: gateway.providerCode, driver: 'dummy' },
      };
    }

    // Production mode — attempt real connection
    let credentials: Record<string, any> = {};
    if (gateway.terminalIds?.length) {
      const terminal = await GatewayTerminalModel.findOne({
        gatewayId: String(gateway._id),
        status: 'active',
      });
      if (terminal?.credentials) {
        const decrypted = decryptJSON<Record<string, any>>(terminal.credentials);
        if (decrypted) credentials = decrypted;
      }
      if (terminal?.merchantId && !credentials.merchantId) {
        credentials.merchantId = terminal.merchantId;
      }
      if (terminal?.terminalId && !credentials.terminalId) {
        credentials.terminalId = terminal.terminalId;
      }
    }

    const cfg = getConfig();
    const { createDriver } = await import('../payment/drivers/index.js');
    const driver = createDriver({
      providerCode: gateway.providerCode,
      environment: gateway.environment,
      credentials,
      baseUrl: `http://localhost:${cfg.server?.port ?? 3000}`,
    });

    try {
      const result = await driver.verifyPayment({ authority: 'TEST-CONNECTION', amount: 1000 });

      await auditService.record({
        action: 'security_event',
        actor: new Types.ObjectId(),
        target: gateway._id as Types.ObjectId,
        metadata: { event: 'gateway_test_connection', mode: 'production', success: result.success, message: result.message },
        success: result.success,
      });

      if (result.success) {
        return {
          success: true,
          message: 'اتصال موفق. درگاه پرداخت فعال و قابل استفاده است.',
          details: { mode: 'production', provider: gateway.providerCode, driver: gateway.providerCode },
        };
      }

      return {
        success: false,
        message: `اتصال ناموفق: ${result.message ?? 'خطا در اتصال به درگاه پرداخت.'}`,
        details: { mode: 'production', provider: gateway.providerCode, error: result.message },
      };
    } catch (error) {
      const errMsg = (error as Error).message ?? 'خطای غیرمنتظره در اتصال به درگاه.';

      await auditService.record({
        action: 'security_event',
        actor: new Types.ObjectId(),
        target: gateway._id as Types.ObjectId,
        metadata: { event: 'gateway_test_connection', mode: 'production', success: false, error: errMsg },
        success: false,
      });

      return {
        success: false,
        message: `اتصال ناموفق: ${errMsg}`,
        details: { mode: 'production', provider: gateway.providerCode, error: errMsg },
      };
    }
  }

  // Dashboard summary (synthesized aggregates)
  async dashboardSummary() {
    const [gateways, total] = await Promise.all([
      GatewayModel.find({ deletedAt: { $exists: false } }).lean(),
      GatewayModel.countDocuments({ deletedAt: { $exists: false } }),
    ]);
    const online = gateways.filter((g) => g.status === 'online').length;
    const offline = gateways.filter((g) => g.status === 'offline').length;
    const maintenance = gateways.filter((g) => g.status === 'maintenance').length;
    const degraded = gateways.filter((g) => g.status === 'degraded').length;
    const distribution = new Map<string, number>();
    gateways.forEach((g) => distribution.set(g.providerCode, (distribution.get(g.providerCode) ?? 0) + 1));

    const series = (base: number) =>
      Array.from({ length: 24 }, (_, i) => ({
        t: new Date(Date.now() - (23 - i) * 3600_000).toISOString(),
        value: Math.max(0, Math.round(base + Math.random() * base * 0.4)),
      }));

    return {
      totalGateways: total,
      online,
      offline,
      maintenance: maintenance + degraded,
      transactionsToday: Math.round(online * 340 + Math.random() * 500),
      successRate: total ? Math.round((gateways.reduce((s, g) => s + g.successRate, 0) / total) * 10) / 10 : 0,
      avgResponseTime: total ? Math.round(gateways.reduce((s, g) => s + g.avgResponseTime, 0) / total) : 0,
      revenue: Math.round(online * 1_200_000 + Math.random() * 2_000_000),
      transactionsSeries: series(300),
      distribution: Array.from(distribution.entries()).map(([provider, count]) => ({ provider, count })),
      responseTimeSeries: series(200),
      failuresSeries: series(20),
      successRateSeries: series(90),
      recentAlerts: gateways
        .filter((g) => g.status !== 'online')
        .slice(0, 5)
        .map((g, i) => ({
          _id: g._id.toString(),
          gatewayId: g.gatewayId,
          severity: g.status === 'offline' ? 'critical' : 'warning',
          message: g.status === 'offline' ? `Gateway ${g.displayName} is offline` : `Gateway ${g.displayName} is in ${g.status}`,
          at: new Date(Date.now() - i * 600_000).toISOString(),
        })),
    };
  }
}

// Counter model (kept in same file to avoid extra module)
import { Schema, model } from 'mongoose';
const GatewayCounterSchema = new Schema({ key: String, seq: Number }, { timestamps: true });
const GatewayCounterModel = model('GatewayCounter', GatewayCounterSchema);

export const gatewayService = new GatewayService();
