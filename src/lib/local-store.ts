import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { hashOtp } from './auth';
import type { Role } from './rbac';

export type ContentStatus = 'draft' | 'review' | 'published' | 'archived';
export type Audience = 'school' | 'branch' | 'class' | 'section' | 'role' | 'individual';

export type SchoolRecord = {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  brand: { primary: string; secondary: string; logoUrl?: string };
};

export type BranchRecord = {
  id: string;
  schoolId: string;
  name: string;
  code: string;
};

export type UserRecord = {
  id: string;
  schoolId?: string;
  branchId?: string;
  displayName: string;
  role: Role;
  passwordHash?: string;
  mfaEnabled: boolean;
  isActive: boolean;
  createdAt: string;
};

export type AuthIdentifierRecord = {
  id: string;
  userId: string;
  type: 'email' | 'mobile';
  value: string;
  verifiedAt?: string;
};

export type ClassRecord = {
  id: string;
  schoolId: string;
  branchId?: string;
  name: string;
  academicYear: string;
};

export type SectionRecord = {
  id: string;
  schoolId: string;
  classId: string;
  name: string;
};

export type EnrollmentRecord = {
  schoolId: string;
  studentId: string;
  classId: string;
  sectionId?: string;
  rollNumber?: string;
};

export type GuardianLinkRecord = {
  schoolId: string;
  parentId: string;
  studentId: string;
  relationship: string;
  canViewProgress: boolean;
};

export type ModuleRecord = {
  id: string;
  schoolId: string;
  classId?: string;
  sectionId?: string;
  createdById: string;
  title: string;
  summary?: string;
  status: ContentStatus;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementRecord = {
  id: string;
  schoolId: string;
  createdById: string;
  title: string;
  body: string;
  audience: Audience;
  status: ContentStatus;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type CircularRecord = {
  id: string;
  schoolId: string;
  createdById: string;
  title: string;
  audience: Exclude<Audience, 'individual'>;
  fileId?: string;
  acknowledgementRequired: boolean;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
};

export type ProjectRecord = {
  id: string;
  schoolId: string;
  moduleId?: string;
  studentId: string;
  title: string;
  summary?: string;
  status: 'draft' | 'submitted' | 'under_review' | 'feedback_sent';
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type FileRecord = {
  id: string;
  schoolId: string;
  uploadedById: string;
  r2Key: string;
  fileName: string;
  mimeType: string;
  byteSize: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type OtpChallengeRecord = {
  id: string;
  channel: 'sms' | 'email';
  identifier: string;
  otpHash: string;
  attempts: number;
  expiresAt: string;
  consumedAt?: string;
  requestIp?: string;
  userAgent?: string;
  createdAt: string;
};

export type AuditLogRecord = {
  id: string;
  schoolId?: string;
  actorId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
};

export type AttendanceRecord = {
  id: string;
  schoolId: string;
  classId: string;
  sectionId?: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  markedById: string;
  note?: string;
};

export type FeeInvoiceRecord = {
  id: string;
  schoolId: string;
  studentId: string;
  title: string;
  amount: number;
  dueDate: string;
  status: 'draft' | 'due' | 'paid' | 'overdue' | 'waived';
  paidAt?: string;
};

export type TimetableEntryRecord = {
  id: string;
  schoolId: string;
  classId: string;
  sectionId?: string;
  dayOfWeek: number;
  startsAt: string;
  endsAt: string;
  subject: string;
  teacherId: string;
  room?: string;
};

export type LocalStore = {
  version: number;
  schools: SchoolRecord[];
  branches: BranchRecord[];
  users: UserRecord[];
  authIdentifiers: AuthIdentifierRecord[];
  classes: ClassRecord[];
  sections: SectionRecord[];
  enrollments: EnrollmentRecord[];
  guardianLinks: GuardianLinkRecord[];
  modules: ModuleRecord[];
  announcements: AnnouncementRecord[];
  circulars: CircularRecord[];
  projects: ProjectRecord[];
  files: FileRecord[];
  otpChallenges: OtpChallengeRecord[];
  auditLogs: AuditLogRecord[];
  attendance: AttendanceRecord[];
  feeInvoices: FeeInvoiceRecord[];
  timetable: TimetableEntryRecord[];
};

const dataPath = resolve(process.cwd(), '.local-data', 'creaspark.json');
const localCredentialsPath = resolve(process.cwd(), 'local-credentials.json');
let writeQueue = Promise.resolve();

type LocalSeedCredentials = {
  password: string;
  schoolAdminEmail: string;
  teacherEmail: string;
  studentEmail: string;
  parentMobile: string;
  secondSchoolAdminEmail: string;
};

async function readLocalSeedCredentials(): Promise<LocalSeedCredentials> {
  try {
    const raw = await readFile(localCredentialsPath, 'utf8');
    const data = JSON.parse(raw) as Partial<LocalSeedCredentials>;
    const required: Array<keyof LocalSeedCredentials> = [
      'password',
      'schoolAdminEmail',
      'teacherEmail',
      'studentEmail',
      'parentMobile',
      'secondSchoolAdminEmail'
    ];

    for (const key of required) {
      if (typeof data[key] !== 'string' || !data[key]?.trim()) {
        throw new Error(`Missing ${key}`);
      }
    }

    return data as LocalSeedCredentials;
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'unknown error';
    throw new Error(`Missing or invalid local-credentials.json for local seed data: ${reason}`);
  }
}

export function nowIso() {
  return new Date().toISOString();
}

export function normalizeIdentifier(typeOrChannel: 'email' | 'mobile' | 'sms', value: string) {
  if (typeOrChannel === 'email') return value.trim().toLowerCase();
  return value.trim().replace(/[\s()-]/g, '');
}

export async function hashLocalPassword(password: string) {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations: 210000
    },
    keyMaterial,
    256
  );
  const hash = Array.from(new Uint8Array(bits))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  const encodedSalt = Array.from(salt)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `pbkdf2-sha256$210000$${encodedSalt}$${hash}`;
}

export async function verifyLocalPassword(password: string, passwordHash?: string) {
  if (!passwordHash) return false;

  if (!passwordHash.startsWith('pbkdf2-sha256$')) {
    const legacyDigest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`creaspark-local:${password}`));
    const legacyHash = Array.from(new Uint8Array(legacyDigest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    return legacyHash === passwordHash;
  }

  const [, iterationsRaw, saltHex, expectedHash] = passwordHash.split('$');
  const iterations = Number(iterationsRaw);
  if (!Number.isSafeInteger(iterations) || iterations < 120000 || !saltHex || !expectedHash) return false;

  const salt = new Uint8Array(saltHex.match(/.{1,2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations
    },
    keyMaterial,
    256
  );
  const actualHash = Array.from(new Uint8Array(bits))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return actualHash === expectedHash;
}

async function seedStore(): Promise<LocalStore> {
  const createdAt = nowIso();
  const credentials = await readLocalSeedCredentials();
  const passwordHash = await hashLocalPassword(credentials.password);
  const schoolId = '22222222-2222-4222-8222-222222222222';
  const secondSchoolId = '2aaaaaaa-2222-4222-8222-222222222222';
  const branchId = '33333333-3333-4333-8333-333333333333';
  const grade8Id = '44444444-4444-4444-8444-444444444444';
  const grade8BId = '55555555-5555-4555-8555-555555555555';
  const adminId = '11111111-1111-4111-8111-111111111111';
  const teacherId = '12111111-1111-4111-8111-111111111111';
  const studentId = '13111111-1111-4111-8111-111111111111';
  const parentId = '14111111-1111-4111-8111-111111111111';

  return {
    version: 1,
    schools: [
      {
        id: schoolId,
        name: 'Orchid Valley STEM School',
        slug: 'orchid-valley-stem',
        domain: 'orchidstem.local',
        brand: { primary: '#d96518', secondary: '#224238' }
      },
      {
        id: secondSchoolId,
        name: 'Riverbend Public Academy',
        slug: 'riverbend-public',
        domain: 'riverbend.local',
        brand: { primary: '#256f73', secondary: '#2f3b46' }
      }
    ],
    branches: [
      { id: branchId, schoolId, name: 'Main Campus', code: 'MAIN' },
      { id: '3aaaaaaa-3333-4333-8333-333333333333', schoolId: secondSchoolId, name: 'North Block', code: 'NORTH' }
    ],
    users: [
      { id: adminId, schoolId, branchId, displayName: 'Priya Nair', role: 'school_admin', passwordHash, mfaEnabled: true, isActive: true, createdAt },
      { id: teacherId, schoolId, branchId, displayName: 'Mira Fernandes', role: 'teacher', passwordHash, mfaEnabled: false, isActive: true, createdAt },
      { id: studentId, schoolId, branchId, displayName: 'Aarav Mehta', role: 'student', passwordHash, mfaEnabled: false, isActive: true, createdAt },
      { id: parentId, schoolId, branchId, displayName: 'Sameer Kulkarni', role: 'parent', passwordHash, mfaEnabled: false, isActive: true, createdAt },
      {
        id: '1aaaaaaa-1111-4111-8111-111111111111',
        schoolId: secondSchoolId,
        branchId: '3aaaaaaa-3333-4333-8333-333333333333',
        displayName: 'Farah Siddiqui',
        role: 'school_admin',
        passwordHash,
        mfaEnabled: true,
        isActive: true,
        createdAt
      }
    ],
    authIdentifiers: [
      { id: crypto.randomUUID(), userId: adminId, type: 'email', value: normalizeIdentifier('email', credentials.schoolAdminEmail), verifiedAt: createdAt },
      { id: crypto.randomUUID(), userId: teacherId, type: 'email', value: normalizeIdentifier('email', credentials.teacherEmail), verifiedAt: createdAt },
      { id: crypto.randomUUID(), userId: studentId, type: 'email', value: normalizeIdentifier('email', credentials.studentEmail), verifiedAt: createdAt },
      { id: crypto.randomUUID(), userId: parentId, type: 'mobile', value: normalizeIdentifier('mobile', credentials.parentMobile), verifiedAt: createdAt },
      { id: crypto.randomUUID(), userId: '1aaaaaaa-1111-4111-8111-111111111111', type: 'email', value: normalizeIdentifier('email', credentials.secondSchoolAdminEmail), verifiedAt: createdAt }
    ],
    classes: [
      { id: grade8Id, schoolId, branchId, name: 'Grade 8', academicYear: '2026-2027' },
      { id: '4aaaaaaa-4444-4444-8444-444444444444', schoolId, branchId, name: 'Grade 7', academicYear: '2026-2027' }
    ],
    sections: [
      { id: grade8BId, schoolId, classId: grade8Id, name: 'Section B' },
      { id: '5aaaaaaa-5555-4555-8555-555555555555', schoolId, classId: '4aaaaaaa-4444-4444-8444-444444444444', name: 'Section A' }
    ],
    enrollments: [{ schoolId, studentId, classId: grade8Id, sectionId: grade8BId, rollNumber: '8B-17' }],
    guardianLinks: [{ schoolId, parentId, studentId, relationship: 'Father', canViewProgress: true }],
    modules: [
      {
        id: crypto.randomUUID(),
        schoolId,
        classId: grade8Id,
        sectionId: grade8BId,
        createdById: teacherId,
        title: 'AI Foundations',
        summary: 'Prompts, model behavior, and responsible classroom use.',
        status: 'published',
        publishedAt: createdAt,
        createdAt,
        updatedAt: createdAt
      }
    ],
    announcements: [
      {
        id: crypto.randomUUID(),
        schoolId,
        createdById: adminId,
        title: 'STEM showcase registrations open',
        body: 'Families can register student teams for the June STEM showcase from the school office.',
        audience: 'school',
        status: 'published',
        publishedAt: createdAt,
        createdAt,
        updatedAt: createdAt
      }
    ],
    circulars: [
      {
        id: crypto.randomUUID(),
        schoolId,
        createdById: adminId,
        title: 'Lab safety and equipment handling',
        audience: 'class',
        acknowledgementRequired: true,
        status: 'published',
        createdAt,
        updatedAt: createdAt
      }
    ],
    projects: [
      {
        id: crypto.randomUUID(),
        schoolId,
        moduleId: undefined,
        studentId,
        title: 'Smart irrigation sensor',
        summary: 'Prototype using soil moisture sensing and a small pump relay.',
        status: 'under_review',
        submittedAt: createdAt,
        createdAt,
        updatedAt: createdAt
      }
    ],
    files: [],
    otpChallenges: [],
    auditLogs: [],
    attendance: [
      { id: crypto.randomUUID(), schoolId, classId: grade8Id, sectionId: grade8BId, studentId, date: '2026-06-18', status: 'present', markedById: teacherId }
    ],
    feeInvoices: [{ id: crypto.randomUUID(), schoolId, studentId, title: 'Term 1 activity fee', amount: 2750, dueDate: '2026-07-05', status: 'due' }],
    timetable: [
      { id: crypto.randomUUID(), schoolId, classId: grade8Id, sectionId: grade8BId, dayOfWeek: 1, startsAt: '09:00', endsAt: '09:45', subject: 'AI Lab', teacherId, room: 'STEM Lab 2' },
      { id: crypto.randomUUID(), schoolId, classId: grade8Id, sectionId: grade8BId, dayOfWeek: 1, startsAt: '10:00', endsAt: '10:45', subject: 'Mathematics', teacherId, room: 'Room 8B' }
    ]
  };
}

async function persistStore(store: LocalStore) {
  await mkdir(dirname(dataPath), { recursive: true });
  await writeFile(dataPath, `${JSON.stringify(store, null, 2)}\n`, 'utf8');
}

export async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await readFile(dataPath, 'utf8');
    return JSON.parse(raw) as LocalStore;
  } catch {
    const store = await seedStore();
    await persistStore(store);
    return store;
  }
}

export async function updateLocalStore<T>(mutator: (store: LocalStore) => T | Promise<T>) {
  const run = async () => {
    const store = await readLocalStore();
    const result = await mutator(store);
    await persistStore(store);
    return result;
  };

  const task = writeQueue.then(run, run);
  writeQueue = task.then(
    () => undefined,
    () => undefined
  );
  return task;
}

export function findUserByIdentifier(store: LocalStore, type: 'email' | 'mobile', value: string) {
  const normalized = normalizeIdentifier(type, value);
  const identifier = store.authIdentifiers.find((item) => item.type === type && item.value === normalized && item.verifiedAt);
  if (!identifier) return undefined;
  return store.users.find((user) => user.id === identifier.userId && user.isActive);
}

export function userProfile(store: LocalStore, user: UserRecord) {
  const school = user.schoolId ? store.schools.find((item) => item.id === user.schoolId) : undefined;
  const branch = user.branchId ? store.branches.find((item) => item.id === user.branchId) : undefined;
  const identifiers = store.authIdentifiers.filter((item) => item.userId === user.id);
  return {
    id: user.id,
    schoolId: user.schoolId,
    branchId: user.branchId,
    displayName: user.displayName,
    role: user.role,
    mfaEnabled: user.mfaEnabled,
    schoolName: school?.name,
    branchName: branch?.name,
    identifiers
  };
}

export async function createOtpChallenge(
  store: LocalStore,
  input: {
    channel: 'sms' | 'email';
    identifier: string;
    code: string;
    pepper?: string;
    requestIp?: string;
    userAgent?: string;
  }
) {
  const normalized = normalizeIdentifier(input.channel === 'email' ? 'email' : 'mobile', input.identifier);
  const now = nowIso();
  const challenge: OtpChallengeRecord = {
    id: crypto.randomUUID(),
    channel: input.channel,
    identifier: normalized,
    otpHash: await hashOtp(input.code, normalized, input.pepper),
    attempts: 0,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    requestIp: input.requestIp,
    userAgent: input.userAgent,
    createdAt: now
  };
  store.otpChallenges.push(challenge);
  return challenge;
}

export function appendAudit(
  store: LocalStore,
  input: Omit<AuditLogRecord, 'id' | 'createdAt'>
) {
  store.auditLogs.push({
    id: crypto.randomUUID(),
    createdAt: nowIso(),
    ...input
  });
}
