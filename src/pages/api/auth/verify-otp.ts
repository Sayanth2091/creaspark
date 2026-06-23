import type { APIRoute } from 'astro';
import { z } from 'zod';
import { hashOtp, signSession } from '@/lib/auth';
import { badRequest, json, sessionCookie, unauthorized } from '@/lib/http';
import { findUserByIdentifier, normalizeIdentifier, updateLocalStore, userProfile } from '@/lib/local-store';
import { isRateLimited, rateLimitResponse } from '@/lib/rate-limit';
import { getRuntimeEnv } from '@/lib/runtime-env';
import { jwtSecret, otpPepper } from '@/lib/secrets';

export const prerender = false;

const verifySchema = z.object({
  challengeId: z.string().uuid(),
  channel: z.enum(['sms', 'email']).default('email'),
  identifier: z.string().trim().min(5).max(255),
  code: z.string().regex(/^\d{6}$/)
});

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  if (isRateLimited(`otp-verify:${clientAddress}`, 20, 15 * 60 * 1000)) return rateLimitResponse();

  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid OTP verification request', parsed.error.flatten());

  const env = getRuntimeEnv(locals);
  const identifierType = parsed.data.channel === 'email' ? 'email' : 'mobile';
  const normalizedIdentifier = normalizeIdentifier(identifierType, parsed.data.identifier);
  const otpHash = await hashOtp(parsed.data.code, normalizedIdentifier, otpPepper(env));
  const secret = jwtSecret(env);

  const result = await updateLocalStore(async (store) => {
    const challenge = store.otpChallenges.find((item) => item.id === parsed.data.challengeId && item.identifier === normalizedIdentifier);
    if (!challenge || challenge.consumedAt) return { verified: false as const, reason: 'invalid' };
    if (new Date(challenge.expiresAt).getTime() < Date.now()) return { verified: false as const, reason: 'expired' };
    if (challenge.attempts >= 5) return { verified: false as const, reason: 'locked' };

    challenge.attempts += 1;
    if (challenge.otpHash !== otpHash) return { verified: false as const, reason: 'mismatch' };

    const user = findUserByIdentifier(store, identifierType, normalizedIdentifier);
    if (!user) return { verified: false as const, reason: 'no_account' };

    challenge.consumedAt = new Date().toISOString();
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

    return {
      verified: true as const,
      accessToken,
      requiresMfa: user.mfaEnabled,
      user: userProfile(store, user)
    };
  });

  if (!result.verified) return unauthorized(`OTP verification failed: ${result.reason}`);

  return json(
    {
      verified: true,
      challengeId: parsed.data.challengeId,
      accessToken: result.accessToken,
      tokenType: 'Bearer',
      expiresInSeconds: 7200,
      requiresMfa: result.requiresMfa,
      user: result.user,
      nextStep: result.requiresMfa ? 'mfa' : 'portal'
    },
    {
      headers: {
        'set-cookie': sessionCookie(result.accessToken, 7200, env.ENVIRONMENT === 'production' || new URL(request.url).protocol === 'https:')
      }
    }
  );
};
