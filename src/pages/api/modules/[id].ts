import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, notFound, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, nowIso, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const updateModuleSchema = z.object({
  title: z.string().trim().min(3).max(220).optional(),
  summary: z.string().trim().max(2000).optional(),
  status: z.enum(['draft', 'review', 'published', 'archived']).optional()
});

export const PATCH: APIRoute = async ({ request, locals, params, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!can(context.role, 'modules:write')) return forbidden('Missing module write permission');

  const moduleId = params.id;
  if (!moduleId) return badRequest('Missing module id');

  const parsed = updateModuleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid module update payload', parsed.error.flatten());

  const result = await updateLocalStore((store) => {
    const module = store.modules.find((item) => item.id === moduleId);
    if (!module) return { status: 'not_found' as const };
    if (!canAccessSchool(context, module.schoolId)) return { status: 'forbidden' as const };

    const timestamp = nowIso();
    if (parsed.data.title !== undefined) module.title = parsed.data.title;
    if (parsed.data.summary !== undefined) module.summary = parsed.data.summary;
    if (parsed.data.status !== undefined) {
      module.status = parsed.data.status;
      if (parsed.data.status === 'published') module.publishedAt = timestamp;
    }
    module.updatedAt = timestamp;

    appendAudit(store, {
      schoolId: module.schoolId,
      actorId: context.userId,
      action: 'module.update',
      entityType: 'module',
      entityId: module.id,
      metadata: parsed.data,
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });

    return { status: 'ok' as const, data: module };
  });

  if (result.status === 'not_found') return notFound('Module not found');
  if (result.status === 'forbidden') return forbidden('Cannot update module for this school');

  return json({ data: result.data });
};
