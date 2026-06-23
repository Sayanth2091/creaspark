export function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...(init.headers ?? {})
    }
  });
}

export function sessionCookie(token: string, maxAgeSeconds = 7200, secure = true) {
  const parts = [
    `creaspark-session=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
    'SameSite=Lax'
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(secure = true) {
  const parts = ['creaspark-session=', 'Path=/', 'Max-Age=0', 'HttpOnly', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function requiresCsrf(request: Request) {
  const authorization = request.headers.get('authorization');
  if (authorization?.toLowerCase().startsWith('bearer ')) return false;
  return request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS';
}

export function hasCsrfHeader(request: Request) {
  return request.headers.get('x-creaspark-csrf') === '1';
}

export function csrfFailure() {
  return json({ error: 'csrf_required', message: 'Missing request verification header' }, { status: 403 });
}

export function badRequest(message: string, details?: unknown) {
  return json({ error: 'bad_request', message, details }, { status: 400 });
}

export function unauthorized(message = 'Authentication required') {
  return json({ error: 'unauthorized', message }, { status: 401 });
}

export function forbidden(message = 'Not allowed') {
  return json({ error: 'forbidden', message }, { status: 403 });
}

export function notFound(message = 'Not found') {
  return json({ error: 'not_found', message }, { status: 404 });
}

export function serverError(message = 'Unexpected server error') {
  return json({ error: 'server_error', message }, { status: 500 });
}
