import type { APIRoute } from 'astro';
import { z } from 'zod';
import { badRequest, csrfFailure, forbidden, hasCsrfHeader, json, requiresCsrf, unauthorized } from '@/lib/http';
import { appendAudit, nowIso, updateLocalStore } from '@/lib/local-store';
import { can } from '@/lib/rbac';
import { getRuntimeEnv } from '@/lib/runtime-env';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

const signUploadSchema = z.object({
  schoolId: z.string().uuid().optional(),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(120),
  byteSize: z.number().int().positive().max(50 * 1024 * 1024)
});

const allowedMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'video/webm',
  'video/mp4'
]);

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();
  if (requiresCsrf(request) && !hasCsrfHeader(request)) return csrfFailure();
  if (!can(context.role, 'files:write')) return forbidden('Missing file write permission');

  const parsed = signUploadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid file upload request', parsed.error.flatten());
  if (!allowedMimeTypes.has(parsed.data.mimeType)) return badRequest('File type is not allowed');
  const schoolId = context.role === 'super_admin' ? parsed.data.schoolId : context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot upload files for this school');

  const env = getRuntimeEnv(locals);
  const key = `${schoolId}/${crypto.randomUUID()}-${parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
  const file = await updateLocalStore((store) => {
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      uploadedById: context.userId,
      r2Key: key,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      byteSize: parsed.data.byteSize,
      metadata: { localOnly: true },
      createdAt: nowIso()
    };
    store.files.unshift(item);
    appendAudit(store, {
      schoolId,
      actorId: context.userId,
      action: 'file.prepare_upload',
      entityType: 'file',
      entityId: item.id,
      metadata: { fileName: item.fileName, byteSize: item.byteSize },
      ipAddress: clientAddress,
      userAgent: request.headers.get('user-agent') ?? undefined
    });
    return item;
  });

  return json({
    fileId: file.id,
    key,
    bucketBound: Boolean(env?.CREASPARK_FILES),
    uploadMethod: 'server-mediated-r2-put',
    maxBytes: 50 * 1024 * 1024,
    expiresInSeconds: 300
  });
};
