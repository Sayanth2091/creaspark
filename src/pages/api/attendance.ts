import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, readLocalStore, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const attendanceSchema = z.object({
  schoolId: z.string().uuid().optional(),
  classId: z.string().uuid(),
  sectionId: z.string().uuid().optional(),
  studentId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['present', 'absent', 'late', 'excused']),
  note: z.string().trim().max(500).optional()
});

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();

  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read attendance for this school');
  if (!can(context.role, 'school:manage') && !['teacher', 'student', 'parent'].includes(context.role)) return forbidden('Missing attendance read permission');

  const date = url.searchParams.get('date');
  const store = await readLocalStore();
  const rows = store.attendance
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (context.role === 'student' ? item.studentId === context.userId : true))
    .filter((item) =>
      context.role === 'parent' ? store.guardianLinks.some((link) => link.schoolId === schoolId && link.parentId === context.userId && link.studentId === item.studentId) : true
    )
    .filter((item) => (date ? item.date === date : true))
    .map((item) => ({
      ...item,
      student: store.users.find((user) => user.id === item.studentId)?.displayName,
      className: store.classes.find((classRecord) => classRecord.id === item.classId)?.name,
      sectionName: store.sections.find((section) => section.id === item.sectionId)?.name
    }));

  return json({ data: rows, pagination: { page: 1, pageSize: 50, total: rows.length } });
};

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!['super_admin', 'school_admin', 'teacher'].includes(context.role)) return forbidden('Missing attendance write permission');

  const parsed = attendanceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid attendance payload', parsed.error.flatten());

  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot mark attendance for this school');

  const data = await updateLocalStore((store) => {
    if (!store.users.some((user) => user.id === parsed.data.studentId && user.schoolId === schoolId && user.role === 'student')) {
      throw badRequest('Student does not belong to this school');
    }
    if (!store.classes.some((item) => item.id === parsed.data.classId && item.schoolId === schoolId)) {
      throw badRequest('Class does not belong to this school');
    }

    const existing = store.attendance.find(
      (item) => item.schoolId === schoolId && item.studentId === parsed.data.studentId && item.date === parsed.data.date
    );
    if (existing) {
      existing.status = parsed.data.status;
      existing.note = parsed.data.note;
      existing.markedById = context.userId;
      return existing;
    }

    const item = {
      id: crypto.randomUUID(),
      schoolId,
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId,
      studentId: parsed.data.studentId,
      date: parsed.data.date,
      status: parsed.data.status,
      markedById: context.userId,
      note: parsed.data.note
    };
    store.attendance.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'attendance.mark',
      entityType: 'attendance',
      entityId: item.id,
      metadata: { status: item.status, date: item.date },
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  });

  return json({ data }, { status: 201 });
};
