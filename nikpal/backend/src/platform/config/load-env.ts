import path from 'path';
import { config as loadDotenv } from 'dotenv';
import { loadSecrets } from './secrets';

/**
 * Single entry point for process environment bootstrapping.
 *
 * Import this module FIRST from any executable entry point (server, migration,
 * worker, script). It guarantees that by the time any other module performs a
 * top-level `process.env.X` read, both `.env` and docker secrets are resolved.
 *
 * Order matters: dotenv must populate `NODE_ENV` before `loadSecrets()` runs,
 * because production strictness is derived from `NODE_ENV`.
 */
export function bootstrapEnv(options: { dotenvPath?: string } = {}): void {
  const cwd = process.cwd();
  const candidates = options.dotenvPath
    ? [options.dotenvPath]
    : [
        // backend/.env when run from backend/, repo-root .env when run from root
        path.resolve(cwd, '.env'),
        path.resolve(cwd, 'backend/.env'),
      ];

  loadDotenv({ path: candidates });

  loadSecrets();
}

// Side-effectful by design: importing this module performs the bootstrap.
bootstrapEnv();
