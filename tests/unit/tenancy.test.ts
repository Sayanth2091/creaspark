import { describe, expect, it } from 'vitest';
import { canAccessSchool, getDemoContext, requireSchoolContext } from '../../src/lib/tenancy';

describe('tenant helpers', () => {
  it('builds the demo context with a school and branch', () => {
    const context = getDemoContext();
    expect(context.role).toBe('teacher');
    expect(context.schoolId).toBe('22222222-2222-4222-8222-222222222222');
    expect(context.branchId).toBe('33333333-3333-4333-8333-333333333333');
  });

  it('allows super admins to access any school', () => {
    expect(
      canAccessSchool(
        {
          userId: '11111111-1111-4111-8111-111111111111',
          role: 'super_admin'
        },
        '2aaaaaaa-2222-4222-8222-222222222222'
      )
    ).toBe(true);
  });

  it('restricts school-scoped access to the active tenant', () => {
    expect(
      canAccessSchool(
        {
          userId: '11111111-1111-4111-8111-111111111111',
          role: 'teacher',
          schoolId: '22222222-2222-4222-8222-222222222222'
        },
        '2aaaaaaa-2222-4222-8222-222222222222'
      )
    ).toBe(false);
  });

  it('requires a school context for non-super-admin roles', () => {
    expect(() =>
      requireSchoolContext({
        userId: '11111111-1111-4111-8111-111111111111',
        role: 'teacher'
      })
    ).toThrow('Missing school context for tenant-scoped operation');
  });
});

