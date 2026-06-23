import type { APIRoute } from 'astro';
import { json, unauthorized } from '@/lib/http';
import { readLocalStore, userProfile } from '@/lib/local-store';
import { getRequestContext } from '@/lib/tenancy';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();

  const store = await readLocalStore();
  const user = store.users.find((item) => item.id === context.userId && item.isActive);
  if (!user) return unauthorized('Session user is no longer active');

  return json({
    data: {
      user: userProfile(store, user),
      schools: context.role === 'super_admin' ? store.schools : store.schools.filter((school) => school.id === context.schoolId),
      branches: store.branches.filter((branch) => branch.schoolId === context.schoolId),
      classes: store.classes.filter((item) => item.schoolId === context.schoolId),
      sections: store.sections.filter((item) => item.schoolId === context.schoolId)
    }
  });
};
