import { z } from 'zod';
import type { APIContext } from 'astro';
import { verifySession } from './auth';
import { unauthorized } from './http';
import { getRuntimeEnv } from './runtime-env';
import { roles, type Role } from './rbac';
import { jwtSecret } from './secrets';

export const tenantContextSchema = z.object({
  userId: z.string().uuid(),
  schoolId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  role: z.enum(roles)
});

export type TenantContext = z.infer<typeof tenantContextSchema>;

export function requireSchoolContext(context: TenantContext) {
  if (context.role !== 'super_admin' && !context.schoolId) {
    throw new Error('Missing school context for tenant-scoped operation');
  }

  return context.schoolId;
}

export function canAccessSchool(context: TenantContext, schoolId: string) {
  return context.role === 'super_admin' || context.schoolId === schoolId;
}

export function getDemoContext(role: Role = 'teacher'): TenantContext {
  return {
    userId: '11111111-1111-4111-8111-111111111111',
    schoolId: '22222222-2222-4222-8222-222222222222',
    branchId: '33333333-3333-4333-8333-333333333333',
    role
  };
}

function getBearerToken(request: Request) {
  const authorization = request.headers.get('authorization');
  if (authorization?.toLowerCase().startsWith('bearer ')) return authorization.slice(7).trim();

  const cookie = request.headers.get('cookie') ?? '';
  const sessionCookie = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('creaspark-session='));

  return sessionCookie ? decodeURIComponent(sessionCookie.slice('creaspark-session='.length)) : undefined;
}

export async function getRequestContext({ request, locals }: Pick<APIContext, 'request' | 'locals'>) {
  const token = getBearerToken(request);
  if (!token) return undefined;

  try {
    const env = getRuntimeEnv(locals);
    const secret = jwtSecret(env);
    const session = await verifySession(token, secret, env.JWT_ISSUER, env.JWT_AUDIENCE);
    return tenantContextSchema.parse({
      userId: session.sub,
      schoolId: session.schoolId,
      branchId: session.branchId,
      role: session.role
    });
  } catch {
    return undefined;
  }
}

export async function requireRequestContext(context: Pick<APIContext, 'request' | 'locals'>) {
  const tenant = await getRequestContext(context).catch(() => undefined);
  if (!tenant) throw unauthorized();
  return tenant;
}
