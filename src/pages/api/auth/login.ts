import type { APIRoute } from 'astro';
import { z } from 'zod';
import { signSession } from '@/lib/auth';
import { badRequest, forbidden, json, sessionCookie, unauthorized } from '@/lib/http';
import { findUserByIdentifier, normalizeIdentifier, readLocalStore, userProfile, verifyLocalPassword } from '@/lib/local-store';
import { isRateLimited, rateLimitResponse } from '@/lib/rate-limit';
import { getRuntimeEnv } from '@/lib/runtime-env';
import { jwtSecret } from '@/lib/secrets';

export const prerender = false;

const loginSchema = z.object({
  identifier: z.string().trim().min(5).max(255),
  password: z.string().min(6).max(120),
  type: z.enum(['email', 'mobile']).default('email')
});

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  if (isRateLimited(`login:${clientAddress}`, 8, 60 * 60 * 1000)) return rateLimitResponse();

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid login payload', parsed.error.flatten());

  const store = await readLocalStore();
  const user = findUserByIdentifier(store, parsed.data.type, normalizeIdentifier(parsed.data.type, parsed.data.identifier));
  if (!user) return unauthorized('Invalid credentials');
  if (!(await verifyLocalPassword(parsed.data.password, user.passwordHash))) return unauthorized('Invalid credentials');
  if (!user.schoolId && user.role !== 'super_admin') return forbidden('User is missing school assignment');

  const env = getRuntimeEnv(locals);
  const secret = jwtSecret(env);
  const accessToken = await signSession(
    {
      sub: user.id,
      schoolId: user.schoolId,
      branchId: user.branchId,
      role: user.role,
      mfa: !user.mfaEnabled
    },
    secret,
    env?.JWT_ISSUER,
    env?.JWT_AUDIENCE
  );

  return json(
    {
      accessToken,
      tokenType: 'Bearer',
      expiresInSeconds: 7200,
      requiresMfa: user.mfaEnabled,
      user: userProfile(store, user)
    },
    {
      headers: {
        'set-cookie': sessionCookie(accessToken, 7200, env.ENVIRONMENT === 'production' || new URL(request.url).protocol === 'https:')
      }
    }
  );
};
