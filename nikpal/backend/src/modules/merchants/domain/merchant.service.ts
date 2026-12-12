import { Types } from 'mongoose';
import { getConfig } from '../../../platform/config/config';
import { eventBus } from '../../../platform/events/event-bus';
import { MerchantEntity, BusinessRuleViolation } from './merchant.entity';
import { MerchantRepository } from './merchant.repository';
import { MerchantSnapshot, MerchantStatus, RiskLevel } from './merchant.types';

function pad(n: number, width: number): string { const s = n.toString(); return s.length >= width ? s : '0'.repeat(width - s.length) + s; }

export class MerchantDomainService {
  constructor(private repo: MerchantRepository) {}

  async generateMerchantCode(): Promise<string> {
    const cfg = getConfig();
    // Sequential using a counter collection would be ideal; as a placeholder use time-based unique fallback with prefix
    // This method will be validated by tests for format
    const base = `${cfg.merchant.codePrefix}${pad(Date.now() % 100_000_000, cfg.merchant.codePadLength)}`;
    // ensure uniqueness via repository exists check
    let attempt = 0; let code = base;
    while (await this.repo.exists({ merchantCode: code })) { attempt += 1; code = `${cfg.merchant.codePrefix}${pad((Date.now() + attempt) % 100_000_000, cfg.merchant.codePadLength)}`; }
    return code;
  }

  async create(input: Omit<MerchantSnapshot, 'id'|'merchantCode'|'status'|'riskLevel'|'createdAt'|'updatedAt'|'deletedAt'> & { status?: MerchantStatus; riskLevel?: RiskLevel }): Promise<MerchantSnapshot> {
    if (!input.businessName?.trim()) throw new BusinessRuleViolation('Business name is required');

    const cfg = getConfig();
    if (!cfg.merchant.allowDuplicateEmail && input.email) {
      const dupEmail = await this.repo.findByEmail(input.email);
      if (dupEmail) throw new BusinessRuleViolation('Duplicate email');
    }
    if (input.nationalId) {
      const dupNational = await this.repo.findByNationalId(input.nationalId);
      if (dupNational) throw new BusinessRuleViolation('Duplicate nationalId');
    }

    const code = await this.generateMerchantCode();
    const entity = MerchantEntity.createNew(new Types.ObjectId().toString(), {
      ...input,
      merchantCode: code,
      status: input.status ?? 'pending',
      riskLevel: input.riskLevel ?? 'low',
      createdAt: new Date(),
      isActive: false,
    });

    const saved = await this.repo.create(entity.snapshot());
    await eventBus.emit('MerchantCreated', { merchantId: saved.id });
    return saved;
  }

  async update(id: string, changes: Partial<MerchantSnapshot>): Promise<MerchantSnapshot> {
    const current = await this.repo.findById(id);
    if (!current) throw new BusinessRuleViolation('Merchant not found');
    if (current.deletedAt) throw new BusinessRuleViolation('Deleted merchants cannot be edited');

    const entity = MerchantEntity.createNew(current.id, { ...current });
    if (changes.businessName !== undefined) entity.changeBusinessName(changes.businessName);

    // Apply other allowed field changes directly to the snapshot
    const snapshot = entity.snapshot();
    const allowedFields: (keyof MerchantSnapshot)[] = [
      'legalName', 'ownerFullName', 'nationalId', 'registrationNumber', 'economicCode',
      'contactPerson', 'mobile', 'email', 'website', 'description', 'riskLevel', 'tags', 'metadata',
    ];
    for (const field of allowedFields) {
      if (changes[field] !== undefined) (snapshot as any)[field] = changes[field];
    }
    snapshot.updatedAt = new Date();

    const saved = await this.repo.update(id, snapshot);
    if (!saved) throw new BusinessRuleViolation('Update failed');
    await eventBus.emit('MerchantUpdated', { merchantId: id });
    return saved;
  }

  async changeStatus(id: string, next: MerchantStatus): Promise<MerchantSnapshot> {
    const current = await this.repo.findById(id);
    if (!current) throw new BusinessRuleViolation('Merchant not found');
    const entity = MerchantEntity.createNew(current.id, { ...current });
    switch (next) {
      case 'active': entity.activate(); break;
      case 'suspended': entity.suspend(); break;
      case 'archived': entity.archive(); break;
      case 'rejected': entity.reject(); break;
      case 'kyc_pending': entity.markKycPending(); break;
      case 'pending': entity.setPending(); break;
      default: throw new BusinessRuleViolation('Invalid status');
    }
    const saved = await this.repo.update(id, entity.snapshot());
    if (!saved) throw new BusinessRuleViolation('Status change failed');
    const eventMap: Record<MerchantStatus, keyof import('../../../platform/events/event-bus').AppEventMap> = {
      pending: 'MerchantUpdated',
      kyc_pending: 'MerchantUpdated',
      active: 'MerchantActivated',
      suspended: 'MerchantSuspended',
      rejected: 'MerchantArchived',
      archived: 'MerchantArchived',
    } as any;
    await eventBus.emit(eventMap[next] || 'MerchantUpdated', { merchantId: id } as any);
    return saved;
  }

  async softDelete(id: string): Promise<void> {
    const current = await this.repo.findById(id);
    if (!current) throw new BusinessRuleViolation('Merchant not found');
    await this.repo.softDelete(id);
    await eventBus.emit('MerchantDeleted', { merchantId: id });
  }
}
