import { Schema, model, HydratedDocument } from 'mongoose';
import { MerchantRepository } from '../domain/merchant.repository';
import { MerchantSnapshot, RiskLevel, MerchantStatus } from '../domain/merchant.types';

interface MerchantDoc extends Omit<MerchantSnapshot, 'id'> { _id: any }

const schema = new Schema<MerchantDoc>({
  merchantCode: { type: String, required: true, unique: true, index: true },
  businessName: { type: String, required: true, index: true },
  legalName: { type: String, required: true },
  ownerFullName: { type: String, required: true },
  nationalId: { type: String, required: true, index: true },
  registrationNumber: { type: String },
  economicCode: { type: String },
  email: { type: String, required: true, index: true },
  mobile: { type: String, required: true, index: true },
  contactPerson: { type: String, required: true },
  website: { type: String },
  description: { type: String },
  logo: { key: String, url: String, size: Number, contentType: String, width: Number, height: Number },
  status: { type: String, enum: ['pending','kyc_pending','active','suspended','rejected','archived'], default: 'pending', index: true },
  riskLevel: { type: String, enum: ['low','medium','high','critical'], default: 'low', index: true },
  isSandboxEnabled: { type: Boolean, default: false },
  isActive: { type: Boolean, default: false },
  tags: { type: [String], default: [] },
  metadata: { type: Schema.Types.Mixed },
  createdBy: { type: String, required: true },
  updatedBy: { type: String },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date },
  deletedAt: { type: Date, index: true, default: null },
}, { timestamps: false });

schema.index({ createdAt: -1 });

const MerchantMongoModel = model<MerchantDoc>('MerchantDomain', schema);

function toSnapshot(doc: HydratedDocument<MerchantDoc>): MerchantSnapshot {
  const { _id, ...rest } = doc.toObject();
  return { id: String(_id), ...rest } as MerchantSnapshot;
}

export class MerchantMongoRepository implements MerchantRepository {
  async create(data: Omit<MerchantSnapshot, 'id'|'createdAt'|'updatedAt'|'deletedAt'> & { id?: string; }): Promise<MerchantSnapshot> {
    const created = await MerchantMongoModel.create({ ...data, createdAt: new Date(), deletedAt: null });
    return toSnapshot(created);
  }
  async update(id: string, changes: Partial<MerchantSnapshot>): Promise<MerchantSnapshot | null> {
    const updated = await MerchantMongoModel.findByIdAndUpdate(id, { $set: changes }, { new: true });
    return updated ? toSnapshot(updated) : null;
  }
  async findById(id: string): Promise<MerchantSnapshot | null> {
    const doc = await MerchantMongoModel.findById(id);
    return doc ? toSnapshot(doc) : null;
  }
  async findByCode(code: string): Promise<MerchantSnapshot | null> {
    const doc = await MerchantMongoModel.findOne({ merchantCode: code, deletedAt: null });
    return doc ? toSnapshot(doc) : null;
  }
  async findByEmail(email: string): Promise<MerchantSnapshot | null> {
    const doc = await MerchantMongoModel.findOne({ email, deletedAt: null });
    return doc ? toSnapshot(doc) : null;
  }
  async findByNationalId(nationalId: string): Promise<MerchantSnapshot | null> {
    const doc = await MerchantMongoModel.findOne({ nationalId, deletedAt: null });
    return doc ? toSnapshot(doc) : null;
  }
  async list(filter: any, options: { page: number; pageSize: number; includeDeleted?: boolean; }): Promise<{ items: MerchantSnapshot[]; total: number; }> {
    const q: any = { ...(options.includeDeleted ? {} : { deletedAt: null }) };
    if (filter.q) q.businessName = { $regex: filter.q, $options: 'i' };
    if (filter.status) q.status = filter.status;
    const [items, total] = await Promise.all([
      MerchantMongoModel.find(q).skip((options.page - 1) * options.pageSize).limit(options.pageSize),
      MerchantMongoModel.countDocuments(q),
    ]);
    return { items: items.map(toSnapshot), total };
  }
  async softDelete(id: string): Promise<boolean> {
    const res = await MerchantMongoModel.findByIdAndUpdate(id, { $set: { deletedAt: new Date() } });
    return !!res;
  }
  async restore(id: string): Promise<boolean> {
    const res = await MerchantMongoModel.findByIdAndUpdate(id, { $set: { deletedAt: null } });
    return !!res;
  }
  async exists(filter: Partial<MerchantSnapshot>): Promise<boolean> {
    const doc = await MerchantMongoModel.exists(filter as any);
    return !!doc;
  }
}
