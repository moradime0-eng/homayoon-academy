import { getConfig } from '../../platform/config/config';
import { SettingsModel } from '../settings/settings.model';
import { runSettlementPreparation } from './settlement.service';
import { appLog } from '../../platform/logging/logger';

/**
 * Settlement job: reads the configured time from Settings and runs settlement preparation.
 * This function is called by the scheduler.
 */
export async function settlementJob(): Promise<void> {
  const cfg = getConfig();

  // Settings is the runtime switch; config remains the fallback when the
  // database is unavailable during startup or maintenance.
  try {
    const settings = await SettingsModel.findOne().lean();
    if (settings && settings.settlementEnabled === false) {
      appLog.info('Settlement is disabled in Settings, skipping', {
        job: 'prepare_daily_settlements',
      });
      return;
    }
    if (settings) {
      await runSettlementPreparation();
      return;
    }
  } catch {
    // If Settings fetch fails, fall back to config value
  }

  if (!cfg.settlement.enabled) {
    appLog.info('Settlement is disabled in config, skipping', {
      job: 'prepare_daily_settlements',
    });
    return;
  }

  try {
    const result = await runSettlementPreparation();
    if (result.skipped) {
      appLog.info('Settlement job skipped (already prepared)', {
        job: 'prepare_daily_settlements',
        businessDate: result.businessDate,
      });
    } else {
      appLog.info('Settlement job completed', {
        job: 'prepare_daily_settlements',
        businessDate: result.businessDate,
        batches: result.batches.length,
        totalTransactions: result.eligibleCount,
      });
    }
  } catch (err) {
    appLog.error('Settlement job failed', {
      job: 'prepare_daily_settlements',
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * Reads the settlement time from the Settings model.
 * Falls back to config if Settings not available.
 */
export async function getSettlementSchedule(): Promise<string> {
  try {
    const settings = await SettingsModel.findOne().lean();
    if (settings?.settlementHour) {
      const [h, m] = settings.settlementHour.split(':');
      return `${m} ${h} * * *`;
    }
  } catch {
    // ignore — fall back to config
  }
  const cfg = getConfig();
  const [h, m] = cfg.settlement.hour.split(':');
  return `${m} ${h} * * *`;
}
