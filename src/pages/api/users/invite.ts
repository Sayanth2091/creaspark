import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, normalizeIdentifier, nowIso, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const inviteSchema = z.object({
  schoolId: z.string().uuid().optional(),
  displayName: z.string().trim().min(2).max(160),
  role: z.enum(['school_admin', 'teacher', 'student', 'parent']),
  identifierType: z.enum(['email', 'mobile']),
  identifier: z.string().trim().min(5).max(255)
});

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!can(context.role, 'users:manage')) return forbidden('Missing user management permission');

  const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid invite payload', parsed.error.flatten());
  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot invite users for this school');

  const data = await updateLocalStore(async (store) => {
    const identifier = normalizeIdentifier(parsed.data.identifierType, parsed.data.identifier);
    if (store.authIdentifiers.some((item) => item.type === parsed.data.identifierType && item.value === identifier)) {
      throw new Error('duplicate_identifier');
    }

    const timestamp = nowIso();
    const user = {
      id: crypto.randomUUID(),
      schoolId,
      branchId: context.branchId,
      displayName: parsed.data.displayName,
      role: parsed.data.role,
      passwordHash: undefined,
      mfaEnabled: ['school_admin', 'teacher'].includes(parsed.data.role),
      isActive: false,
      createdAt: timestamp
    };
    store.users.unshift(user);
    store.authIdentifiers.push({
      id: crypto.randomUUID(),
      userId: user.id,
      type: parsed.data.identifierType,
      value: identifier,
      verifiedAt: timestamp
    });
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'user.invite',
      entityType: 'user',
      entityId: user.id,
      metadata: { role: user.role },
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return {
      id: user.id,
      schoolId,
      displayName: user.displayName,
      role: user.role,
      identifierType: parsed.data.identifierType,
      identifier,
      inviteStatus: 'pending_setup',
      mfaRequired: user.mfaEnabled
    };
  }).catch((error) => {
    if (error instanceof Error && error.message === 'duplicate_identifier') {
      return undefined;
    }
    throw error;
  });

  if (!data) return badRequest('This email or mobile is already assigned');

  return json({ data }, { status: 201 });
};
