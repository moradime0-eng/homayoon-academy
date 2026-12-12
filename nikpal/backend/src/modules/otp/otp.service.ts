import speakeasy from 'speakeasy';

export interface OtpProvider {
  generateSecret(label: string): string;
  verify(token: string, secret: string): boolean;
}

export class TotpProvider implements OtpProvider {
  generateSecret(label: string): string {
    return speakeasy.generateSecret({ name: `NikPal:${label}`, length: 32 }).base32;
  }

  verify(token: string, secret: string): boolean {
    return speakeasy.totp.verify({ secret, encoding: 'base32', token, window: 1 });
  }
}

export class SmsOtpProvider implements OtpProvider {
  generateSecret(): string {
    throw new Error('SMS OTP provider is prepared for future implementation.');
  }

  verify(): boolean {
    throw new Error('SMS OTP provider is prepared for future implementation.');
  }
}

export class EmailOtpProvider implements OtpProvider {
  generateSecret(): string {
    throw new Error('Email OTP provider is prepared for future implementation.');
  }

  verify(): boolean {
    throw new Error('Email OTP provider is prepared for future implementation.');
  }
}

export const totpProvider = new TotpProvider();
