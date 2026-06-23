import { describe, expect, it } from 'vitest';
import { hashLocalPassword, normalizeIdentifier, verifyLocalPassword } from '../../src/lib/local-store';

describe('local store helpers', () => {
  it('normalizes email and mobile identifiers', () => {
    expect(normalizeIdentifier('email', '  Mira@School.Local ')).toBe('mira@school.local');
    expect(normalizeIdentifier('mobile', '+91 (98472) 61840')).toBe('+919847261840');
  });

  it('verifies hashed passwords with the same secret material', async () => {
    const hash = await hashLocalPassword('school123');
    await expect(verifyLocalPassword('school123', hash)).resolves.toBe(true);
    await expect(verifyLocalPassword('wrong-password', hash)).resolves.toBe(false);
  });
});

