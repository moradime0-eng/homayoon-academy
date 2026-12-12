import { z } from 'zod';

export const nodeEnvSchema = z.enum(['development', 'test', 'staging', 'production']).default('development');

const serverSchema = z.object({
  port: z.coerce.number().int().positive().default(3000),
  corsOrigin: z.string().default('http://localhost:4200'),
  /**
   * Emit `Strict-Transport-Security`. Only turn this on once the public
   * origin is served over TLS (Traefik terminates HTTPS in production).
   * HSTS is sticky for `max-age` seconds and covers subdomains, so enabling
   * it against a plain-HTTP origin locks users out with no easy undo.
   */
  forceHttps: z.coerce.boolean().default(false),
});

const databaseSchema = z.object({
  mongoUri: z.string().url().or(z.string().regex(/^mongodb(\+srv)?:\/\//)).default('mongodb://127.0.0.1:27017/nikpal'),
});

const jwtSchema = z.object({
  accessSecret: z.string().min(10).default('dev-access-secret-change-me'),
  refreshSecret: z.string().min(10).default('dev-refresh-secret-change-me'),
  accessExpiresIn: z.string().default('15m'),
  refreshExpiresIn: z.string().default('7d'),
  refreshCookieName: z.string().default('nikpal_refresh_token'),
  secureCookies: z.coerce.boolean().default(false),
});

const securitySchema = z.object({
  enableTotp: z.coerce.boolean().default(false),
  maxFailedLogins: z.coerce.number().int().nonnegative().default(5),
  accountLockMinutes: z.coerce.number().int().nonnegative().default(15),
  passwordResetMinutes: z.coerce.number().int().nonnegative().default(15),
  rateLimitWindowMs: z.coerce.number().int().positive().default(15 * 60 * 1000),
  rateLimitMax: z.coerce.number().int().positive().default(100),
  credentialSecret: z.string().min(10).default('dev-only-insecure-secret-change-me'),
});

const redisSchema = z.object({
  enabled: z.coerce.boolean().default(true),
  host: z.string().default('127.0.0.1'),
  port: z.coerce.number().int().positive().default(6379),
  db: z.coerce.number().int().nonnegative().default(0),
  password: z.string().optional(),
  keyPrefix: z.string().default('nikpal:'),
});

const queueSchema = z.object({
  prefix: z.string().default('nikpal'),
  defaultAttempts: z.coerce.number().int().nonnegative().default(3),
  defaultBackoffMs: z.coerce.number().int().nonnegative().default(30_000),
});

const mailSchema = z.object({
  from: z.string().email().optional(),
  host: z.string().optional(),
  port: z.coerce.number().int().positive().optional(),
  user: z.string().optional(),
  pass: z.string().optional(),
});

const smsSchema = z.object({
  provider: z.string().optional(),
  apiKey: z.string().optional(),
  sender: z.string().optional(),
});

const storageSchema = z.object({
  provider: z.enum(['local', 's3', 'minio', 'azure', 'gcs']).default('local'),
  local: z.object({
    rootDir: z.string().default('uploads'),
    baseUrl: z.string().default('http://localhost:3000/uploads'),
  }).default({ rootDir: 'uploads', baseUrl: 'http://localhost:3000/uploads' }),
  s3: z.object({
    bucket: z.string().optional(),
    region: z.string().optional(),
    accessKeyId: z.string().optional(),
    secretAccessKey: z.string().optional(),
    endpoint: z.string().optional(),
    forcePathStyle: z.coerce.boolean().default(false),
  }).default({ forcePathStyle: false }),
  minio: z.object({
    bucket: z.string().optional(),
    endPoint: z.string().optional(),
    port: z.coerce.number().int().positive().optional(),
    useSSL: z.coerce.boolean().default(false),
    accessKey: z.string().optional(),
    secretKey: z.string().optional(),
  }).default({ useSSL: false }),
  azure: z.object({
    connectionString: z.string().optional(),
    container: z.string().optional(),
  }).default({}),
  gcs: z.object({
    bucket: z.string().optional(),
    keyFilename: z.string().optional(),
  }).default({}),
});

const paymentSchema = z.object({
  defaultGateway: z.string().default('dummy'),
}).default({ defaultGateway: 'dummy' });
const settlementSchema = z.object({
  hour: z.string().default('02:00'),
  timezone: z.string().default('Asia/Tehran'),
  enabled: z.coerce.boolean().default(true),
  feePercent: z.coerce.number().min(0).max(100).default(1.5),
  feeFixed: z.coerce.number().min(0).default(0),
}).default({ hour: '02:00', timezone: 'Asia/Tehran', enabled: true, feePercent: 1.5, feeFixed: 0 });

const webhookSchema = z.object({
  timeoutMs: z.coerce.number().int().positive().default(5_000),
  retryAttempts: z.coerce.number().int().nonnegative().default(5),
  retryBackoffMs: z.coerce.number().int().nonnegative().default(60_000),
});

const merchantSchema = z.object({
  codePrefix: z.string().default('NKP-'),
  codePadLength: z.coerce.number().int().positive().default(8),
  allowDuplicateEmail: z.coerce.boolean().default(false),
});

const gatewaySchema = z.object({
  codePrefix: z.string().default('GW-'),
  codePadLength: z.coerce.number().int().positive().default(6),
});

const loggingSchema = z.object({
  level: z.enum(['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly']).default('info'),
  directory: z.string().default('logs'),
  json: z.coerce.boolean().default(true),
});

const rootSchema = z.object({
  nodeEnv: nodeEnvSchema,
  server: serverSchema,
  database: databaseSchema,
  jwt: jwtSchema,
  security: securitySchema,
  redis: redisSchema,
  queue: queueSchema,
  mail: mailSchema,
  sms: smsSchema,
  storage: storageSchema,
  payment: paymentSchema,
  settlement: settlementSchema,
  webhook: webhookSchema,
  merchant: merchantSchema,
  gateway: gatewaySchema,
  logging: loggingSchema,
});

export type AppConfig = z.infer<typeof rootSchema>;

let cached: AppConfig | null = null;

function bool(v: string | undefined): boolean | undefined {
  return typeof v === 'string' ? v === 'true' : undefined;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = rootSchema.parse({
    nodeEnv: env.NODE_ENV,
    server: {
      port: env.PORT,
      corsOrigin: env.CORS_ORIGIN,
      forceHttps: bool(env.FORCE_HTTPS),
    },
    database: {
      mongoUri: env.MONGO_URI,
    },
    jwt: {
      accessSecret: env.JWT_ACCESS_SECRET,
      refreshSecret: env.JWT_REFRESH_SECRET,
      accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
      refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
      refreshCookieName: env.REFRESH_COOKIE_NAME,
      secureCookies: bool(env.SECURE_COOKIES),
    },
    security: {
      enableTotp: bool(env.ENABLE_TOTP),
      maxFailedLogins: env.MAX_FAILED_LOGINS,
      accountLockMinutes: env.ACCOUNT_LOCK_MINUTES,
      passwordResetMinutes: env.PASSWORD_RESET_MINUTES,
      rateLimitWindowMs: env.RATE_LIMIT_WINDOW_MS,
      rateLimitMax: env.RATE_LIMIT_MAX,
      credentialSecret: env.CREDENTIAL_SECRET,
    },
    redis: {
      enabled: bool(env.REDIS_ENABLED),
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      db: env.REDIS_DB,
      password: env.REDIS_PASSWORD,
      keyPrefix: env.REDIS_KEY_PREFIX,
    },
    queue: {
      prefix: env.QUEUE_PREFIX,
      defaultAttempts: env.QUEUE_DEFAULT_ATTEMPTS,
      defaultBackoffMs: env.QUEUE_DEFAULT_BACKOFF_MS,
    },
    mail: {
      from: env.MAIL_FROM,
      host: env.MAIL_HOST,
      port: env.MAIL_PORT,
      user: env.MAIL_USER,
      pass: env.MAIL_PASS,
    },
    sms: {
      provider: env.SMS_PROVIDER,
      apiKey: env.SMS_API_KEY,
      sender: env.SMS_SENDER,
    },
    storage: {
      provider: env.STORAGE_PROVIDER as any,
      local: {
        rootDir: env.STORAGE_LOCAL_ROOT_DIR,
        baseUrl: env.STORAGE_LOCAL_BASE_URL,
      },
      s3: {
        bucket: env.STORAGE_S3_BUCKET,
        region: env.STORAGE_S3_REGION,
        accessKeyId: env.STORAGE_S3_ACCESS_KEY_ID,
        secretAccessKey: env.STORAGE_S3_SECRET_ACCESS_KEY,
        endpoint: env.STORAGE_S3_ENDPOINT,
        forcePathStyle: bool(env.STORAGE_S3_FORCE_PATH_STYLE),
      },
      minio: {
        bucket: env.STORAGE_MINIO_BUCKET,
        endPoint: env.STORAGE_MINIO_ENDPOINT,
        port: env.STORAGE_MINIO_PORT,
        useSSL: bool(env.STORAGE_MINIO_USE_SSL),
        accessKey: env.STORAGE_MINIO_ACCESS_KEY,
        secretKey: env.STORAGE_MINIO_SECRET_KEY,
      },
      azure: {
        connectionString: env.STORAGE_AZURE_CONNECTION_STRING,
        container: env.STORAGE_AZURE_CONTAINER,
      },
      gcs: {
        bucket: env.STORAGE_GCS_BUCKET,
        keyFilename: env.STORAGE_GCS_KEY_FILENAME,
      },
    },
    settlement: {
      hour: env.SETTLEMENT_HOUR,
      timezone: env.SETTLEMENT_TIMEZONE ?? 'Asia/Tehran',
      enabled: env.SETTLEMENT_ENABLED ?? true,
    },
    webhook: {
      timeoutMs: env.WEBHOOK_TIMEOUT_MS,
      retryAttempts: env.WEBHOOK_RETRY_ATTEMPTS,
      retryBackoffMs: env.WEBHOOK_RETRY_BACKOFF_MS,
    },
    merchant: {
      codePrefix: env.MERCHANT_CODE_PREFIX,
      codePadLength: env.MERCHANT_CODE_PAD_LENGTH,
      allowDuplicateEmail: bool(env.MERCHANT_ALLOW_DUPLICATE_EMAIL),
    },
    gateway: {
      codePrefix: env.GATEWAY_CODE_PREFIX,
      codePadLength: env.GATEWAY_CODE_PAD_LENGTH,
    },
    payment: {
      defaultGateway: env.PAYMENT_DEFAULT_GATEWAY,
    },
    logging: {
      level: env.LOG_LEVEL as any,
      directory: env.LOG_DIR,
      json: bool(env.LOG_JSON),
    },
  });
  return parsed;
}

export function getConfig(): AppConfig {
  if (!cached) {
    cached = loadConfig();
  }
  return cached;
}
