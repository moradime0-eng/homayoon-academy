import { MerchantSnapshot } from './merchant.types';

export interface MerchantRepository {
  create(data: Omit<MerchantSnapshot, 'id'|'createdAt'|'updatedAt'|'deletedAt'> & { id?: string }): Promise<MerchantSnapshot>;
  update(id: string, changes: Partial<MerchantSnapshot>): Promise<MerchantSnapshot | null>;
  findById(id: string): Promise<MerchantSnapshot | null>;
  findByCode(code: string): Promise<MerchantSnapshot | null>;
  findByEmail(email: string): Promise<MerchantSnapshot | null>;
  findByNationalId(nationalId: string): Promise<MerchantSnapshot | null>;
  list(filter: any, options: { page: number; pageSize: number; includeDeleted?: boolean }): Promise<{ items: MerchantSnapshot[]; total: number }>;
  softDelete(id: string): Promise<boolean>;
  restore(id: string): Promise<boolean>;
  exists(filter: Partial<MerchantSnapshot>): Promise<boolean>;
}
