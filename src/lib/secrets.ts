import type { RuntimeEnv } from './runtime-env';

const unsafeJwtSecrets = new Set(['development-secret-change-before-production-32b', 'replace-with-32-byte-secret']);
const unsafeOtpPeppers = new Set(['development-pepper', 'replace-with-random-pepper']);

function isProduction(env: RuntimeEnv | undefined) {
  return env?.ENVIRONMENT === 'production';
}

export function jwtSecret(env: RuntimeEnv | undefined) {
  const value = env?.JWT_SECRET ?? 'development-secret-change-before-production-32b';
  if (isProduction(env) && unsafeJwtSecrets.has(value)) {
    throw new Error('JWT_SECRET must be set to a strong production secret');
  }
  return value;
}

export function otpPepper(env: RuntimeEnv | undefined) {
  const value = env?.OTP_PEPPER ?? 'development-pepper';
  if (isProduction(env) && unsafeOtpPeppers.has(value)) {
    throw new Error('OTP_PEPPER must be set to a strong production secret');
  }
  return value;
}
