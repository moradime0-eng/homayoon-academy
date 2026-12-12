import jwt, { SignOptions } from 'jsonwebtoken';
import { getConfig } from '../../platform/config/config';
import { JwtPayload, TokenPair } from './auth.types';

export class TokenService {
  signAccessToken(payload: JwtPayload): string {
    const cfg = getConfig();
    return jwt.sign(payload, cfg.jwt.accessSecret, { expiresIn: cfg.jwt.accessExpiresIn } as SignOptions);
  }

  signRefreshToken(payload: JwtPayload): string {
    const cfg = getConfig();
    return jwt.sign(payload, cfg.jwt.refreshSecret, { expiresIn: cfg.jwt.refreshExpiresIn } as SignOptions);
  }

  signTokenPair(payload: JwtPayload): TokenPair {
    return {
      accessToken: this.signAccessToken(payload),
      refreshToken: this.signRefreshToken(payload),
    };
  }

  verifyAccessToken(token: string): JwtPayload {
    const cfg = getConfig();
    return jwt.verify(token, cfg.jwt.accessSecret) as JwtPayload;
  }

  verifyRefreshToken(token: string): JwtPayload {
    const cfg = getConfig();
    return jwt.verify(token, cfg.jwt.refreshSecret) as JwtPayload;
  }
}

export const tokenService = new TokenService();
