import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, nowIso, readLocalStore, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const projectSchema = z.object({
  schoolId: z.string().uuid().optional(),
  moduleId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(220),
  summary: z.string().trim().max(2000).optional()
});

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read projects for this school');
  if (!can(context.role, 'projects:read')) return forbidden('Missing project read permission');

  const store = await readLocalStore();
  const rows = store.projects
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (context.role === 'student' ? item.studentId === context.userId : true))
    .filter((item) =>
      context.role === 'parent' ? store.guardianLinks.some((link) => link.schoolId === schoolId && link.parentId === context.userId && link.studentId === item.studentId) : true
    )
    .map((item) => ({
      ...item,
      student: store.users.find((user) => user.id === item.studentId)?.displayName ?? 'Unknown',
      stage: item.status,
      moduleTitle: store.modules.find((module) => module.id === item.moduleId)?.title
    }))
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
  if (!can(context.role, 'projects:write')) return forbidden('Missing project write permission');

  const parsed = projectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid project payload', parsed.error.flatten());
  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot create projects for this school');

  const data = await updateLocalStore((store) => {
    const studentId = context.role === 'student' ? context.userId : parsed.data.studentId;
    if (!studentId || !store.users.some((user) => user.id === studentId && user.schoolId === schoolId && user.role === 'student')) {
      throw badRequest('Student does not belong to this school');
    }
    if (parsed.data.moduleId && !store.modules.some((module) => module.id === parsed.data.moduleId && module.schoolId === schoolId)) {
      throw badRequest('Module does not belong to this school');
    }

    const timestamp = nowIso();
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      moduleId: parsed.data.moduleId,
      studentId,
      title: parsed.data.title,
      summary: parsed.data.summary,
      status: 'draft' as const,
      createdAt: timestamp,
      updatedAt: timestamp
    };
    store.projects.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'project.create',
      entityType: 'project',
      entityId: item.id,
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  });

  return json({ data }, { status: 201 });
};
