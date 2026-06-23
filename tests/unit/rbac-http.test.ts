import { describe, expect, it } from 'vitest';
import { assertPermission, can } from '../../src/lib/rbac';
import { badRequest, clearSessionCookie, forbidden, hasCsrfHeader, requiresCsrf, sessionCookie, unauthorized } from '../../src/lib/http';

describe('rbac helpers', () => {
  it('allows role-appropriate permissions', () => {
    expect(can('teacher', 'modules:write')).toBe(true);
    expect(can('student', 'users:manage')).toBe(false);
  });

  it('throws a precise error when permission is missing', () => {
    expect(() => assertPermission('parent', 'modules:write')).toThrow('Role parent lacks modules:write');
  });
});

describe('http helpers', () => {
  it('builds and clears session cookies consistently', () => {
    expect(sessionCookie('abc')).toContain('creaspark-session=abc');
    expect(sessionCookie('abc')).toContain('HttpOnly');
    expect(clearSessionCookie()).toContain('Max-Age=0');
  });

  it('detects csrf requirements from request shape', () => {
    const postRequest = new Request('https://example.test/api/modules', { method: 'POST' });
    const bearerRequest = new Request('https://example.test/api/modules', {
      method: 'POST',
      headers: { authorization: 'Bearer token' }
    });
    const csrfRequest = new Request('https://example.test/api/modules', {
      method: 'POST',
      headers: { 'x-creaspark-csrf': '1' }
    });

    expect(requiresCsrf(postRequest)).toBe(true);
    expect(requiresCsrf(bearerRequest)).toBe(false);
    expect(hasCsrfHeader(csrfRequest)).toBe(true);
  });

  it('returns structured error responses', async () => {
    expect(badRequest('Bad input').status).toBe(400);
    expect(unauthorized().status).toBe(401);
    expect(forbidden().status).toBe(403);
  });
});
