import mongoose from 'mongoose';
import { systemLog } from '../platform/logging/logger';
import { getConfig } from '../platform/config/config';
import { SettlementBatchModel } from '../modules/settlements/settlement-batch.model';

export async function connectDatabase(uri = getConfig().database.mongoUri): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  // Remove obsolete unique settlement index from databases created by older versions.
  await SettlementBatchModel.syncIndexes();
  systemLog.info('MongoDB connected');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
