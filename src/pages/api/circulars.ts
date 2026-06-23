import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, nowIso, readLocalStore, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const circularSchema = z.object({
  schoolId: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(220),
  audience: z.enum(['school', 'branch', 'class', 'section', 'role']).default('school'),
  fileId: z.string().uuid().optional(),
  acknowledgementRequired: z.boolean().default(true)
});

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read circulars for this school');
  if (!can(context.role, 'announcements:read')) return forbidden('Missing circular read permission');

  const store = await readLocalStore();
  const rows = store.circulars
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (['student', 'parent'].includes(context.role) ? item.status === 'published' : true))
    .map((item) => ({ ...item, acknowledgements: item.acknowledgementRequired ? '0 / pending' : 'Not required' }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return json({
    data: rows,
    pagination: { page: 1, pageSize: 20, total: rows.length }
  });
};

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!can(context.role, 'announcements:write')) return forbidden('Missing circular write permission');

  const parsed = circularSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid circular payload', parsed.error.flatten());
  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot create circulars for this school');

  const data = await updateLocalStore((store) => {
    if (parsed.data.fileId && !store.files.some((file) => file.id === parsed.data.fileId && file.schoolId === schoolId)) {
      throw badRequest('File does not belong to this school');
    }

    const timestamp = nowIso();
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      createdById: context.userId,
      title: parsed.data.title,
      audience: parsed.data.audience,
      fileId: parsed.data.fileId,
      acknowledgementRequired: parsed.data.acknowledgementRequired,
      status: 'review' as const,
      createdAt: timestamp,
      updatedAt: timestamp
    };
    store.circulars.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'circular.create',
      entityType: 'circular',
      entityId: item.id,
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  });

  return json({ data }, { status: 201 });
};
