import cron, { ScheduledTask } from 'node-cron';
import { getConfig } from '../config/config';
import { systemLog } from '../logging/logger';

export class Scheduler {
  private tasks: Array<{ name: string; schedule: string; job: () => Promise<void> | void }> = [];
  private scheduledJobs: ScheduledTask[] = [];

  register(name: string, schedule: string, job: () => Promise<void> | void): void {
    const idx = this.tasks.findIndex((t) => t.name === name);
    if (idx >= 0) this.tasks.splice(idx, 1);
    this.tasks.push({ name, schedule, job });
    // If already running, schedule this new job immediately
    if (this.scheduledJobs.length > 0) {
      this.scheduleOne(this.tasks[this.tasks.length - 1]);
    }
  }

  start(): void {
    // Stop any previously scheduled jobs to prevent duplicates
    for (const j of this.scheduledJobs) {
      try { j.stop(); } catch { /* ignore */ }
    }
    this.scheduledJobs = [];

    for (const t of this.tasks) {
      this.scheduleOne(t);
    }
    systemLog.info(`Scheduler started with ${this.tasks.length} jobs`, {
      jobs: this.tasks.map((t) => ({ name: t.name, schedule: t.schedule })),
    });
  }

  /** Schedule a single job. Called by register() if scheduler is already running. */
  private scheduleOne(t: { name: string; schedule: string; job: () => Promise<void> | void }): void {
    if (!cron.validate(t.schedule)) {
      systemLog.error(`Invalid cron schedule`, { job: t.name, schedule: t.schedule });
      return;
    }
    // If this job name already has a scheduled cron, stop it first
    const existingIdx = this.scheduledJobs.findIndex((_, i) => this.tasks[i]?.name === t.name);
    if (existingIdx >= 0) {
      try { this.scheduledJobs[existingIdx].stop(); } catch { /* ignore */ }
      this.scheduledJobs.splice(existingIdx, 1);
    }
    const ct = cron.schedule(t.schedule, async () => {
      try {
        await t.job();
        systemLog.info(`Scheduled job executed`, { job: t.name });
      } catch (err) {
        systemLog.error(`Scheduled job failed`, { job: t.name, err });
      }
    });
    this.scheduledJobs.push(ct);
  }

  reschedule(name: string, newSchedule: string): void {
    const task = this.tasks.find((t) => t.name === name);
    if (!task) return;
    task.schedule = newSchedule;
    // Find and stop the old scheduled job for this name
    const idx = this.tasks.findIndex((t) => t.name === name);
    if (idx >= 0 && idx < this.scheduledJobs.length) {
      try { this.scheduledJobs[idx].stop(); } catch { /* ignore */ }
      // Remove old entry
      this.scheduledJobs.splice(idx, 1);
    }
    // Schedule the new one
    if (!cron.validate(newSchedule)) {
      systemLog.error(`Invalid cron schedule`, { job: name, schedule: newSchedule });
      return;
    }
    const ct = cron.schedule(newSchedule, async () => {
      try {
        await task.job();
        systemLog.info(`Scheduled job executed`, { job: task.name });
      } catch (err) {
        systemLog.error(`Scheduled job failed`, { job: task.name, err });
      }
    });
    this.scheduledJobs.splice(idx, 0, ct);
    systemLog.info(`Job rescheduled`, { job: name, schedule: newSchedule });
  }

  getRegisteredJobs(): Array<{ name: string; schedule: string }> {
    return this.tasks.map((t) => ({ name: t.name, schedule: t.schedule }));
  }
}

export const scheduler = new Scheduler();

// Placeholder registrations (no business logic)
scheduler.register('cleanup_expired_sessions', '*/15 * * * *', async () => {
  // TODO: implement session cleanup integration
});

scheduler.register('retry_notifications', '*/10 * * * *', async () => {
  // TODO: move failed notifications to retry
});

scheduler.register('webhook_retry', '*/5 * * * *', async () => {
  // TODO: retry failed webhooks
});

scheduler.register('config_refresh', '*/2 * * * *', () => {
  // In future, reload settings/feature flags cache
  void getConfig();
});
