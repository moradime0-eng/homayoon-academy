import { MerchantProps, MerchantSnapshot, MerchantStatus, RiskLevel } from './merchant.types';

export class BusinessRuleViolation extends Error {
  constructor(message: string) { super(message); this.name = 'BusinessRuleViolation'; }
}

export class MerchantEntity {
  private _id: string;
  private props: MerchantProps;

  private constructor(id: string, props: MerchantProps) {
    this._id = id;
    this.props = { ...props, tags: props.tags ?? [], isActive: props.isActive ?? false };
  }

  static createNew(id: string, props: Omit<MerchantProps, 'status' | 'riskLevel' | 'createdAt' | 'isActive'> & { status?: MerchantStatus; riskLevel?: RiskLevel; createdAt?: Date; isActive?: boolean }): MerchantEntity {
    if (!props.businessName?.trim()) throw new BusinessRuleViolation('Business name is required');
    const now = props.createdAt ?? new Date();
    return new MerchantEntity(id, {
      ...props,
      status: props.status ?? 'pending',
      riskLevel: props.riskLevel ?? 'low',
      isActive: props.isActive ?? false,
      createdAt: now,
      deletedAt: null,
    });
  }

  snapshot(): MerchantSnapshot { return { id: this._id, ...this.props }; }

  get id() { return this._id; }
  get merchantCode() { return this.props.merchantCode; }
  get status() { return this.props.status; }
  get isDeleted() { return !!this.props.deletedAt; }
  get isArchived() { return this.props.status === 'archived'; }

  changeBusinessName(next: string) {
    if (this.isDeleted) throw new BusinessRuleViolation('Deleted merchants cannot be edited');
    if (!next?.trim()) throw new BusinessRuleViolation('Business name is required');
    this.props.businessName = next.trim();
    this.touch();
  }

  archive() {
    if (this.isDeleted) throw new BusinessRuleViolation('Deleted merchants cannot be edited');
    this.props.status = 'archived';
    this.props.isActive = false;
    this.touch();
  }

  reject() {
    if (this.isDeleted) throw new BusinessRuleViolation('Deleted merchants cannot be edited');
    this.props.status = 'rejected';
    this.props.isActive = false;
    this.touch();
  }

  suspend() {
    if (this.isDeleted) throw new BusinessRuleViolation('Deleted merchants cannot be edited');
    this.props.status = 'suspended';
    this.props.isActive = false;
    this.touch();
  }

  activate() {
    if (this.isDeleted) throw new BusinessRuleViolation('Deleted merchants cannot be edited');
    if (this.props.status === 'archived') throw new BusinessRuleViolation('Archived merchants cannot be activated directly');
    if (this.props.status === 'rejected') throw new BusinessRuleViolation('Rejected merchants require manual review before activation');
    this.props.status = 'active';
    this.props.isActive = true;
    this.touch();
  }

  markKycPending() {
    if (this.isDeleted) throw new BusinessRuleViolation('Deleted merchants cannot be edited');
    this.props.status = 'kyc_pending';
    this.touch();
  }

  setPending() {
    if (this.isDeleted) throw new BusinessRuleViolation('Deleted merchants cannot be edited');
    this.props.status = 'pending';
    this.touch();
  }

  enableSandbox() { this.props.isSandboxEnabled = true; this.touch(); }
  disableSandbox() {
    if (this.props.isSandboxEnabled && !this.props.isActive) return; // allowed to disable when inactive
    // rule: Sandbox merchants cannot be marked production-only directly if policy enforces dual-mode
    // For now prevent disabling sandbox when active
    if (this.props.isActive) throw new BusinessRuleViolation('Sandbox cannot be disabled while active');
    this.props.isSandboxEnabled = false;
    this.touch();
  }

  softDelete() {
    if (this.isDeleted) return;
    this.props.deletedAt = new Date();
  }

  restore() {
    if (!this.isDeleted) return;
    this.props.deletedAt = null;
    this.touch();
  }

  private touch() { this.props.updatedAt = new Date(); }
}
