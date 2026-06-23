import type { APIRoute } from 'astro';
import { z } from 'zod';
import { createOtp, otpChannelSchema } from '@/lib/auth';
import { badRequest, json, unauthorized } from '@/lib/http';
import { createOtpChallenge, findUserByIdentifier, normalizeIdentifier, updateLocalStore } from '@/lib/local-store';
import { sendOtp } from '@/lib/notifications';
import { isRateLimited, rateLimitResponse } from '@/lib/rate-limit';
import { getRuntimeEnv } from '@/lib/runtime-env';
import { otpPepper } from '@/lib/secrets';

export const prerender = false;

const requestSchema = z.object({
  channel: otpChannelSchema,
  identifier: z.string().trim().min(5).max(255)
});

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  if (isRateLimited(`otp:${clientAddress}`, 5, 15 * 60 * 1000)) return rateLimitResponse();

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid OTP request', parsed.error.flatten());

  const identifierType = parsed.data.channel === 'email' ? 'email' : 'mobile';
  const identifier = normalizeIdentifier(identifierType, parsed.data.identifier);
  const code = createOtp();
  const env = getRuntimeEnv(locals);
  const expiresInMinutes = 5;

  const challenge = await updateLocalStore(async (store) => {
    const user = findUserByIdentifier(store, identifierType, identifier);
    if (!user) return undefined;

    return createOtpChallenge(store, {
      channel: parsed.data.channel,
      identifier,
      code,
      pepper: otpPepper(env),
      requestIp: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
  });

  if (!challenge) return unauthorized('Could not verify this request');

  await sendOtp({
    channel: parsed.data.channel,
    identifier,
    code,
    expiresInMinutes,
    logCode: env.ENVIRONMENT !== 'production'
  });

  return json({
    challengeId: challenge.id,
    expiresInSeconds: expiresInMinutes * 60,
    delivery: {
      provider: 'mock',
      channel: parsed.data.channel,
      accepted: true
    },
    developmentOnly: env.ENVIRONMENT === 'production' ? undefined : { code }
  });
};
