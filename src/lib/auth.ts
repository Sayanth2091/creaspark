import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { roles } from './rbac';

const encoder = new TextEncoder();

export const loginIdentifierSchema = z.union([
  z.string().email().transform((value) => ({ type: 'email' as const, value: value.toLowerCase() })),
  z.preprocess(
    (value) => (typeof value === 'string' ? value.replace(/[\s()-]/g, '') : value),
    z
      .string()
      .regex(/^\+?[1-9]\d{7,14}$/)
  )
    .transform((value) => ({ type: 'mobile' as const, value: value.replace(/\s+/g, '') }))
]);

export const otpChannelSchema = z.enum(['sms', 'email']);

export const sessionPayloadSchema = z.object({
  sub: z.string().uuid(),
  schoolId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  role: z.enum(roles),
  mfa: z.boolean().default(false)
});

export type SessionPayload = z.infer<typeof sessionPayloadSchema>;

export async function hashOtp(code: string, identifier: string, pepper = 'development-pepper') {
  const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(pepper), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: encoder.encode(identifier),
      iterations: 120000
    },
    keyMaterial,
    256
  );
  const otpBytes = encoder.encode(code);
  const baseBytes = new Uint8Array(bits);
  const combined = new Uint8Array(baseBytes.byteLength + otpBytes.byteLength);
  combined.set(baseBytes);
  combined.set(otpBytes, baseBytes.byteLength);
  const digest = await crypto.subtle.digest('SHA-256', combined);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function createOtp() {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(array[0] % 1000000).padStart(6, '0');
}

export async function signSession(payload: SessionPayload, secret: string, issuer = 'creaspark', audience = 'creaspark-portal') {
  const key = encoder.encode(secret);
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime('2h')
    .sign(key);
}

export async function verifySession(token: string, secret: string, issuer = 'creaspark', audience = 'creaspark-portal') {
  const key = encoder.encode(secret);
  const result = await jwtVerify(token, key, { issuer, audience });
  return sessionPayloadSchema.parse(result.payload);
}
