import { Request } from 'express';
import { Types } from 'mongoose';

export interface JwtPayload {
  sub: string;
  role: string;
  tokenVersion?: number;
}

export interface AuthenticatedUser {
  id: string;
  role: string;
  merchantId?: string;
  permissions: string[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface UserAgentInfo {
  ip?: string;
  userAgent?: string;
  browser?: string;
  device?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export type ObjectIdLike = string | Types.ObjectId;
