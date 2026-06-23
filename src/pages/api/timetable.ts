import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, readLocalStore, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const timetableSchema = z.object({
  schoolId: z.string().uuid().optional(),
  classId: z.string().uuid(),
  sectionId: z.string().uuid().optional(),
  dayOfWeek: z.number().int().min(0).max(6),
  startsAt: z.string().regex(/^\d{2}:\d{2}$/),
  endsAt: z.string().regex(/^\d{2}:\d{2}$/),
  subject: z.string().trim().min(2).max(120),
  teacherId: z.string().uuid(),
  room: z.string().trim().max(80).optional()
});

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();

  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read timetable for this school');
  if (!can(context.role, 'modules:read')) return forbidden('Missing timetable read permission');

  const store = await readLocalStore();
  const visibleClassIds = new Set(
    context.role === 'student'
      ? store.enrollments.filter((item) => item.schoolId === schoolId && item.studentId === context.userId).map((item) => item.classId)
      : context.role === 'parent'
        ? store.guardianLinks
            .filter((link) => link.schoolId === schoolId && link.parentId === context.userId)
            .flatMap((link) => store.enrollments.filter((item) => item.schoolId === schoolId && item.studentId === link.studentId).map((item) => item.classId))
        : []
  );
  const rows = store.timetable
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (['student', 'parent'].includes(context.role) ? visibleClassIds.has(item.classId) : true))
    .map((item) => ({
      ...item,
      teacher: store.users.find((user) => user.id === item.teacherId)?.displayName,
      className: store.classes.find((classRecord) => classRecord.id === item.classId)?.name,
      sectionName: store.sections.find((section) => section.id === item.sectionId)?.name
    }))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startsAt.localeCompare(b.startsAt));

  return json({ data: rows, pagination: { page: 1, pageSize: 50, total: rows.length } });
};

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!can(context.role, 'school:manage')) return forbidden('Missing timetable write permission');

  const parsed = timetableSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid timetable payload', parsed.error.flatten());

  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot create timetable entries for this school');

  const data = await updateLocalStore((store) => {
    if (!store.classes.some((item) => item.id === parsed.data.classId && item.schoolId === schoolId)) {
      throw badRequest('Class does not belong to this school');
    }
    if (!store.users.some((user) => user.id === parsed.data.teacherId && user.schoolId === schoolId && user.role === 'teacher')) {
      throw badRequest('Teacher does not belong to this school');
    }
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId,
      dayOfWeek: parsed.data.dayOfWeek,
      startsAt: parsed.data.startsAt,
      endsAt: parsed.data.endsAt,
      subject: parsed.data.subject,
      teacherId: parsed.data.teacherId,
      room: parsed.data.room
    };
    store.timetable.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'timetable.create',
      entityType: 'timetable_entry',
      entityId: item.id,
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  });

  return json({ data }, { status: 201 });
};
