import type { APIRoute } from 'astro';
import { forbidden, json, unauthorized } from '@/lib/http';
import { readLocalStore } from '@/lib/local-store';
import { canAccessSchool, getRequestContext } from '@/lib/tenancy';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals, url }) => {
  const context = await getRequestContext({ request, locals });
  if (!context) return unauthorized();

  const schoolId = url.searchParams.get('schoolId') ?? context.schoolId;
  if (!schoolId || !canAccessSchool(context, schoolId)) return forbidden('Cannot read dashboard for this school');

  const store = await readLocalStore();
  const users = store.users.filter((user) => user.schoolId === schoolId);
  const students = users.filter((user) => user.role === 'student');
  const visibleStudentIds = new Set(
    context.role === 'student'
      ? [context.userId]
      : context.role === 'parent'
        ? store.guardianLinks.filter((link) => link.schoolId === schoolId && link.parentId === context.userId).map((link) => link.studentId)
        : students.map((student) => student.id)
  );
  const visibleAttendance = store.attendance
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (['student', 'parent'].includes(context.role) ? visibleStudentIds.has(item.studentId) : true));
  const presentToday = visibleAttendance.filter((item) => item.status === 'present').length;
  const attendanceTotal = visibleAttendance.length;
  const feeDue = store.feeInvoices
    .filter((item) => item.schoolId === schoolId && ['due', 'overdue'].includes(item.status))
    .filter((item) => (['student', 'parent'].includes(context.role) ? visibleStudentIds.has(item.studentId) : true))
    .reduce((sum, item) => sum + item.amount, 0);
  const schoolWide = ['super_admin', 'school_admin', 'teacher'].includes(context.role);
  const visibleClassIds = new Set(
    ['student', 'parent'].includes(context.role)
      ? store.enrollments.filter((item) => item.schoolId === schoolId && visibleStudentIds.has(item.studentId)).map((item) => item.classId)
      : []
  );
  const visibleModules = store.modules
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (schoolWide ? true : item.status === 'published'))
    .filter((item) => (schoolWide || !item.classId ? true : visibleClassIds.has(item.classId)));
  const visibleTimetable = store.timetable
    .filter((item) => item.schoolId === schoolId)
    .filter((item) => (schoolWide ? true : visibleClassIds.has(item.classId)));

  return json({
    data: {
      school: store.schools.find((item) => item.id === schoolId),
      counts: {
        users: schoolWide ? users.length : visibleStudentIds.size,
        students: schoolWide ? students.length : visibleStudentIds.size,
        teachers: schoolWide ? users.filter((user) => user.role === 'teacher').length : 0,
        modules: visibleModules.length,
        announcements: store.announcements.filter((item) => item.schoolId === schoolId).length,
        projects: store.projects.filter((item) => item.schoolId === schoolId).filter((item) => (schoolWide ? true : visibleStudentIds.has(item.studentId))).length
      },
      attendanceRate: attendanceTotal ? Math.round((presentToday / attendanceTotal) * 1000) / 10 : null,
      feeDue,
      timetable: visibleTimetable,
      recentAudit: canAccessSchool(context, schoolId) && ['super_admin', 'school_admin'].includes(context.role) ? store.auditLogs.filter((item) => item.schoolId === schoolId).slice(-8).reverse() : []
    }
  });
};
