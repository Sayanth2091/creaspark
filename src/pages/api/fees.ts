import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, readLocalStore, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const feeSchema = z.object({
  schoolId: z.string().uuid().optional(),
  studentId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  amount: z.number().positive().max(10000000),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['draft', 'due', 'paid', 'overdue', 'waived']).default('due')
});

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();

  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read fees for this school');
  if (!can(context.role, 'school:manage') && context.role !== 'parent' && context.role !== 'student') return forbidden('Missing fee read permission');

  const store = await readLocalStore();
  const rows = store.feeInvoices
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (context.role === 'student' ? item.studentId === context.userId : true))
    .filter((item) =>
      context.role === 'parent' ? store.guardianLinks.some((link) => link.schoolId === schoolId && link.parentId === context.userId && link.studentId === item.studentId) : true
    )
    .map((item) => ({ ...item, student: store.users.find((user) => user.id === item.studentId)?.displayName }));

  return json({ data: rows, pagination: { page: 1, pageSize: 50, total: rows.length } });
};

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!can(context.role, 'school:manage')) return forbidden('Missing fee write permission');

  const parsed = feeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid fee payload', parsed.error.flatten());

  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot create fees for this school');

  const data = await updateLocalStore((store) => {
    if (!store.users.some((user) => user.id === parsed.data.studentId && user.schoolId === schoolId && user.role === 'student')) {
      throw badRequest('Student does not belong to this school');
    }
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      studentId: parsed.data.studentId,
      title: parsed.data.title,
      amount: parsed.data.amount,
      dueDate: parsed.data.dueDate,
      status: parsed.data.status
    };
    store.feeInvoices.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'fee.create',
      entityType: 'fee_invoice',
      entityId: item.id,
      metadata: { amount: item.amount, dueDate: item.dueDate },
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  });

  return json({ data }, { status: 201 });
};
