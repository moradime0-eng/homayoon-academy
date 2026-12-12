# Phase 4 — Core Platform Foundation

This document summarizes the new platform infrastructure and how to use it.

## 1) Configuration
- File: `backend/src/platform/config/config.ts`
- Validated with Zod; typed via `AppConfig`.
- Access with `getConfig()`; supports server, database, jwt, security, redis, queue, mail, sms, storage, settlement, webhook, logging.

## 2) Global Settings Module
- Model: `backend/src/modules/settings/settings.model.ts`
- Routes: `backend/src/modules/settings/settings.routes.ts`
- Admin-only (`super_admin` or `admin`).
- Endpoints:
  - GET `/api/settings` — fetch current settings (single document)
  - PUT `/api/settings` — upsert settings

## 3) Redis Cache
- Service: `backend/src/platform/redis/cache.ts`
- Graceful degradation if Redis is unavailable.
- API: `cacheService.get/set/del/ttl`; `available()` reports readiness.

## 4) Queue System (BullMQ)
- Manager: `backend/src/platform/queue/queues.ts`
- Ready queues: `notifications`, `settlement`, `webhook`, `reports`, `dlq`.
- Add workers later via `queueManager.create(name, processor)`.

## 5) Scheduler
- File: `backend/src/platform/scheduler/scheduler.ts`
- Register cron tasks with `scheduler.register(name, cron, job)`; `scheduler.start()` is called on app start.
- Placeholders added for config refresh, retries, cleanup.

## 6) Storage Abstraction
- File: `backend/src/platform/storage/storage.ts`
- Interface-based `StorageProvider` with a default Local provider.
- Future providers: S3, MinIO, Azure, GCS (stubs to be implemented).

## 7) Logging
- File: `backend/src/platform/logging/logger.ts`
- Winston with JSON logs (prod) and daily rotation.
- Category loggers: `appLog`, `authLog`, `securityLog`, `paymentsLog`, `settlementLog`, `webhookLog`, `auditLog`, `systemLog`.

## 8) Event Bus
- File: `backend/src/platform/events/event-bus.ts`
- Strongly-typed in-memory event bus with `on(event, handler)` and `emit(event, payload)`.

## 9) Health Endpoints
- Files: `backend/src/index.ts`
- Endpoints:
  - GET `/health` — overall ok
  - GET `/health/database` — reports Mongo status
  - GET `/health/redis` — ok/degraded based on Redis readiness
  - GET `/health/storage` — ok if provider instantiated
  - GET `/health/queue` — mirrors Redis readiness

## 10) Feature Flags
- Model/Routes: `backend/src/modules/feature-flags/*`
- Endpoints (admin-only):
  - GET `/api/feature-flags` — list all flags
  - PUT `/api/feature-flags` — upsert single flag `{ key, enabled, description? }`

## 11) Frontend Infrastructure
- Services:
  - `LoadingService`, `ToastService`, `ConfirmService`: `frontend/.../core/services/ui.services.ts`
  - `AppConfigService`: `frontend/.../core/services/app-config.service.ts`
  - `GlobalErrorHandler`: `frontend/.../core/services/error-handler.ts`
  - `PermissionsService`, `FeatureFlagsService`, `HasPermissionDirective`: `frontend/.../core/services/permissions-flags.ts`
  - `BreadcrumbService`: `frontend/.../core/services/breadcrumbs.service.ts`
- Settings placeholder page: `frontend/.../features/settings/settings.page.ts` (existing route also has a generic page).

## Folder Organization
- `backend/src/platform/*` — cross-cutting infra (config, logging, redis, queue, scheduler, storage, events).
- `backend/src/modules/*` — domain-style modules (auth, users, roles, settings, feature-flags, ...).
- `frontend/src/app/core/*` — app-level services; `features/*` — feature modules/pages.

## Notes & Next Steps
- Replace any residual uses of `env` with `getConfig()` (most critical paths migrated).
- Implement real providers for Storage and Queue workers when business logic lands.
- Add request validation for Settings/Flags inputs.
- Wire `GlobalErrorHandler` in Angular providers.
- Add health checks for queue depths/dlq if Redis is enabled.
