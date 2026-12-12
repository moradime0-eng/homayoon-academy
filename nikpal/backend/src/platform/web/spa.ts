import express, { Express, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { appLog } from '../logging/logger';
import type { AppConfig } from '../config/config';

/**
 * Serves the compiled Angular bundle from Express.
 *
 * This replaces the nginx tier that used to sit in front of the API. It only
 * runs in production, so local development is untouched — there, `ng serve`
 * proxies `/api` to the dev server via `proxy.conf.json`.
 *
 * Production layout inside the image (WORKDIR is /app/backend):
 *
 *   /app/backend/dist     <- compiled API (__dirname here)
 *   /app/backend/public   <- Angular browser bundle  (../public)
 *   /app/plugins          <- WooCommerce plugin (../../plugins)
 */

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * angular.json builds with `outputHashing: "all"`, which appends an 8-char
 * content hash to every emitted bundle — e.g. `main-J7SYOA6N.js`,
 * `chunk-5EhYEN1f.js`, `styles-MWGTCJR7.css`.
 *
 * A filename that changes whenever its bytes change is safe to cache forever:
 * a new deploy emits new names, so a cached URL can never go stale.
 */
const HASHED_BUNDLE_RE = /-[A-Za-z0-9_-]{8,}\.(?:js|mjs|css)$/i;

/**
 * Extensions that always denote a real file on disk.
 *
 * The SPA fallback uses this to choose between "unknown client-side route, hand
 * back index.html" and "genuinely missing asset, 404". This mirrors the
 * `try_files $uri =404` behaviour of the nginx config this replaces. Without
 * it, a typo'd or deleted bundle URL would answer 200 with HTML and the browser
 * would fail with a confusing MIME error instead of a clean 404.
 */
const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|json|ico|png|jpe?g|gif|webp|avif|svg|xml|txt|webmanifest|woff2?|ttf|otf|eot)$/i;

/**
 * True for requests that only exist to pull down a static file.
 *
 * Used to keep hashed assets out of the access log — otherwise every page load
 * writes ~30 morgan lines into the daily-rotate file, which buries the API
 * traffic that actually matters. The nginx config this replaces did the same
 * thing via `access_log off`.
 */
export function isStaticAssetRequest(req: Request): boolean {
  return req.method === 'GET' && STATIC_ASSET_EXT_RE.test(req.path);
}

/**
 * Locates the Angular bundle inside the runtime image.
 *
 * This module compiles to `dist/platform/web/spa.js`, so `__dirname` is
 * `dist/platform/web` — NOT `dist`. Resolving `../public` from here lands on
 * `dist/platform/public`, which does not exist. Candidates are tried in order
 * and the first one actually containing `index.html` wins:
 *
 *   1. <cwd>/public              — WORKDIR is /app/backend in the image, and the
 *                                 logger/storage providers already resolve their
 *                                 directories from cwd
 *   2. <backend root>/public     — derived from the compiled layout, so this also
 *                                 works when the process is started from elsewhere
 */
function resolvePublicDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'public'),
    path.resolve(__dirname, '../../public'),
  ];
  return (
    candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) ?? candidates[0]
  );
}

/**
 * Mounts the SPA. No-op outside production, and a no-op if the bundle is absent
 * so that running the image without the frontend stage degrades to API-only
 * instead of crashing the process.
 */
export function serveWebClient(app: Express, cfg: AppConfig): void {
  if (cfg.nodeEnv !== 'production') {
    return;
  }

  const publicDir = resolvePublicDir();
  const indexHtml = path.join(publicDir, 'index.html');

  if (!fs.existsSync(indexHtml)) {
    appLog.warn('SPA bundle not found — serving API only', { publicDir });
    return;
  }

  app.use(
    express.static(publicDir, {
      // Hand `/` and every client-side route to the fallback below, so that a
      // single code path controls the index.html cache headers.
      index: false,
      etag: true,
      lastModified: true,
      // Return 404 rather than a 301 to `dir/` — a redirect here would leak
      // whether a path exists and buys nothing for a hashed bundle.
      redirect: false,
      dotfiles: 'ignore',
      setHeaders(res: Response, filePath: string) {
        const name = path.basename(filePath);

        if (name === 'index.html') {
          // Never cache the shell. It is the document that points at the
          // current bundle hashes, so caching it pins clients to a stale
          // manifest after every deploy.
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          return;
        }

        if (HASHED_BUNDLE_RE.test(name)) {
          res.setHeader('Cache-Control', `public, max-age=${ONE_YEAR_SECONDS}, immutable`);
          return;
        }

        // favicon.ico, i18n/*.json, and anything else copied verbatim by the
        // Angular assets glob. These are not hashed and are overwritten in
        // place across deploys, so a long max-age would serve stale content.
        res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
      },
    })
  );

  // SPA fallback. Registered after every API route, so anything still
  // unmatched here is either a client-side route or a genuinely missing file.
  app.get('*', (req: Request, res: Response, next) => {
    // API paths must keep returning JSON 404s, never the SPA shell.
    if (req.path.startsWith('/api') || req.path.startsWith('/sandbox')) {
      next();
      return;
    }

    if (STATIC_ASSET_EXT_RE.test(req.path)) {
      res.status(404).send('Not found');
      return;
    }

    // Client-side route: hand over the shell and let the Angular router resolve
    // it. Matches the old `try_files $uri $uri/ /index.html`.
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(indexHtml);
  });

  appLog.info('SPA static serving enabled', { publicDir });
}