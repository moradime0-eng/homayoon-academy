import { Types } from 'mongoose';
import { AuditAction, AuditLogModel } from './audit-log.model';

export interface AuditInput {
  action: AuditAction;
  actor?: Types.ObjectId;
  target?: Types.ObjectId;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  success: boolean;
}

export class AuditService {
  async record(input: AuditInput): Promise<void> {
    await AuditLogModel.create(input);
  }

  async query(filter: { target?: Types.ObjectId; action?: AuditAction; limit?: number }): Promise<any[]> {
    const q: any = {};
    if (filter.target) q.target = filter.target;
    if (filter.action) q.action = filter.action;
    return AuditLogModel.find(q).sort({ createdAt: -1 }).limit(filter.limit ?? 50).lean();
  }
}

export const auditService = new AuditService();
