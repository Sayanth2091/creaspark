import { describe, expect, it } from 'vitest';
import { createOtp, hashOtp, loginIdentifierSchema, signSession, verifySession } from '../../src/lib/auth';

describe('auth helpers', () => {
  it('normalizes email and mobile identifiers', () => {
    expect(loginIdentifierSchema.parse('Mira@OrchidStem.Local')).toEqual({
      type: 'email',
      value: 'mira@orchidstem.local'
    });
    expect(loginIdentifierSchema.parse('+91 98472 61840')).toEqual({
      type: 'mobile',
      value: '+919847261840'
    });
  });

  it('creates a six digit OTP', () => {
    const code = createOtp();
    expect(code).toMatch(/^\d{6}$/);
  });

  it('hashes OTPs deterministically per identifier and secret', async () => {
    const alpha = await hashOtp('123456', 'user-a');
    const alphaAgain = await hashOtp('123456', 'user-a');
    const beta = await hashOtp('123456', 'user-b');

    expect(alpha).toBe(alphaAgain);
    expect(alpha).not.toBe(beta);
  });

  it('signs and verifies sessions with the same secret', async () => {
    const secret = 'unit-test-secret';
    const token = await signSession(
      {
        sub: '11111111-1111-4111-8111-111111111111',
        schoolId: '22222222-2222-4222-8222-222222222222',
        branchId: '33333333-3333-4333-8333-333333333333',
        role: 'teacher',
        mfa: false
      },
      secret
    );

    const payload = await verifySession(token, secret);
    expect(payload.sub).toBe('11111111-1111-4111-8111-111111111111');
    expect(payload.role).toBe('teacher');
    expect(payload.schoolId).toBe('22222222-2222-4222-8222-222222222222');
  });

  it('rejects verification with the wrong secret', async () => {
    const token = await signSession(
      {
        sub: '11111111-1111-4111-8111-111111111111',
        role: 'teacher',
        mfa: false
      },
      'right-secret'
    );

    await expect(verifySession(token, 'wrong-secret')).rejects.toBeTruthy();
  });
});

