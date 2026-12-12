# syntax=docker/dockerfile:1

###############################################################################
# NikPal — single application image (Angular SPA + Express API)
#
# Build context is the REPOSITORY ROOT:
#   docker build -t nikpal:local .
#
# The SPA and the API ship as one image on purpose:
#   * one CI pipeline, one image tag, one Swarm service, atomic rollback
#   * the frontend calls the API on relative paths (`/api/...`), so serving both
#     from one origin removes the cross-origin/CORS coupling entirely
#
# Layer strategy (the reason each COPY is where it is)
# ------------------------------------------------
# Dependency manifests are copied and installed BEFORE any source, so the two
# expensive `npm ci` layers stay cached and are invalidated only by a real
# dependency change. Frontend and backend dependency trees are installed in
# separate stages and never share a layer, which means:
#
#   * editing frontend source  -> invalidates frontend-build + runtime only
#   * editing backend source   -> invalidates backend-build  + runtime only
#   * editing either manifest  -> invalidates that tier's npm ci only
#
# Configuration (env, secrets, ports) is injected at RUNTIME only, never via
# build args, so a single immutable image is promotable across environments.
# Every sensitive variable has a `_FILE` variant (see backend/.env.example), so
# a Swarm stack can mount secrets at /run/secrets/<name> and set
# `JWT_ACCESS_SECRET_FILE=...` without the value ever appearing in the image
# layer or in `docker inspect` output.
###############################################################################

# =============================================================================
# STAGE 1 — backend dependency tree (needs dev deps: tsc)
# =============================================================================
FROM node:24-alpine AS backend-deps

WORKDIR /app/backend

# Manifests only. Source arrives in stage 2, so this layer is reused across
# every code-only change.
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --no-audit --no-fund


# =============================================================================
# STAGE 2 — backend compile (tsc -> dist/)
# =============================================================================
FROM backend-deps AS backend-build

WORKDIR /app/backend

# Build config is copied before sources: editing angular/tsconfig busts only the
# compile step, editing src busts only the COPY that follows.
COPY backend/tsconfig.json ./
COPY backend/src ./src

RUN npm run build


# =============================================================================
# STAGE 3 — frontend dependency tree
# =============================================================================
FROM node:24-alpine AS frontend-deps

WORKDIR /app/frontend

COPY frontend/nikpal-frontend/package.json frontend/nikpal-frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund


# =============================================================================
# STAGE 4 — frontend compile (ng build -> dist/nikpal-frontend/browser)
# =============================================================================
FROM frontend-deps AS frontend-build

WORKDIR /app/frontend

# Angular reads these to build, so they must exist before `ng build`.
COPY frontend/nikpal-frontend/angular.json ./
COPY frontend/nikpal-frontend/tsconfig.json frontend/nikpal-frontend/tsconfig.app.json ./
COPY frontend/nikpal-frontend/public ./public
COPY frontend/nikpal-frontend/src ./src

# `outputHashing: "all"` (angular.json) gives every bundle a content hash,
# which is what makes the immutable Cache-Control headers in src/index.ts safe.
RUN npm run build


# =============================================================================
# STAGE 5 — production-only backend dependencies
# =============================================================================
FROM node:24-alpine AS backend-prod-deps

WORKDIR /app/backend

ENV NODE_ENV=production

# argon2 resolves its own linux-x64 prebuilt (glibc or musl) at install time,
# so no native toolchain is required here.
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force


# =============================================================================
# STAGE 6 — runtime
# =============================================================================
FROM node:24-alpine AS runtime

# tini reaps zombies and forwards SIGTERM to node so in-flight requests finish
# and the process exits cleanly on `docker stop` / Swarm rolling updates.
RUN apk add --no-cache tini

ENV NODE_ENV=production \
    PORT=3000 \
    LOG_DIR=logs \
    STORAGE_LOCAL_ROOT_DIR=uploads \
    SERVE_STATIC=true

WORKDIR /app/backend

COPY --from=backend-prod-deps /app/backend/node_modules ./node_modules
COPY --from=backend-build /app/backend/dist ./dist

# The SPA is served by Express from ./public in production only
# (see backend/src/index.ts). Kept under the backend WORKDIR so a single
# `__dirname`-relative resolve locates it.
COPY --from=frontend-build /app/frontend/dist/nikpal-frontend/browser ./public

# index.ts resolves the WooCommerce plugin via
# `path.resolve(__dirname, '../../plugins/...')`, i.e. /app/plugins.
COPY plugins /app/plugins

# `logs` (winston-daily-rotate-file) and `uploads` (local storage provider) are
# both resolved relative to cwd at startup. Create them up front and hand them
# to the unprivileged user so a read-only or non-root container can still write.
RUN mkdir -p /app/backend/logs /app/backend/uploads \
    && chown -R node:node /app/backend/logs /app/backend/uploads /app/plugins

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget --quiet --spider "http://127.0.0.1:${PORT:-3000}/health" || exit 1

ENTRYPOINT ["/sbin/tini", "--"]

# The server only starts listening after connectDatabase() resolves, so the
# start-period above covers Mongo connection time.
#
# NOTE: `npm run migrate:settlement-reconciliation` re-runs `tsc` and therefore
# needs devDependencies. In this image run the compiled artifact directly:
#   node dist/migrations/20260824-settlement-reconciliation.js
CMD ["node", "dist/index.js"]