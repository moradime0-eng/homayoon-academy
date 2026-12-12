import fs from 'fs';

/**
 * Docker / Swarm secret indirection.
 *
 * For every variable listed in SECRET_ENV_VARS, an optional `<NAME>_FILE`
 * variant is supported. When `<NAME>_FILE` points at a readable file, the
 * trimmed file contents are assigned to `process.env[<NAME>]`.
 *
 * Precedence (highest wins):
 *   1. inline `<NAME>`            — explicit override, handy for local debugging
 *   2. `<NAME>_FILE`              — Docker/Swarm secret mounted under /run/secrets
 *   3. value already in process.env from `.env` / shell / Swarm `environment`
 *   4. schema default in platform/config/config.ts
 *
 * Why this matters: putting a secret in a Swarm service's `environment:` block
 * exposes it through `docker inspect` to anyone with node access. Mounting it
 * as a secret and passing only the path keeps the material in tmpfs.
 *
 * The `<NAME>_FILE` key itself is deleted after resolution so the path is not
 * leaked to child processes or error logs.
 *
 * Resolution is best-effort and never throws — a bad `_FILE` degrades to a
 * schema default rather than blocking startup, so the config surface can
 * evolve without every variable becoming a hard requirement.
 */

/**
 * Every environment variable that can hold sensitive material.
 * Each one automatically gains a `<NAME>_FILE` docker-secret variant.
 */
export const SECRET_ENV_VARS = [
  // --- JWT ---
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  // --- Credential encryption at rest ---
  'CREDENTIAL_SECRET',
  // --- Database ---
  'MONGO_URI',
  // --- Cache / queue ---
  'REDIS_PASSWORD',
  // --- Mail ---
  'MAIL_PASS',
  // --- SMS ---
  'SMS_API_KEY',
  // --- Object storage ---
  'STORAGE_S3_ACCESS_KEY_ID',
  'STORAGE_S3_SECRET_ACCESS_KEY',
  'STORAGE_MINIO_ACCESS_KEY',
  'STORAGE_MINIO_SECRET_KEY',
  'STORAGE_AZURE_CONNECTION_STRING',
  'STORAGE_GCS_KEY_FILENAME',
] as const;

export type SecretEnvVar = (typeof SECRET_ENV_VARS)[number];

const SECRET_ENV_VAR_SET: ReadonlySet<string> = new Set(SECRET_ENV_VARS);

export function isSecretEnvVar(name: string): boolean {
  return SECRET_ENV_VAR_SET.has(name);
}

export interface LoadSecretsOptions {
  /**
   * Retained for backwards compatibility, but has no effect.
   *
   * Resolution is always best-effort: an unreadable or empty `_FILE` logs a
   * warning and is skipped so the app still boots with schema defaults. This
   * is intentional — the config surface is evolving and a variable being
   * absent must never block startup.
   */
  strict?: boolean;
  /** Sink for diagnostics. Defaults to stderr so it works before winston boots. */
  logger?: Pick<Console, 'warn' | 'error'>;
}

/**
 * Scan process.env for `<NAME>_FILE` keys and resolve them.
 * Idempotent, and never throws — safe to call from any bootstrap path.
 *
 * @returns the names of variables that were populated from a file
 */
export function loadSecrets(options: LoadSecretsOptions = {}): string[] {
  const logger = options.logger ?? console;
  const resolved: string[] = [];

  // Snapshot the keys first: we mutate process.env while iterating.
  const fileKeys = Object.keys(process.env).filter((key) => key.endsWith('_FILE'));

  for (const fileKey of fileKeys) {
    const baseName = fileKey.slice(0, -'_FILE'.length);
    if (!baseName) continue;

    const secretPath = process.env[fileKey];
    if (!secretPath) {
      delete process.env[fileKey];
      continue;
    }

    // Always drop the path so it is not inherited by child processes.
    delete process.env[fileKey];

    // Not a secret we track — leave it alone, just remove the indirection key.
    if (!isSecretEnvVar(baseName)) continue;

    // Inline value wins: lets a developer override without editing the stack.
    if (process.env[baseName] !== undefined && process.env[baseName] !== '') {
      continue;
    }

    let contents: string;
    try {
      contents = fs.readFileSync(secretPath, 'utf8');
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      logger.warn(`[secrets] Failed to read secret file for ${baseName} at ${secretPath}: ${reason} — skipping`);
      continue;
    }

    // Secrets written by `printf`/`echo` often carry a trailing newline.
    const value = contents.replace(/\r?\n$/, '');
    if (value === '') {
      logger.warn(`[secrets] Secret file for ${baseName} at ${secretPath} is empty — skipping`);
      continue;
    }

    process.env[baseName] = value;
    resolved.push(baseName);
  }

  return resolved;
}
