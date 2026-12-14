// Must be the first import: loads .env and resolves docker secrets before any
// module performs a top-level process.env read.
import './platform/config/load-env';
import express, { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import path from 'path';
import fs from 'fs';
import { connectDatabase } from './config/database';
// Legacy env stays for backward compatibility in a few places; new code should use getConfig()
import { getConfig } from './platform/config/config';
import { appLog } from './platform/logging/logger';
import { authRouter } from './modules/auth/auth.routes';
import { merchantApiRouter } from './modules/auth/merchant-api.routes';
import { settingsRouter } from './modules/settings/settings.routes';
import { featureFlagsRouter } from './modules/feature-flags/feature-flags.routes';
import { merchantsRouter } from './modules/merchants/merchant.routes';
import { gatewaysRouter } from './modules/gateways/gateway.routes';
import { paymentRouter } from './modules/payment/payment.routes';
import { publicPaymentRouter } from './modules/payment/public-payment.routes';
import { sandboxRouter } from './modules/payment/sandbox.routes';
import { settlementRouter } from './modules/settlements/settlement.routes';
import { merchantPortalRouter } from './modules/merchant-portal/merchant-portal.routes';
import { webhookRouter } from './modules/webhooks/webhook.routes';
import { notificationRouter } from './modules/notifications/notification.routes';
import { AuthError } from './modules/auth/auth.service';
import { sendError } from './shared/api-response';
import { cacheService } from './platform/redis/cache';
import { storageProvider } from './platform/storage/storage';
import { scheduler } from './platform/scheduler/scheduler';
import { settlementJob, getSettlementSchedule } from './modules/settlements/settlement.job';
import { authGuard } from './modules/auth/auth.middleware';
import { AuthenticatedRequest } from './modules/auth/auth.types';
import { asyncHandler } from './shared/async-handler';
import { MerchantModel } from './modules/merchants/merchant.model';
import { TransactionModel } from './modules/payment/transaction.model';
import { GatewayModel } from './modules/gateways/gateway.model';
import { sendSuccess } from './shared/api-response';
import { isStaticAssetRequest, serveWebClient } from './platform/web/spa';

const app = express();
const cfg = getConfig();
const port = cfg.server.port;

app.disable('x-powered-by');

// Helmet headers apply to the API and to the SPA alike in production, because
// Express now serves the Angular bundle itself. The CSP default is therefore
// overridden for what the built bundle actually needs:
//   * style-src 'unsafe-inline' — the emitted index.html inlines critical CSS
//     and Angular Material injects component styles at runtime
//   * font-src is same-origin only — Vazirmatn and Material Symbols are
//     self-hosted under /assets/fonts, so no CDN origin is needed
//   * img-src blob: — the gateway-ops views download JSON reports through
//     URL.createObjectURL, and trustseal.enamad.ir serves the footer seal
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        // 'unsafe-inline' here is REQUIRED, not lazy. The production
        // index.html ships Angular's non-blocking CSS pattern:
        //
        //   <link rel="stylesheet" href="styles-<hash>.css" media="print"
        //         onload="this.media='all'">
        //
        // The stylesheet is deliberately marked media="print" so it downloads
        // without blocking render; the inline onload flips it to media="all".
        // Under `script-src-attr 'none'` that handler is blocked, the media
        // attribute never changes, and the entire stylesheet stays print-only
        // — so NOTHING in the screen render is styled, including
        // `.mat-icon { font-family: 'Material Symbols Rounded' }`, which makes
        // every icon render as raw ligature text ("account_balance").
        //
        // Enabling 'unsafe-inline' for script-src-attr only permits inline
        // event HANDLERS. `<script>` blocks without a nonce/hash remain blocked
        // by script-src, so this does not open the page to injected scripts.
        'script-src-attr': ["'unsafe-inline'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'style-src-elem': ["'self'", "'unsafe-inline'"],
        // Fonts are self-hosted (src/assets/fonts → /assets/fonts):
        // Vazirmatn (variable, arabic + latin subsets) and a subset of
        // Material Symbols Rounded. Keeping this same-origin only means the
        // app makes zero requests to fonts.googleapis.com / fonts.gstatic.com.
        'font-src': ["'self'", 'data:'],
        'img-src': ["'self'", 'data:', 'blob:', 'https://trustseal.enamad.ir'],
        // MUST be disabled. Helmet enables this by default, and it makes the
        // browser rewrite every relative subresource (`main-<hash>.js`,
        // `styles-<hash>.css`) from http:// to https:// before requesting it.
        // Terminating TLS is Traefik's job in front of this container, so on
        // a plain-HTTP origin (local testing, or an internal port-forward)
        // every asset fails with ERR_CONNECTION_REFUSED and the SPA renders
        // as unstyled HTML. HSTS (see below) is what actually enforces HTTPS.
        'upgrade-insecure-requests': null,
      },
    },
    // The SPA is same-origin, so cross-origin subresources are not needed.
    crossOriginResourcePolicy: { policy: 'same-origin' },
    // Helmet's default is `no-referrer`; the nginx tier this replaces sent
    // `strict-origin-when-cross-origin`, which is friendlier to outbound
    // analytics and to gateway providers while still withholding the path.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // HSTS is deliberately kept OFF by default. It is only honoured over TLS,
    // but advertising max-age on an HTTP-only origin makes the browser pin a
    // user (and their other subdomains) to HTTPS with no way to back out.
    // Traefik terminates TLS in production, so it should emit HSTS there.
    hsts: cfg.nodeEnv === 'production' && cfg.server.forceHttps ? { maxAge: 15552000 } : false,
  })
);
app.use(cors({ origin: cfg.server.corsOrigin, credentials: true }));

// Rate limiter - exclude payment callbacks (called by banks)
const limiter = rateLimit({
  windowMs: cfg.security.rateLimitWindowMs,
  max: cfg.security.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
});

// Scoped to the API surface. This used to guard every path, which was safe when
// nginx terminated all static traffic — but now that Express serves the SPA, an
// unthrottled request could otherwise count the ~30 bundle requests behind a
// single page load against the client's quota and lock them out of the API.
app.use((req, res, next) => {
  // Skip rate limiting for payment callbacks (banks may retry)
  if (req.path.startsWith('/api/v1/payment/callback') || req.path.startsWith('/api/v1/payments')) {
    return next();
  }
  if (!req.path.startsWith('/api') && !req.path.startsWith('/sandbox')) {
    return next();
  }
  limiter(req, res, next);
});
// Keep hashed bundle requests out of the access log. One page load pulls ~30
// assets, and logging each one buries the API traffic that actually matters.
// The API, the SPA shell and error responses are still logged.
app.use(
  morgan('combined', {
    skip: (req) => isStaticAssetRequest(req),
  })
);
// Gzip/deflate/br for API payloads and static bundles. Must run before any
// response-producing middleware to be effective, and is a no-op when the client
// sends no Accept-Encoding.
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(mongoSanitize());

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'nikpal-backend' });
});

app.get('/health/database', async (_req: Request, res: Response) => {
  // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const stateNum = mongoose.connection.readyState;
  let stateName: 'disconnected' | 'connected' | 'connecting' | 'disconnecting' | 'unknown' = 'unknown';
  switch (stateNum) {
    case 0: stateName = 'disconnected'; break;
    case 1: stateName = 'connected'; break;
    case 2: stateName = 'connecting'; break;
    case 3: stateName = 'disconnecting'; break;
  }
  const status = stateName === 'connected' ? 'ok' : stateName === 'connecting' ? 'degraded' : 'down';
  res.json({ status, state: stateName });
});

app.get('/health/redis', async (_req: Request, res: Response) => {
  res.json({ status: cacheService.available() ? 'ok' : 'degraded' });
});

app.get('/health/storage', async (_req: Request, res: Response) => {
  // For local storage, assume ok if provider is constructed
  res.json({ status: storageProvider ? 'ok' : 'degraded' });
});

app.get('/health/queue', async (_req: Request, res: Response) => {
  // BullMQ has no cheap ping without redis; mirror redis availability
  res.json({ status: cacheService.available() ? 'ok' : 'degraded' });
});

app.use('/api/auth', authRouter);
app.use('/api/v1/auth', merchantApiRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/feature-flags', featureFlagsRouter);
app.use('/api/merchants', merchantsRouter);
app.use('/api/gateways', gatewaysRouter);
app.use('/api/v1/payment', paymentRouter);
app.use('/api/v1/payments', publicPaymentRouter);
app.use('/api/v1/merchant', merchantPortalRouter);
app.use('/api/v1/merchant/webhooks', webhookRouter);
app.use('/api/v1/merchant/notifications', notificationRouter);
app.use('/api/v1/settlements', settlementRouter);
app.use('/sandbox', sandboxRouter);

// WooCommerce plugin download
app.get('/api/v1/plugins/nikpal-woocommerce/download', (_req: Request, res: Response) => {
  const pluginDir = path.resolve(__dirname, '../../plugins/nikpal-woocommerce-gateway');

  if (!fs.existsSync(pluginDir)) {
    res.status(404).json({ success: false, message: 'Plugin not found.' });
    return;
  }

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const archiver = require('archiver') as (format: string, options?: any) => NodeJS.ReadWriteStream & { directory: (src: string, dest: string) => void; finalize: () => void; on: (event: string, cb: (err: Error) => void) => void };

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="nikpal-woocommerce-gateway.zip"');

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.on('error', (err: Error) => { throw err; });
  archive.pipe(res);
  archive.directory(pluginDir, 'nikpal-woocommerce-gateway');
  archive.finalize();
});

// Admin dashboard summary endpoint
app.get('/api/v1/admin/dashboard', authGuard, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalMerchants,
    activeMerchants,
    todayTransactions,
    todaySuccessful,
    todayFailed,
    todayAmountAgg,
    monthAmountAgg,
    recentTransactions,
    recentMerchants,
    gatewaySummary,
  ] = await Promise.all([
    MerchantModel.countDocuments({ deletedAt: { $exists: false } }),
    MerchantModel.countDocuments({ deletedAt: { $exists: false }, status: 'active', isActive: true }),
    TransactionModel.countDocuments({ createdAt: { $gte: startOfDay } }),
    TransactionModel.countDocuments({ createdAt: { $gte: startOfDay }, status: { $in: ['SUCCESS', 'VERIFIED'] } }),
    TransactionModel.countDocuments({ createdAt: { $gte: startOfDay }, status: { $in: ['FAILED', 'CANCELED', 'CANCELLED', 'VERIFY_FAILED', 'REQUEST_FAILED'] } }),
    TransactionModel.aggregate([
      { $match: { createdAt: { $gte: startOfDay }, status: { $in: ['SUCCESS', 'VERIFIED'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    TransactionModel.aggregate([
      { $match: { createdAt: { $gte: startOfMonth }, status: { $in: ['SUCCESS', 'VERIFIED'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    TransactionModel.find().sort({ createdAt: -1 }).limit(8).lean(),
    MerchantModel.find({ deletedAt: { $exists: false } }).sort({ createdAt: -1 }).limit(5).lean(),
    GatewayModel.find({ deletedAt: { $exists: false } }).select('name displayName status providerCode environment').sort({ priority: 1 }).lean(),
  ]);

  return sendSuccess(res, 200, 'داشبورد ادمین دریافت شد.', {
    merchants: { total: totalMerchants, active: activeMerchants },
    today: {
      transactions: todayTransactions,
      successful: todaySuccessful,
      failed: todayFailed,
      amount: todayAmountAgg[0]?.total ?? 0,
    },
    month: { amount: monthAmountAgg[0]?.total ?? 0 },
    recentTransactions,
    recentMerchants,
    gateways: gatewaySummary,
  });
}));

app.get('/api/v1/admin/reports', authGuard, asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const period = String(req.query.period || 'month');
  const now = new Date();
  let dateFilter: any = {};

  if (period === 'today') {
    dateFilter = { createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) } };
  } else if (period === 'week') {
    const d = new Date(now); d.setDate(d.getDate() - 7);
    dateFilter = { createdAt: { $gte: d } };
  } else if (period === 'month') {
    dateFilter = { createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), 1) } };
  } else if (period === 'year') {
    dateFilter = { createdAt: { $gte: new Date(now.getFullYear(), 0, 1) } };
  }

  const match = { ...dateFilter };

  const [byStatus, byGateway, dailyAgg, topMerchantsAgg, totalAgg] = await Promise.all([
    TransactionModel.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
      { $sort: { count: -1 } },
    ]),
    TransactionModel.aggregate([
      { $match: match },
      { $group: { _id: '$gatewayId', count: { $sum: 1 }, amount: { $sum: '$amount' }, successCount: { $sum: { $cond: [{ $in: ['$status', ['SUCCESS', 'VERIFIED']] }, 1, 0] } } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    TransactionModel.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 }, amount: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    TransactionModel.aggregate([
      { $match: { ...match, status: { $in: ['SUCCESS', 'VERIFIED'] } } },
      { $group: { _id: '$merchantId', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
      { $sort: { amount: -1 } },
      { $limit: 10 },
    ]),
    TransactionModel.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: 1 }, amount: { $sum: '$amount' }, successCount: { $sum: { $cond: [{ $in: ['$status', ['SUCCESS', 'VERIFIED']] }, 1, 0] } } } },
    ]),
  ]);

  const totalTx = totalAgg[0]?.total ?? 0;
  const totalAmount = totalAgg[0]?.amount ?? 0;
  const successCount = totalAgg[0]?.successCount ?? 0;
  const successfulRate = totalTx > 0 ? (successCount / totalTx) * 100 : 0;
  const averageAmount = totalTx > 0 ? Math.round(totalAmount / totalTx) : 0;

  const topMerchantIds = topMerchantsAgg.map((m: any) => m._id);
  const merchantDocs = await MerchantModel.find({ merchantId: { $in: topMerchantIds } }).select('merchantId businessName').lean();
  const merchantMap = new Map(merchantDocs.map((m: any) => [m.merchantId, m.businessName]));

  return sendSuccess(res, 200, 'گزارشات دریافت شد.', {
    summary: { totalTransactions: totalTx, totalAmount, successfulRate, averageAmount },
    byStatus: byStatus.map((s: any) => ({ status: s._id, count: s.count, amount: s.amount })),
    byGateway: byGateway.map((g: any) => ({ gatewayId: g._id, count: g.count, amount: g.amount, successRate: g.count > 0 ? (g.successCount / g.count) * 100 : 0 })),
    dailyTrend: dailyAgg.map((d: any) => ({ date: d._id, count: d.count, amount: d.amount })),
    topMerchants: topMerchantsAgg.map((m: any) => ({ merchantId: m._id, businessName: merchantMap.get(m._id) || m._id, count: m.count, amount: m.amount })),
  });
}));

// Catch-all: ensure every /api request that didn't match a route returns JSON, not HTML.
app.use('/api', (_req: Request, res: Response) => {
  sendError(res, 404, 'مسیر API یافت نشد.');
});

// Serve the compiled Angular bundle. Registered last so it only ever handles
// requests that no API route claimed. No-op unless NODE_ENV=production, so
// local development still uses `ng serve` + proxy.conf.json.
serveWebClient(app, cfg);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  appLog.error(err.message, { stack: err.stack });
  if (err instanceof AuthError) {
    sendError(res, err.statusCode, err.message);
    return;
  }

  sendError(res, 500, 'خطای داخلی سرور.');
});

if (require.main === module) {
  connectDatabase()
    .then(() => {
      app.listen(port, () => {
        appLog.info(`NikPal backend listening on port ${port}`);
        // start scheduler after server is up
        scheduler.start();
        // Register and schedule settlement job dynamically
        getSettlementSchedule()
          .then((schedule) => {
            scheduler.register('prepare_daily_settlements', schedule, settlementJob);
            // Re-start to pick up the new job
            scheduler.start();
          })
          .catch((err) => {
            appLog.error('Failed to get settlement schedule, using default 02:00', { error: err });
            scheduler.register('prepare_daily_settlements', '0 2 * * *', settlementJob);
            scheduler.start();
          });
      });
    })
    .catch((error) => {
      appLog.error('Failed to start backend', { error });
      process.exit(1);
    });
}

export { app };
