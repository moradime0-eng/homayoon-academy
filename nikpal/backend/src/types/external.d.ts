declare module 'cookie-parser' {
  import { RequestHandler } from 'express';
  function cookieParser(secret?: string | string[], options?: unknown): RequestHandler;
  export default cookieParser;
}

declare module 'jsonwebtoken' {
  export interface SignOptions {
    expiresIn?: string | number;
  }

  export function sign(payload: string | object | Buffer, secretOrPrivateKey: string, options?: SignOptions): string;
  export function verify(token: string, secretOrPublicKey: string): string | object;

  const jwt: { sign: typeof sign; verify: typeof verify };
  export default jwt;
}

declare module 'speakeasy' {
  interface GenerateSecretOptions { name?: string; length?: number }
  interface GeneratedSecret { base32: string }
  interface TotpVerifyOptions { secret: string; encoding: 'base32'; token: string; window?: number }
  export function generateSecret(options?: GenerateSecretOptions): GeneratedSecret;
  export const totp: { verify(options: TotpVerifyOptions): boolean };
  const speakeasy: { generateSecret: typeof generateSecret; totp: typeof totp };
  export default speakeasy;
}
