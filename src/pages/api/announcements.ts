import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, nowIso, readLocalStore, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const announcementSchema = z.object({
  schoolId: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(220),
  body: z.string().trim().min(10).max(5000),
  audience: z.enum(['school', 'branch', 'class', 'section', 'role', 'individual']).default('school'),
  status: z.enum(['draft', 'review', 'published']).default('draft')
});

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read announcements for this school');
  if (!can(context.role, 'announcements:read')) return forbidden('Missing announcement read permission');

  const store = await readLocalStore();
  const rows = store.announcements
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (['student', 'parent'].includes(context.role) ? item.status === 'published' : true))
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
  if (!can(context.role, 'announcements:write')) return forbidden('Missing announcement write permission');

  const parsed = announcementSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid announcement payload', parsed.error.flatten());
  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot create announcements for this school');

  const data = await updateLocalStore((store) => {
    const timestamp = nowIso();
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      createdById: context.userId,
      title: parsed.data.title,
      body: parsed.data.body,
      audience: parsed.data.audience,
      status: parsed.data.status,
      publishedAt: parsed.data.status === 'published' ? timestamp : undefined,
      createdAt: timestamp,
      updatedAt: timestamp
    };
    store.announcements.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'announcement.create',
      entityType: 'announcement',
      entityId: item.id,
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  });

  return json({ data }, { status: 201 });
};
