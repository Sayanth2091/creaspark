export const roles = ['super_admin', 'school_admin', 'teacher', 'student', 'parent'] as const;

export type Role = (typeof roles)[number];

export const permissions = [
  'tenant:manage',
  'school:manage',
  'users:manage',
  'announcements:read',
  'announcements:write',
  'modules:read',
  'modules:write',
  'projects:read',
  'projects:write',
  'files:read',
  'files:write',
  'audit:read'
] as const;

export type Permission = (typeof permissions)[number];

const rolePermissions: Record<Role, Permission[]> = {
  super_admin: [...permissions],
  school_admin: [
    'school:manage',
    'users:manage',
    'announcements:read',
    'announcements:write',
    'modules:read',
    'modules:write',
    'projects:read',
    'projects:write',
    'files:read',
    'files:write',
    'audit:read'
  ],
  teacher: ['announcements:read', 'announcements:write', 'modules:read', 'modules:write', 'projects:read', 'projects:write', 'files:read', 'files:write'],
  student: ['announcements:read', 'modules:read', 'projects:read', 'projects:write', 'files:read', 'files:write'],
  parent: ['announcements:read', 'modules:read', 'projects:read', 'files:read']
};

export function can(role: Role, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export function assertPermission(role: Role, permission: Permission) {
  if (!can(role, permission)) {
    throw new Error(`Role ${role} lacks ${permission}`);
  }
}
