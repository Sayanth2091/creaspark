import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar
} from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['super_admin', 'school_admin', 'teacher', 'student', 'parent']);
export const authIdentifierTypeEnum = pgEnum('auth_identifier_type', ['email', 'mobile']);
export const otpChannelEnum = pgEnum('otp_channel', ['sms', 'email']);
export const contentStatusEnum = pgEnum('content_status', ['draft', 'review', 'published', 'archived']);
export const audienceEnum = pgEnum('audience', ['school', 'branch', 'class', 'section', 'role', 'individual']);

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true })
};

export const schools = pgTable(
  'schools',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    domain: varchar('domain', { length: 255 }),
    brand: jsonb('brand').$type<{ primary: string; secondary: string; logoUrl?: string }>(),
    ...timestamps
  },
  (table) => [uniqueIndex('schools_slug_idx').on(table.slug)]
);

export const branches = pgTable(
  'branches',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    name: varchar('name', { length: 160 }).notNull(),
    code: varchar('code', { length: 40 }).notNull(),
    ...timestamps
  },
  (table) => [uniqueIndex('branches_school_code_idx').on(table.schoolId, table.code), index('branches_school_idx').on(table.schoolId)]
);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id),
    branchId: uuid('branch_id').references(() => branches.id),
    displayName: varchar('display_name', { length: 160 }).notNull(),
    role: roleEnum('role').notNull(),
    passwordHash: text('password_hash'),
    mfaEnabled: boolean('mfa_enabled').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ...timestamps
  },
  (table) => [index('users_school_role_idx').on(table.schoolId, table.role), index('users_branch_idx').on(table.branchId)]
);

export const authIdentifiers = pgTable(
  'auth_identifiers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id).notNull(),
    type: authIdentifierTypeEnum('type').notNull(),
    value: varchar('value', { length: 255 }).notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    ...timestamps
  },
  (table) => [uniqueIndex('auth_identifiers_type_value_idx').on(table.type, table.value), index('auth_identifiers_user_idx').on(table.userId)]
);

export const classes = pgTable(
  'classes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    branchId: uuid('branch_id').references(() => branches.id),
    name: varchar('name', { length: 120 }).notNull(),
    academicYear: varchar('academic_year', { length: 40 }).notNull(),
    ...timestamps
  },
  (table) => [index('classes_school_year_idx').on(table.schoolId, table.academicYear)]
);

export const sections = pgTable(
  'sections',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    classId: uuid('class_id').references(() => classes.id).notNull(),
    name: varchar('name', { length: 80 }).notNull(),
    ...timestamps
  },
  (table) => [uniqueIndex('sections_class_name_idx').on(table.classId, table.name), index('sections_school_idx').on(table.schoolId)]
);

export const enrollments = pgTable(
  'enrollments',
  {
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    studentId: uuid('student_id').references(() => users.id).notNull(),
    classId: uuid('class_id').references(() => classes.id).notNull(),
    sectionId: uuid('section_id').references(() => sections.id),
    rollNumber: varchar('roll_number', { length: 40 }),
    ...timestamps
  },
  (table) => [primaryKey({ columns: [table.schoolId, table.studentId, table.classId] }), index('enrollments_section_idx').on(table.sectionId)]
);

export const guardianLinks = pgTable(
  'guardian_links',
  {
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    parentId: uuid('parent_id').references(() => users.id).notNull(),
    studentId: uuid('student_id').references(() => users.id).notNull(),
    relationship: varchar('relationship', { length: 80 }).notNull(),
    canViewProgress: boolean('can_view_progress').default(true).notNull(),
    ...timestamps
  },
  (table) => [primaryKey({ columns: [table.schoolId, table.parentId, table.studentId] }), index('guardian_links_student_idx').on(table.studentId)]
);

export const modules = pgTable(
  'modules',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    classId: uuid('class_id').references(() => classes.id),
    sectionId: uuid('section_id').references(() => sections.id),
    createdById: uuid('created_by_id').references(() => users.id).notNull(),
    title: varchar('title', { length: 220 }).notNull(),
    summary: text('summary'),
    status: contentStatusEnum('status').default('draft').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...timestamps
  },
  (table) => [index('modules_school_status_idx').on(table.schoolId, table.status), index('modules_class_idx').on(table.classId)]
);

export const announcements = pgTable(
  'announcements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    createdById: uuid('created_by_id').references(() => users.id).notNull(),
    title: varchar('title', { length: 220 }).notNull(),
    body: text('body').notNull(),
    audience: audienceEnum('audience').default('school').notNull(),
    status: contentStatusEnum('status').default('draft').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...timestamps
  },
  (table) => [index('announcements_school_status_idx').on(table.schoolId, table.status), index('announcements_published_idx').on(table.publishedAt)]
);

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    moduleId: uuid('module_id').references(() => modules.id),
    studentId: uuid('student_id').references(() => users.id).notNull(),
    title: varchar('title', { length: 220 }).notNull(),
    summary: text('summary'),
    status: varchar('status', { length: 60 }).default('draft').notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    ...timestamps
  },
  (table) => [index('projects_school_student_idx').on(table.schoolId, table.studentId), index('projects_module_idx').on(table.moduleId)]
);

export const files = pgTable(
  'files',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id).notNull(),
    uploadedById: uuid('uploaded_by_id').references(() => users.id).notNull(),
    r2Key: text('r2_key').notNull(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    mimeType: varchar('mime_type', { length: 120 }).notNull(),
    byteSize: integer('byte_size').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ...timestamps
  },
  (table) => [uniqueIndex('files_r2_key_idx').on(table.r2Key), index('files_school_idx').on(table.schoolId)]
);

export const otpChallenges = pgTable(
  'otp_challenges',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    channel: otpChannelEnum('channel').notNull(),
    identifier: varchar('identifier', { length: 255 }).notNull(),
    otpHash: text('otp_hash').notNull(),
    attempts: integer('attempts').default(0).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    requestIp: varchar('request_ip', { length: 80 }),
    userAgent: text('user_agent'),
    ...timestamps
  },
  (table) => [index('otp_identifier_idx').on(table.identifier), index('otp_expires_idx').on(table.expiresAt)]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    schoolId: uuid('school_id').references(() => schools.id),
    actorId: uuid('actor_id').references(() => users.id),
    action: varchar('action', { length: 120 }).notNull(),
    entityType: varchar('entity_type', { length: 120 }).notNull(),
    entityId: uuid('entity_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ipAddress: varchar('ip_address', { length: 80 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index('audit_school_created_idx').on(table.schoolId, table.createdAt), index('audit_actor_idx').on(table.actorId)]
);

export const schoolRelations = relations(schools, ({ many }) => ({
  branches: many(branches),
  users: many(users),
  modules: many(modules),
  announcements: many(announcements)
}));

export const moduleRelations = relations(modules, ({ one }) => ({
  school: one(schools, { fields: [modules.schoolId], references: [schools.id] }),
  createdBy: one(users, { fields: [modules.createdById], references: [users.id] })
}));

export const rowLevelSecuritySql = sql`
  alter table schools enable row level security;
  alter table branches enable row level security;
  alter table users enable row level security;
  alter table classes enable row level security;
  alter table sections enable row level security;
  alter table modules enable row level security;
  alter table announcements enable row level security;
  alter table projects enable row level security;
  alter table files enable row level security;
  alter table audit_logs enable row level security;
`;
