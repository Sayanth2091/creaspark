import type { APIRoute } from 'astro';
import { json } from '@/lib/http';
import { getRuntimeEnv } from '@/lib/runtime-env';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const env = getRuntimeEnv(locals);

  return json({
    ok: true,
    service: env?.APP_NAME ?? 'CREASPARK',
    environment: env?.ENVIRONMENT ?? 'development',
    checks: {
      cloudflareRuntime: Boolean(locals.runtime),
      r2Binding: Boolean(env?.CREASPARK_FILES),
      hyperdriveBinding: Boolean(env?.HYPERDRIVE)
    }
  });
};
