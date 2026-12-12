// Must be the first import: the migration runs via plain `node dist/...`,
// which does not load .env on its own.
import '../platform/config/load-env';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { SettlementBatchModel } from '../modules/settlements/settlement-batch.model';
import { PermissionModel } from '../modules/permissions/permission.model';

async function migrate(): Promise<void> {
  await connectDatabase();

  const permissions = [
    { key: 'settlement.confirm', name: 'Confirm settlements', module: 'settlement' },
    { key: 'settlement.reconciliation.view', name: 'View settlement reconciliation', module: 'settlement' },
    { key: 'settlement.reconciliation.review', name: 'Resolve settlement reconciliation', module: 'settlement' },
  ];
  for (const permission of permissions) {
    await PermissionModel.updateOne({ key: permission.key }, { $setOnInsert: permission }, { upsert: true });
  }

  await SettlementBatchModel.updateMany(
    { expectedAmount: { $exists: false } },
    [{ $set: { expectedAmount: '$amount' } }],
  );

  await SettlementBatchModel.updateMany(
    {
      status: 'SETTLED',
      actualSettledAmount: { $exists: false },
    },
    [{
      $set: {
        actualSettledAmount: '$amount',
        discrepancyAmount: 0,
        reconciliationStatus: 'MATCHED',
      },
    }],
  );
}

migrate()
  .then(async () => {
    await disconnectDatabase();
    console.log('Settlement reconciliation migration completed.');
  })
  .catch(async (error) => {
    console.error('Settlement reconciliation migration failed.', error);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
