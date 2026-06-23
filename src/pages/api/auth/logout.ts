import type { APIRoute } from 'astro';
import { clearSessionCookie, json } from '@/lib/http';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const secure = locals.runtime?.env?.ENVIRONMENT === 'production' || new URL(request.url).protocol === 'https:';
  return json(
    { ok: true },
    {
      headers: {
        'set-cookie': clearSessionCookie(secure)
      }
    }
  );
};
