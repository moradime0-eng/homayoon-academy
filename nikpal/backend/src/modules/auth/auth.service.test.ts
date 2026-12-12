import argon2 from 'argon2';
import { validatePasswordPolicy } from '../security/password-policy';
import { tokenService } from './token.service';

describe('Phase 3 auth foundation', () => {
  it('enforces enterprise password policy', () => {
    expect(validatePasswordPolicy('Weakpass1')).toBe(false);
    expect(validatePasswordPolicy('StrongPass1!')).toBe(true);
  });

  it('hashes passwords with argon2 without storing plaintext', async () => {
    const password = 'StrongPass1!';
    const hash = await argon2.hash(password);

    expect(hash).not.toContain(password);
    await expect(argon2.verify(hash, password)).resolves.toBe(true);
  });

  it('signs and verifies JWT access tokens', () => {
    const token = tokenService.signAccessToken({ sub: '507f1f77bcf86cd799439011', role: 'admin' });
    const payload = tokenService.verifyAccessToken(token);

    expect(payload.sub).toBe('507f1f77bcf86cd799439011');
    expect(payload.role).toBe('admin');
  });
});
