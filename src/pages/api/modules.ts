import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, nowIso, readLocalStore, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const createModuleSchema = z.object({
  schoolId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(220),
  summary: z.string().trim().max(2000).optional(),
  status: z.enum(['draft', 'review', 'published']).default('draft')
});

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read modules for this school');
  if (!can(context.role, 'modules:read')) return forbidden('Missing module read permission');

  const store = await readLocalStore();
  const rows = store.modules
    .filter((module) => module.schoolId === schoolId)
    .filter((module) => (['student', 'parent'].includes(context.role) ? module.status === 'published' : true))
    .map((module) => ({
      ...module,
      owner: store.users.find((user) => user.id === module.createdById)?.displayName ?? 'Unknown',
      className: store.classes.find((item) => item.id === module.classId)?.name,
      sectionName: store.sections.find((item) => item.id === module.sectionId)?.name
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return json({
    data: rows,
    pagination: {
      page: 1,
      pageSize: 20,
      total: rows.length
    }
  });
};

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!can(context.role, 'modules:write')) return forbidden('Missing module write permission');

  const parsed = createModuleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid module payload', parsed.error.flatten());
  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot create modules for this school');

  const data = await updateLocalStore((store) => {
    if (parsed.data.classId && !store.classes.some((item) => item.id === parsed.data.classId && item.schoolId === schoolId)) {
      throw badRequest('Class does not belong to this school');
    }
    if (parsed.data.sectionId && !store.sections.some((item) => item.id === parsed.data.sectionId && item.schoolId === schoolId)) {
      throw badRequest('Section does not belong to this school');
    }

    const timestamp = nowIso();
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId,
      createdById: context.userId,
      title: parsed.data.title,
      summary: parsed.data.summary,
      status: parsed.data.status,
      publishedAt: parsed.data.status === 'published' ? timestamp : undefined,
      createdAt: timestamp,
      updatedAt: timestamp
    };
    store.modules.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'module.create',
      entityType: 'module',
      entityId: item.id,
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  }).catch((error) => {
    if (error instanceof Response) throw error;
    throw error;
  });

  return json({ data }, { status: 201 });
};
