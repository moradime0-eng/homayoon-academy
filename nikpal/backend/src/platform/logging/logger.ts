import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import fs from 'fs';
import path from 'path';
import { getConfig } from '../config/config';

const cfg = getConfig();
const logDir = path.resolve(process.cwd(), cfg.logging.directory);
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

const format = cfg.logging.json
  ? winston.format.combine(winston.format.timestamp(), winston.format.json())
  : winston.format.combine(winston.format.colorize(), winston.format.timestamp(), winston.format.simple());

const transports: winston.transport[] = [
  new winston.transports.Console({ level: cfg.nodeEnv === 'production' ? 'info' : 'debug' }),
  new DailyRotateFile({
    dirname: logDir,
    filename: '%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxFiles: '14d',
    level: cfg.logging.level,
  }),
];

export const baseLogger = winston.createLogger({
  level: cfg.logging.level,
  format,
  defaultMeta: { service: 'nikpal-backend' },
  transports,
});

export function createCategoryLogger(category: string) {
  return baseLogger.child({ category });
}

export const appLog = createCategoryLogger('application');
export const authLog = createCategoryLogger('authentication');
export const securityLog = createCategoryLogger('security');
export const paymentsLog = createCategoryLogger('payments');
export const settlementLog = createCategoryLogger('settlement');
export const webhookLog = createCategoryLogger('webhook');
export const notificationLog = createCategoryLogger('notification');
export const auditLog = createCategoryLogger('audit');
export const systemLog = createCategoryLogger('system');
