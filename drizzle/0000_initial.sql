create type role as enum ('super_admin', 'school_admin', 'teacher', 'student', 'parent');
create type auth_identifier_type as enum ('email', 'mobile');
create type otp_channel as enum ('sms', 'email');
create type content_status as enum ('draft', 'review', 'published', 'archived');
create type audience as enum ('school', 'branch', 'class', 'section', 'role', 'individual');

create table schools (
  id uuid primary key default gen_random_uuid(),
  name varchar(160) not null,
  slug varchar(120) not null unique,
  domain varchar(255),
  brand jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table branches (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  name varchar(160) not null,
  code varchar(40) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (school_id, code)
);

create table users (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references schools(id),
  branch_id uuid references branches(id),
  display_name varchar(160) not null,
  role role not null,
  password_hash text,
  mfa_enabled boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table auth_identifiers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  type auth_identifier_type not null,
  value varchar(255) not null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (type, value)
);

create table classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  branch_id uuid references branches(id),
  name varchar(120) not null,
  academic_year varchar(40) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table sections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  class_id uuid not null references classes(id),
  name varchar(80) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (class_id, name)
);

create table modules (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  class_id uuid references classes(id),
  section_id uuid references sections(id),
  created_by_id uuid not null references users(id),
  title varchar(220) not null,
  summary text,
  status content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  created_by_id uuid not null references users(id),
  title varchar(220) not null,
  body text not null,
  audience audience not null default 'school',
  status content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  module_id uuid references modules(id),
  student_id uuid not null references users(id),
  title varchar(220) not null,
  summary text,
  status varchar(60) not null default 'draft',
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table files (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id),
  uploaded_by_id uuid not null references users(id),
  r2_key text not null unique,
  file_name varchar(255) not null,
  mime_type varchar(120) not null,
  byte_size integer not null,
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table otp_challenges (
  id uuid primary key default gen_random_uuid(),
  channel otp_channel not null,
  identifier varchar(255) not null,
  otp_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  request_ip varchar(80),
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references schools(id),
  actor_id uuid references users(id),
  action varchar(120) not null,
  entity_type varchar(120) not null,
  entity_id uuid,
  metadata jsonb,
  ip_address varchar(80),
  user_agent text,
  created_at timestamptz not null default now()
);

create index users_school_role_idx on users(school_id, role);
create index modules_school_status_idx on modules(school_id, status);
create index announcements_school_status_idx on announcements(school_id, status);
create index projects_school_student_idx on projects(school_id, student_id);
create index files_school_idx on files(school_id);
create index audit_school_created_idx on audit_logs(school_id, created_at);
