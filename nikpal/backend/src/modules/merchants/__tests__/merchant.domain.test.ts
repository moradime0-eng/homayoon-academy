import { MerchantDomainService } from '../domain/merchant.service';
import { MerchantRepository } from '../domain/merchant.repository';
import { MerchantSnapshot } from '../domain/merchant.types';

class InMemoryRepo implements MerchantRepository {
  data = new Map<string, MerchantSnapshot>();
  async create(d: any) { const id = d.id || String(this.data.size + 1); const snap = { id, ...d, createdAt: new Date(), deletedAt: null }; this.data.set(id, snap as any); return snap as any; }
  async update(id: string, c: any) { const cur = this.data.get(id); if (!cur) return null; const next = { ...cur, ...c }; this.data.set(id, next); return next as any; }
  async findById(id: string) { return this.data.get(id) || null; }
  async findByCode(code: string) { return [...this.data.values()].find(d => d.merchantCode === code && !d.deletedAt) || null; }
  async findByEmail(email: string) { return [...this.data.values()].find(d => d.email === email && !d.deletedAt) || null; }
  async findByNationalId(nationalId: string) { return [...this.data.values()].find(d => d.nationalId === nationalId && !d.deletedAt) || null; }
  async list() { return { items: [...this.data.values()], total: this.data.size }; }
  async softDelete(id: string) { const cur = this.data.get(id); if (!cur) return false; cur.deletedAt = new Date(); this.data.set(id, cur); return true; }
  async restore(id: string) { const cur = this.data.get(id); if (!cur) return false; cur.deletedAt = null as any; this.data.set(id, cur); return true; }
  async exists(filter: Partial<MerchantSnapshot>) { return [...this.data.values()].some(d => Object.entries(filter).every(([k,v]) => (d as any)[k] === v)); }
}

describe('Merchant domain', () => {
  it('generates merchant code with NKP- prefix and pad', async () => {
    const svc = new MerchantDomainService(new InMemoryRepo());
    const code = await svc.generateMerchantCode();
    expect(code.startsWith('NKP-')).toBe(true);
    expect(code.split('-')[1].length).toBeGreaterThanOrEqual(8);
  });

  it('enforces soft delete', async () => {
    const repo = new InMemoryRepo();
    const svc = new MerchantDomainService(repo);
    const m = await svc.create({
      businessName: 'شرکت توسعه نرم افزار پارس', legalName: 'پارس', ownerFullName: 'علی رضایی', nationalId: '0012345678', email: 'test@example.com', mobile: '09123456789', createdBy: 'u1', tags: []
    } as any);
    await svc.softDelete(m.id);
    const found = await repo.findById(m.id);
    expect(found?.deletedAt).toBeTruthy();
  });

  it('rejects invalid status transitions (archived -> active)', async () => {
    const repo = new InMemoryRepo();
    const svc = new MerchantDomainService(repo);
    const m = await svc.create({ businessName: 'الف', legalName: 'الف', ownerFullName: 'ب', nationalId: '0012345678', email: 'a@a.com', mobile: '09111111111', createdBy: 'u1', tags: [] } as any);
    await repo.update(m.id, { status: 'archived' });
    await expect(svc.changeStatus(m.id, 'active' as any)).rejects.toThrow();
  });
});
