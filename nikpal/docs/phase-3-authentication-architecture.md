# Phase 3 Authentication & Authorization Foundation

## Scope

Phase 3 implements the authentication and authorization foundation only. Payment processing, merchant management, transaction management, and settlement features are intentionally excluded.

## Backend Folder Structure

- `auth/` — login, logout, refresh, password flows, auth middleware, validators
- `users/` — production user schema and indexes
- `roles/` — RBAC role schema and default role keys
- `permissions/` — dynamic permission schema
- `security/` — password policy and security primitives
- `audit/` — security audit log model and writer service
- `mail/` — mail abstraction prepared for provider integration
- `otp/` — TOTP provider implemented; SMS and email providers prepared

## JWT Flow

1. User submits credentials to `POST /api/auth/login`.
2. Backend validates input, password policy, account status, failed attempts, and optional TOTP.
3. Backend returns an access token and stores a hash of the refresh token on the user record.
4. Refresh token is also set as an HTTP-only cookie.
5. Angular attaches the access token to authenticated requests.
6. On `401`, Angular calls `/api/auth/refresh`, stores the rotated access token, and retries the request.
7. Logout clears the server-side refresh token hash and clears the cookie.

## RBAC Overview

Roles and permissions are database-backed. Default role keys are prepared:

- `super_admin`
- `admin`
- `accountant`
- `support`
- `merchant`

Permissions are dynamic documents and are not hardcoded in authorization logic. Role and permission guards are prepared for future policy enforcement.

## API Endpoints

- `GET /api/auth/setup/status`
- `POST /api/auth/setup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/refresh`
- `POST /api/auth/change-password`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/me`

All endpoints use consistent response shape:

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

## Security Decisions

- Fresh installations use a one-time initial setup flow instead of bypassing authentication.
- `POST /api/auth/setup` creates exactly one Super Admin and is disabled after a Super Admin exists.
- Initial setup is protected with a MongoDB transaction to reduce race-condition risk.
- Initial Super Admin creation is audited as a security event.
- Argon2 is used for passwords, refresh token hashes, and reset token hashes.
- Plaintext passwords and tokens are never stored.
- Helmet, CORS, rate limiting, cookie parser, input validation, XSS protection, Mongo sanitize, and request logging are enabled.
- Account lockout is configurable.
- Audit logs are recorded for login, logout, failed login, account lock, password changes, reset events, refresh token events, and security events.
- Error messages avoid sensitive implementation details.

## Frontend

Persian/RTL authentication pages were added:

- راه‌اندازی اولیه
- ورود
- فراموشی رمز عبور
- تغییر رمز عبور
- حساب قفل شده
- دسترسی غیرمجاز
- خطای نشست

Guards:

- Auth Guard — implemented
- Guest Guard — implemented
- Role Guard — prepared
- Permission Guard — prepared
- Session Guard — prepared

HTTP Interceptor:

- Attaches JWT
- Handles `401`
- Attempts refresh-token flow
- Redirects to session-expired page
- Handles `403` unauthorized redirects

## Initial System Bootstrap

On startup, the frontend calls `GET /api/auth/setup/status`.

- If `setupRequired = true`, Login is not shown and the user is redirected to `/auth/initial-setup`.
- The setup page creates the first Super Admin with full name, email, mobile, username, strong password, and password confirmation.
- The backend assigns the `super_admin` role automatically and stores the password using Argon2.
- After creation, the setup endpoint becomes unavailable because a Super Admin exists.
- Any future attempt to open setup redirects to Login.
