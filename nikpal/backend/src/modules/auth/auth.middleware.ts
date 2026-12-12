import { NextFunction, Response } from 'express';
import { sendError } from '../../shared/api-response';
import { UserModel } from '../users/user.model';
import { tokenService } from './token.service';
import { AuthenticatedRequest } from './auth.types';
import { securityLog } from '../../platform/logging/logger';
import '../permissions/permission.model'; // ensure Permission model is registered for populate

export async function authGuard(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;

  if (!token) {
    securityLog.warn('Missing Authorization header');
    sendError(res, 401, 'احراز هویت لازم است.');
    return;
  }

  try {
    const payload = tokenService.verifyAccessToken(token);
    const user = await UserModel.findById(payload.sub).populate({ path: 'role', populate: { path: 'permissions' } });
    if (!user) {
      securityLog.warn('User not found for valid token', { sub: payload.sub });
      sendError(res, 401, 'نشست معتبر نیست.');
      return;
    }
    if (user.status !== 'active') {
      securityLog.warn('Inactive user attempted access', { userId: user.id, status: user.status });
      sendError(res, 401, 'نشست معتبر نیست.');
      return;
    }

    const populatedRole = user.role as unknown as { _id: unknown; key?: string; permissions?: Array<{ key?: string }> };
    req.user = {
      id: user.id,
      role: populatedRole.key || user.role.toString(),
      merchantId: user.merchantId,
      permissions: populatedRole.permissions?.map((permission) => permission.key).filter((key): key is string => Boolean(key)) ?? [],
    };
    next();
  } catch (err) {
    securityLog.warn('Token verification or user lookup failed', { error: (err as Error).message });
    sendError(res, 401, 'نشست معتبر نیست.');
  }
}

export function roleGuard(_roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 401, 'احراز هویت لازم است.');
      return;
    }
    if (_roles.length === 0 || _roles.includes(req.user.role)) {
      next();
      return;
    }
    sendError(res, 403, 'دسترسی غیرمجاز.');
  };
}

export function permissionGuard(_permissions: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 401, 'احراز هویت لازم است.');
      return;
    }
    if (req.user.role === 'super_admin' || req.user.permissions.includes('*')) {
      next();
      return;
    }
    const hasPermission = _permissions.length === 0 || _permissions.some((p) => req.user!.permissions.includes(p));
    if (hasPermission) {
      next();
      return;
    }
    sendError(res, 403, 'دسترسی غیرمجاز.');
  };
}

export function sessionGuard(_req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  next();
}

export function merchantGuard(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    sendError(res, 401, 'احراز هویت لازم است.');
    return;
  }

  if (!req.user.merchantId) {
    sendError(res, 403, 'این حساب به پذیرنده‌ای مرتبط نیست.');
    return;
  }

  next();
}
