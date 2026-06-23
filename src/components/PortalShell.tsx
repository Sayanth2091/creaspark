import { For, Show, createMemo, createSignal, onMount } from 'solid-js';

type Role = 'Super Admin' | 'School Admin' | 'Teacher' | 'Student' | 'Parent';
type Section =
  | 'dashboard'
  | 'school'
  | 'announcements'
  | 'circulars'
  | 'modules'
  | 'projects'
  | 'users'
  | 'security'
  | 'lms';

type ModuleItem = {
  id?: string;
  title: string;
  subject: string;
  className: string;
  owner: string;
  visibility: string;
  status: 'Draft' | 'Review' | 'Published';
  lessons: number;
  attachments: number;
};

type Announcement = {
  title: string;
  audience: string;
  author: string;
  status: 'Draft' | 'Scheduled' | 'Published';
  date: string;
};

type Circular = {
  title: string;
  audience: string;
  acknowledgements: string;
  file: string;
  status: 'Needs review' | 'Published' | 'Archived';
};

type Project = {
  title: string;
  student: string;
  className: string;
  stage: 'Submitted' | 'Under review' | 'Feedback sent';
  score: string;
};

type UserRecord = {
  name: string;
  role: Role;
  contact: string;
  school: string;
  state: 'Active' | 'Invited' | 'MFA required';
};

type ApiUser = {
  id: string;
  displayName: string;
  role: 'super_admin' | 'school_admin' | 'teacher' | 'student' | 'parent';
  mfaEnabled: boolean;
  schoolName?: string;
  branchName?: string;
};

type TextInputEvent = InputEvent & { currentTarget: HTMLInputElement };
type TextAreaInputEvent = InputEvent & { currentTarget: HTMLTextAreaElement };
type SelectChangeEvent = Event & { currentTarget: HTMLSelectElement };

const roles: Role[] = ['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent'];
const roleLabels: Record<ApiUser['role'], Role> = {
  super_admin: 'Super Admin',
  school_admin: 'School Admin',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent'
};

const apiRoles: Record<Role, ApiUser['role']> = {
  'Super Admin': 'super_admin',
  'School Admin': 'school_admin',
  Teacher: 'teacher',
  Student: 'student',
  Parent: 'parent'
};

async function apiJson<T>(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('content-type', 'application/json');
  if (init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method.toUpperCase())) headers.set('x-creaspark-csrf', '1');

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: 'same-origin'
  });
  const payload = (await response.json().catch(() => ({}))) as { message?: string };
  if (!response.ok) throw new Error(payload.message ?? 'Request failed');
  return payload as T;
}

const navItems: Array<{ id: Section; label: string; roles: Role[] }> = [
  { id: 'dashboard', label: 'Dashboard', roles },
  { id: 'school', label: 'School setup', roles: ['Super Admin', 'School Admin'] },
  { id: 'announcements', label: 'Announcements', roles: ['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent'] },
  { id: 'circulars', label: 'Circulars', roles: ['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent'] },
  { id: 'modules', label: 'Modules', roles: ['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent'] },
  { id: 'projects', label: 'Projects', roles: ['School Admin', 'Teacher', 'Student', 'Parent'] },
  { id: 'users', label: 'Users', roles: ['Super Admin', 'School Admin'] },
  { id: 'security', label: 'Security', roles: ['Super Admin', 'School Admin'] },
  { id: 'lms', label: 'LMS roadmap', roles }
];

const roleCopy: Record<Role, { scope: string; greeting: string }> = {
  'Super Admin': {
    scope: 'All pilot schools',
    greeting: 'Platform command center'
  },
  'School Admin': {
    scope: 'Orchid Valley STEM School',
    greeting: 'School operations workspace'
  },
  Teacher: {
    scope: 'Grade 7 and Grade 8 STEM',
    greeting: 'Teaching and content workspace'
  },
  Student: {
    scope: 'Grade 8, Section B',
    greeting: 'Learning workspace'
  },
  Parent: {
    scope: 'Aarav Mehta profile',
    greeting: 'Parent engagement workspace'
  }
};

const initialModules: ModuleItem[] = [
  {
    title: 'AI Foundations',
    subject: 'Artificial Intelligence',
    className: 'Grade 8 - Section B',
    owner: 'Mira Fernandes',
    visibility: 'Students and parents',
    status: 'Published',
    lessons: 5,
    attachments: 7
  },
  {
    title: 'Robotics Lab Sprint',
    subject: 'Robotics',
    className: 'Grade 7 - Section A',
    owner: 'Rehan Thomas',
    visibility: 'Class sections',
    status: 'Review',
    lessons: 4,
    attachments: 5
  },
  {
    title: 'Creative Coding Studio',
    subject: 'Coding',
    className: 'Grade 6 - Section C',
    owner: 'Anika Rao',
    visibility: 'Students only',
    status: 'Draft',
    lessons: 3,
    attachments: 2
  }
];

const initialAnnouncements: Announcement[] = [
  {
    title: 'STEM showcase registrations open',
    audience: 'Orchid Valley STEM School',
    author: 'Priya Nair',
    status: 'Published',
    date: 'Jun 18, 2026'
  },
  {
    title: 'Grade 8 AI lab timing updated',
    audience: 'Grade 8 - Section B',
    author: 'Mira Fernandes',
    status: 'Scheduled',
    date: 'Jun 20, 2026'
  },
  {
    title: 'Parent orientation for robotics portfolio',
    audience: 'Grade 7 parents',
    author: 'Rehan Thomas',
    status: 'Draft',
    date: 'Jun 24, 2026'
  }
];

const circulars: Circular[] = [
  {
    title: 'Lab safety and equipment handling',
    audience: 'Grades 6-8',
    acknowledgements: '482 / 536',
    file: 'lab-safety-june.pdf',
    status: 'Published'
  },
  {
    title: 'Innovation project submission rules',
    audience: 'STEM program',
    acknowledgements: '211 / 348',
    file: 'project-rules.pdf',
    status: 'Published'
  },
  {
    title: 'AI tools responsible use policy',
    audience: 'Teachers and students',
    acknowledgements: 'Pending',
    file: 'ai-policy-draft.pdf',
    status: 'Needs review'
  }
];

const projects: Project[] = [
  {
    title: 'Smart irrigation sensor',
    student: 'Aarav Mehta',
    className: 'Grade 8 - Section B',
    stage: 'Under review',
    score: '82.5%'
  },
  {
    title: 'Line-following robot',
    student: 'Diya Varghese',
    className: 'Grade 7 - Section A',
    stage: 'Submitted',
    score: 'Pending'
  },
  {
    title: 'Solar tracker prototype',
    student: 'Kabir Sethi',
    className: 'Grade 8 - Section B',
    stage: 'Feedback sent',
    score: '88.4%'
  }
];

const initialUsers: UserRecord[] = [
  {
    name: 'Priya Nair',
    role: 'School Admin',
    contact: 'priya.nair@orchidstem.edu',
    school: 'Orchid Valley STEM',
    state: 'MFA required'
  },
  {
    name: 'Mira Fernandes',
    role: 'Teacher',
    contact: 'Registered staff contact',
    school: 'Orchid Valley STEM',
    state: 'Active'
  },
  {
    name: 'Sameer Kulkarni',
    role: 'Parent',
    contact: 'sameer.k@parentmail.in',
    school: 'Orchid Valley STEM',
    state: 'Invited'
  }
];

const auditLogs = [
  ['OTP request throttled', 'Parent login', '2 min ago', 'Low'],
  ['Circular published', 'AI policy draft', '18 min ago', 'Normal'],
  ['Role permission changed', 'Teacher group', '44 min ago', 'Review'],
  ['Cross-school access denied', 'Modules API', '1 hr ago', 'High']
];

const schoolTree = [
  ['Institution', 'Orchid Valley STEM School', 'Active tenant'],
  ['Branch', 'Main Campus', '1,284 learners'],
  ['Program', 'Creative STEM', 'Grades 6-8'],
  ['Class', 'Grade 8', '4 sections'],
  ['Section', 'Grade 8 - B', '38 students']
];

const studentPlan = [
  ['09:00', 'AI Lab', 'STEM Lab 2'],
  ['10:00', 'Mathematics', 'Room 8B'],
  ['12:20', 'Robotics build review', 'Innovation Lab'],
  ['14:10', 'Project documentation', 'Studio desk']
];

const studentProgress = [
  ['AI Foundations', '68%', 'Lesson 3 of 5'],
  ['Robotics Lab Sprint', '42%', 'Prototype wiring'],
  ['Creative Coding Studio', '86%', 'Animation brief']
];

const studentActions = [
  ['Continue AI Foundations', 'Resume prompts, model behavior, and responsible AI classroom use.', 'Start lesson'],
  ['Submit project log', 'Add the latest sensor test result to Smart irrigation sensor.', 'Upload log'],
  ['Read lab safety circular', 'Acknowledge equipment handling before the next hands-on lab.', 'Open circular'],
  ['Check feedback', 'Review teacher notes on creativity, build quality, and reflection.', 'View feedback']
];

function Badge(props: { tone?: 'orange' | 'sand' | 'zinc' | 'green' | 'red'; children: string | number }) {
  const styles = {
    orange: 'bg-[#fff3df] text-[#a85300] border-[#ffd598]',
    sand: 'bg-[#eaf4ff] text-[#1056d9] border-[#c8ddfa]',
    zinc: 'bg-[#f3f8ff] text-[#52617d] border-[#d9e4f2]',
    green: 'bg-[#e8fbf9] text-[#07856f] border-[#b8eee9]',
    red: 'bg-[#fff0f5] text-[#b4234a] border-[#f3b7cb]'
  };

  return <span class={`rounded-full border px-3 py-1 text-xs font-semibold ${styles[props.tone ?? 'zinc']}`}>{props.children}</span>;
}

function Field(props: {
  label: string;
  value: string;
  placeholder?: string;
  onInput: (value: string) => void;
  type?: 'text' | 'email' | 'tel';
}) {
  return (
    <label class="block">
      <span class="text-sm font-semibold text-[#071844]">{props.label}</span>
      <input
        type={props.type ?? 'text'}
        value={props.value}
        placeholder={props.placeholder}
        onInput={(event: TextInputEvent) => props.onInput(event.currentTarget.value)}
        class="spark-focus spark-input mt-2"
      />
    </label>
  );
}

function SelectField(props: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label class="block">
      <span class="text-sm font-semibold text-[#071844]">{props.label}</span>
      <select
        value={props.value}
        onChange={(event: SelectChangeEvent) => props.onChange(event.currentTarget.value)}
        class="spark-focus spark-input mt-2"
      >
        <For each={props.options}>{(option) => <option>{option}</option>}</For>
      </select>
    </label>
  );
}

function EmptyState(props: { title: string; body: string; action: string }) {
  return (
    <div class="rounded-[8px] border border-dashed border-[#c8ddfa] bg-white/70 p-8 text-center">
      <div class="mx-auto h-1.5 w-14 rounded-full bg-[#1056d9]" />
      <h3 class="mt-5 text-lg font-semibold tracking-tight">{props.title}</h3>
      <p class="mx-auto mt-2 max-w-md text-sm leading-6 text-[#52617d]">{props.body}</p>
      <button class="spark-focus spark-motion spark-btn-secondary mt-6">
        {props.action}
      </button>
    </div>
  );
}

export default function PortalShell() {
  const [role, setRole] = createSignal<Role>('School Admin');
  const [section, setSection] = createSignal<Section>('dashboard');
  const [query, setQuery] = createSignal('');
  const [tenantName, setTenantName] = createSignal('Local school');
  const [branchName, setBranchName] = createSignal('Main branch');
  const [signedInUser, setSignedInUser] = createSignal('Local user');
  const [systemMessage, setSystemMessage] = createSignal('');
  const [loading, setLoading] = createSignal(true);
  const [moduleTitle, setModuleTitle] = createSignal('');
  const [editingModuleId, setEditingModuleId] = createSignal('');
  const [editingModuleTitle, setEditingModuleTitle] = createSignal('');
  const [moduleClass, setModuleClass] = createSignal('Grade 8 - Section B');
  const [moduleVisibility, setModuleVisibility] = createSignal('Students and parents');
  const [announcementTitle, setAnnouncementTitle] = createSignal('');
  const [announcementBody, setAnnouncementBody] = createSignal('');
  const [announcementAudience, setAnnouncementAudience] = createSignal('Whole school');
  const [inviteName, setInviteName] = createSignal('');
  const [inviteContact, setInviteContact] = createSignal('');
  const [inviteRole, setInviteRole] = createSignal<Role>('Teacher');
  const [modules, setModules] = createSignal(initialModules);
  const [announcements, setAnnouncements] = createSignal(initialAnnouncements);
  const [users, setUsers] = createSignal(initialUsers);
  const [dashboardStats, setDashboardStats] = createSignal<Array<[string, string, string]>>([
    ['Active users', '0', 'Local data'],
    ['Students', '0', 'Tenant scoped'],
    ['Attendance today', '--', 'Awaiting records'],
    ['Fee due', '0', 'Local invoices']
  ]);

  const visibleNav = createMemo(() => navItems.filter((item) => item.roles.includes(role())));
  const mobilePrimaryNav = createMemo(() =>
    visibleNav().filter((item) => ['dashboard', 'modules', 'projects', 'announcements'].includes(item.id)).slice(0, 4)
  );
  const currentSectionLabel = createMemo(() => visibleNav().find((item) => item.id === section())?.label ?? 'Dashboard');
  const currentCopy = createMemo(() => roleCopy[role()]);
  const filteredModules = createMemo(() =>
    modules().filter((item) => `${item.title} ${item.subject} ${item.className}`.toLowerCase().includes(query().toLowerCase()))
  );
  const filteredUsers = createMemo(() =>
    users().filter((item) => `${item.name} ${item.role} ${item.contact}`.toLowerCase().includes(query().toLowerCase()))
  );

  onMount(() => {
    void loadPortal();
  });

  async function loadPortal() {
    try {
      setLoading(true);
      setSystemMessage('');

      const [me, dashboard, modulePayload, announcementPayload, projectPayload] = await Promise.all([
        apiJson<{ data: { user: ApiUser } }>('/api/me'),
        apiJson<{ data: { counts: Record<string, number>; attendanceRate: number | null; feeDue: number } }>('/api/dashboard'),
        apiJson<{ data: Array<{ id: string; title: string; summary?: string; status: string; owner?: string; className?: string; sectionName?: string }> }>('/api/modules'),
        apiJson<{ data: Array<{ title: string; audience: string; status: string; createdAt: string; createdById: string }> }>('/api/announcements'),
        apiJson<{ data: Array<{ title: string; student: string; status: string }> }>('/api/projects')
      ]);

      const apiUser = me.data.user;
      setRole(roleLabels[apiUser.role]);
      setTenantName(apiUser.schoolName ?? 'Local school');
      setBranchName(apiUser.branchName ?? 'Main branch');
      setSignedInUser(apiUser.displayName);

      setDashboardStats([
        ['Active users', String(dashboard.data.counts.users), `${dashboard.data.counts.teachers} teachers`],
        ['Students', String(dashboard.data.counts.students), 'Enrolled locally'],
        ['Attendance today', dashboard.data.attendanceRate === null ? '--' : `${dashboard.data.attendanceRate}%`, 'Marked records'],
        ['Fee due', `INR ${dashboard.data.feeDue.toLocaleString('en-IN')}`, 'Open invoices']
      ]);

      setModules(
        modulePayload.data.map((item) => ({
          id: item.id,
          title: item.title,
          subject: item.summary ?? 'STEM',
          className: [item.className, item.sectionName].filter(Boolean).join(' - ') || 'Whole school',
          owner: item.owner ?? 'School team',
          visibility: 'Tenant scoped',
          status: item.status === 'published' ? 'Published' : item.status === 'review' ? 'Review' : 'Draft',
          lessons: 0,
          attachments: 0
        }))
      );

      setAnnouncements(
        announcementPayload.data.map((item) => ({
          title: item.title,
          audience: item.audience,
          author: 'School team',
          status: item.status === 'published' ? 'Published' : item.status === 'review' ? 'Scheduled' : 'Draft',
          date: new Date(item.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
        }))
      );

      setUsers([
        {
          name: apiUser.displayName,
          role: roleLabels[apiUser.role],
          contact: apiUser.schoolName ?? 'Signed in',
          school: apiUser.schoolName ?? 'Local school',
          state: apiUser.mfaEnabled ? 'MFA required' : 'Active'
        },
        ...initialUsers
      ]);

      if (projectPayload.data.length) {
        setSystemMessage(`${projectPayload.data.length} project record${projectPayload.data.length === 1 ? '' : 's'} loaded for this tenant.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load portal data.';
      setSystemMessage(message);
      if (message.toLowerCase().includes('authentication')) window.location.href = '/login';
    } finally {
      setLoading(false);
    }
  }

  async function addModule() {
    if (!moduleTitle().trim()) return;
    try {
      const payload = await apiJson<{ data: { id: string; title: string; summary?: string; status: string } }>('/api/modules', {
        method: 'POST',
        body: JSON.stringify({
          title: moduleTitle().trim(),
          summary: `${moduleClass()} - ${moduleVisibility()}`,
          status: 'draft'
        })
      });
      setModules([
        {
          id: payload.data.id,
          title: payload.data.title,
          subject: payload.data.summary ?? 'STEM',
          className: moduleClass(),
          owner: signedInUser(),
          visibility: moduleVisibility(),
          status: 'Draft',
          lessons: 0,
          attachments: 0
        },
        ...modules()
      ]);
      setModuleTitle('');
      setSystemMessage('Module saved to local tenant data.');
    } catch (error) {
      setSystemMessage(error instanceof Error ? error.message : 'Could not save module.');
    }
  }

  function startModuleEdit(item: ModuleItem) {
    if (!item.id) return;
    setEditingModuleId(item.id);
    setEditingModuleTitle(item.title);
  }

  async function saveModuleEdit() {
    const id = editingModuleId();
    const title = editingModuleTitle().trim();
    if (!id || !title) return;

    try {
      const payload = await apiJson<{ data: { id: string; title: string } }>(`/api/modules/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title })
      });
      setModules(modules().map((item) => (item.id === payload.data.id ? { ...item, title: payload.data.title } : item)));
      setEditingModuleId('');
      setEditingModuleTitle('');
      setSystemMessage('Module changes saved to local tenant data.');
    } catch (error) {
      setSystemMessage(error instanceof Error ? error.message : 'Could not update module.');
    }
  }

  async function addAnnouncement() {
    if (!announcementTitle().trim() || !announcementBody().trim()) return;
    try {
      const payload = await apiJson<{ data: { title: string; audience: string; createdAt: string } }>('/api/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: announcementTitle().trim(),
          body: announcementBody().trim(),
          audience: announcementAudience() === 'Whole school' ? 'school' : 'section',
          status: 'draft'
        })
      });
      setAnnouncements([
        {
          title: payload.data.title,
          audience: payload.data.audience,
          author: signedInUser(),
          status: 'Draft',
          date: new Date(payload.data.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
        },
        ...announcements()
      ]);
      setAnnouncementTitle('');
      setAnnouncementBody('');
      setSystemMessage('Announcement saved as a local draft.');
    } catch (error) {
      setSystemMessage(error instanceof Error ? error.message : 'Could not save announcement.');
    }
  }

  async function addUser() {
    if (!inviteName().trim() || !inviteContact().trim()) return;
    try {
      const contact = inviteContact().trim();
      const payload = await apiJson<{ data: { displayName: string; role: ApiUser['role']; identifier: string; mfaRequired: boolean } }>('/api/users/invite', {
        method: 'POST',
        body: JSON.stringify({
          displayName: inviteName().trim(),
          role: apiRoles[inviteRole()],
          identifierType: contact.includes('@') ? 'email' : 'mobile',
          identifier: contact
        })
      });
      setUsers([
        {
          name: payload.data.displayName,
          role: roleLabels[payload.data.role],
          contact: payload.data.identifier,
          school: tenantName(),
          state: payload.data.mfaRequired ? 'MFA required' : 'Invited'
        },
        ...users()
      ]);
      setInviteName('');
      setInviteContact('');
      setSystemMessage('User added locally. Account setup is pending.');
    } catch (error) {
      setSystemMessage(error instanceof Error ? error.message : 'Could not invite user.');
    }
  }

  return (
    <div class="min-h-[100dvh] bg-[#f3f8ff] text-[#071844]">
      <aside class="fixed inset-y-0 left-0 hidden w-80 flex-col border-r border-[#d9e4f2] bg-white/92 px-5 py-6 backdrop-blur-xl lg:flex">
        <a href="/" class="spark-focus flex items-center gap-3 rounded-[8px]">
          <img src="/creaspark-logo.jpeg" alt="Creaspark logo" class="spark-logo size-11" />
          <span>
            <span class="block text-sm font-semibold tracking-tight">CREASPARK</span>
            <span class="text-xs text-[#52617d]">{currentCopy().scope}</span>
          </span>
        </a>

        <div class="mt-8 rounded-[8px] border border-[#c8ddfa] bg-[#eaf4ff] p-4">
          <p class="text-xs font-semibold uppercase tracking-[0.16em] text-[#1056d9]">Current role</p>
          <select
            value={role()}
            onChange={(event: SelectChangeEvent) => {
              setRole(event.currentTarget.value as Role);
              setSection('dashboard');
            }}
            disabled
            class="spark-focus mt-3 w-full rounded-[8px] border border-[#c8ddfa] bg-white px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-80"
          >
            <For each={roles}>{(item) => <option>{item}</option>}</For>
          </select>
        </div>

        <nav class="mt-8 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Portal navigation">
          <For each={visibleNav()}>
            {(item) => (
              <button
                type="button"
                onClick={() => setSection(item.id)}
                class={`spark-focus spark-motion block w-full rounded-[8px] px-4 py-3 text-left text-sm font-semibold ${
                  section() === item.id ? 'bg-[#1056d9] text-white shadow-[0_16px_34px_-26px_rgba(16,86,217,0.9)]' : 'text-[#52617d] hover:bg-[#eaf4ff] hover:text-[#071844]'
                }`}
              >
                {item.label}
              </button>
            )}
          </For>
        </nav>

        <div class="mt-4 rounded-[8px] border border-[#d9e4f2] bg-[#f3f8ff] p-4">
          <p class="text-sm font-semibold">Tenant guard</p>
          <p class="mt-2 text-xs leading-5 text-[#52617d]">{tenantName()} / {branchName()}</p>
        </div>
      </aside>

      <main class="pb-24 lg:pb-0 lg:pl-80">
        <header class="sticky top-0 z-20 border-b border-[#d9e4f2] bg-white/90 backdrop-blur-xl">
          <div class="flex min-h-20 flex-col gap-4 px-4 py-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between xl:px-8">
            <div class="min-w-0">
              <div class="flex items-start justify-between gap-3 lg:block">
                <div class="min-w-0">
                  <p class="truncate text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[#1056d9] sm:text-xs">
                    {signedInUser()} / {tenantName()}
                  </p>
                  <h1 class="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{currentSectionLabel()}</h1>
                </div>
                <Badge tone="green">Secure tenant</Badge>
              </div>
              <p class="mt-2 max-w-2xl text-sm leading-6 text-[#52617d] lg:hidden">
                {currentCopy().greeting} for {currentCopy().scope}. Priority work stays first; records move below.
              </p>
            </div>
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                value={query()}
                onInput={(event: TextInputEvent) => setQuery(event.currentTarget.value)}
                placeholder="Search modules, users, posts"
                class="spark-focus spark-input w-full sm:w-80"
              />
              <button
                type="button"
                onClick={async () => {
                  await fetch('/api/auth/logout', {
                    method: 'POST',
                    headers: { 'x-creaspark-csrf': '1' },
                    credentials: 'same-origin'
                  }).catch(() => undefined);
                  window.location.href = '/login';
                }}
                class="spark-focus spark-motion spark-btn-secondary"
              >
                Sign out
              </button>
            </div>
          </div>

          <div class="flex gap-2 overflow-x-auto px-4 pb-4 sm:px-6 lg:hidden">
            <For each={visibleNav()}>
              {(item) => (
                <button
                  type="button"
                  onClick={() => setSection(item.id)}
                  class={`spark-focus shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
                    section() === item.id ? 'border-[#1056d9] bg-[#1056d9] text-white' : 'border-[#d9e4f2] bg-white text-[#52617d]'
                  }`}
                >
                  {item.label}
                </button>
              )}
            </For>
          </div>
        </header>

        <div class="px-4 py-5 sm:px-6 lg:px-8">
          <Show when={loading()}>
            <section class="mb-6 grid gap-4 md:grid-cols-4">
              <For each={[1, 2, 3, 4]}>{() => <div class="spark-shimmer h-32 rounded-[8px] bg-[#dbeafe]" />}</For>
            </section>
          </Show>
          <Show when={systemMessage()}>
            <p class="mb-6 rounded-[8px] border border-[#d9e4f2] bg-white px-4 py-3 text-sm font-semibold text-[#1056d9]">{systemMessage()}</p>
          </Show>
          <Show when={section() === 'dashboard'}>
            <Show
              when={role() === 'Student'}
              fallback={<Dashboard modules={modules()} announcements={announcements()} stats={dashboardStats()} />}
            >
              <StudentDashboard modules={modules()} announcements={announcements()} />
            </Show>
          </Show>
          <Show when={section() === 'school'}>
            <SchoolSetup />
          </Show>
          <Show when={section() === 'announcements'}>
            <Announcements
              role={role()}
              announcements={announcements()}
              title={announcementTitle()}
              body={announcementBody()}
              audience={announcementAudience()}
              onTitle={setAnnouncementTitle}
              onBody={setAnnouncementBody}
              onAudience={setAnnouncementAudience}
              onCreate={addAnnouncement}
            />
          </Show>
          <Show when={section() === 'circulars'}>
            <Circulars role={role()} />
          </Show>
          <Show when={section() === 'modules'}>
            <Modules
              role={role()}
              modules={filteredModules()}
              title={moduleTitle()}
              className={moduleClass()}
              visibility={moduleVisibility()}
              onTitle={setModuleTitle}
              onClass={setModuleClass}
              onVisibility={setModuleVisibility}
              onCreate={addModule}
              editingId={editingModuleId()}
              editingTitle={editingModuleTitle()}
              onStartEdit={startModuleEdit}
              onEditTitle={setEditingModuleTitle}
              onSaveEdit={saveModuleEdit}
            />
          </Show>
          <Show when={section() === 'projects'}>
            <Projects role={role()} />
          </Show>
          <Show when={section() === 'users'}>
            <Users
              users={filteredUsers()}
              name={inviteName()}
              contact={inviteContact()}
              role={inviteRole()}
              onName={setInviteName}
              onContact={setInviteContact}
              onRole={setInviteRole}
              onInvite={addUser}
            />
          </Show>
          <Show when={section() === 'security'}>
            <Security />
          </Show>
          <Show when={section() === 'lms'}>
            <LmsRoadmap />
          </Show>
        </div>

        <nav class="fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 gap-1 rounded-[8px] border border-[#d9e4f2] bg-white/94 p-1 shadow-[0_18px_46px_-32px_rgba(7,24,68,0.72)] backdrop-blur-xl lg:hidden" aria-label="Priority mobile navigation">
          <For each={mobilePrimaryNav()}>
            {(item) => (
              <button
                type="button"
                onClick={() => setSection(item.id)}
                class={`spark-focus min-h-12 rounded-[8px] px-2 py-2 text-center text-[0.68rem] font-bold leading-tight ${
                  section() === item.id ? 'bg-[#1056d9] text-white' : 'text-[#52617d]'
                }`}
              >
                {item.label.replace('Announcements', 'Updates')}
              </button>
            )}
          </For>
        </nav>
      </main>
    </div>
  );
}

function StudentDashboard(props: { modules: ModuleItem[]; announcements: Announcement[] }) {
  return (
    <div class="space-y-6">
      <section class="spark-panel-dark overflow-hidden p-6 sm:p-8">
        <div class="grid gap-8 xl:grid-cols-[1.1fr_0.9fr] xl:items-end">
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#b8eee9]">Student workspace</p>
            <h2 class="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Continue the work from your Creaspark lab.
            </h2>
            <p class="mt-4 max-w-2xl text-sm leading-6 text-[#d7e6ff]">
              Lessons, project feedback, circulars, timetable, and fee signals are collected here without staff-only controls.
            </p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <MiniMetric label="Attendance" value="Present today" />
            <MiniMetric label="Next class" value="AI Lab, 09:00" />
            <MiniMetric label="Open project" value="Smart irrigation sensor" />
            <MiniMetric label="Fee due" value="INR 2,750" />
          </div>
        </div>
      </section>

      <section class="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
        <article class="spark-card rounded-[8px] p-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="text-xl font-semibold tracking-tight">What you can do next</h2>
              <p class="mt-1 text-sm text-[#52617d]">A student-facing action queue for learning, projects, and school notices.</p>
            </div>
            <Badge tone="green">Learner view</Badge>
          </div>
          <div class="mt-6 grid gap-3">
            <For each={studentActions}>
              {([title, body, action]) => (
                <article class="grid gap-4 rounded-[8px] border border-[#d9e4f2] bg-white p-4 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <h3 class="font-semibold text-[#071844]">{title}</h3>
                    <p class="mt-1 text-sm leading-6 text-[#52617d]">{body}</p>
                  </div>
                  <button class="spark-focus spark-motion spark-btn-secondary">{action}</button>
                </article>
              )}
            </For>
          </div>
        </article>

        <article class="spark-card rounded-[8px] p-6">
          <h2 class="text-xl font-semibold tracking-tight">Today's timetable</h2>
          <div class="mt-6 space-y-3">
            <For each={studentPlan}>
              {([time, subject, room]) => (
                <div class="grid grid-cols-[72px_1fr] gap-3 rounded-[8px] border border-[#d9e4f2] bg-[#f3f8ff] p-4">
                  <span class="font-mono text-sm font-semibold text-[#ff8a00]">{time}</span>
                  <div>
                    <p class="font-semibold">{subject}</p>
                    <p class="mt-1 text-sm text-[#52617d]">{room}</p>
                  </div>
                </div>
              )}
            </For>
          </div>
        </article>
      </section>

      <section class="grid gap-6 xl:grid-cols-2">
        <ContentTable title="My modules" rows={props.modules.map((item) => [item.title, item.className, item.status])} />
        <ContentTable title="School notices" rows={props.announcements.map((item) => [item.title, item.audience, item.status, item.date])} />
      </section>
    </div>
  );
}

function Dashboard(props: { modules: ModuleItem[]; announcements: Announcement[]; stats: Array<[string, string, string]> }) {
  return (
    <div class="space-y-5 lg:space-y-6">
      <section class="spark-panel-dark p-5 lg:hidden">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#b8eee9]">Balanced command</p>
            <h2 class="mt-3 text-2xl font-semibold tracking-tight">Today needs four decisions.</h2>
            <p class="mt-3 text-sm leading-6 text-[#d7e6ff]">Circular approval, module review, parent invite, and one security alert are grouped before the record lists.</p>
          </div>
          <Badge tone="orange">4 open</Badge>
        </div>
        <div class="mt-5 grid grid-cols-2 gap-3">
          <MiniMetric label="Next action" value="AI policy" />
          <MiniMetric label="Risk" value="Access alert" />
        </div>
      </section>

      <section class="grid gap-3 sm:grid-cols-2 lg:hidden">
        <article class="spark-card rounded-[8px] p-4">
          <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#1056d9]">Today focus</p>
          <p class="mt-2 text-sm font-semibold text-[#071844]">4 decisions waiting</p>
          <p class="mt-1 text-sm leading-6 text-[#52617d]">Approve, review, reply, and resolve.</p>
        </article>
        <article class="spark-card rounded-[8px] p-4">
          <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#1056d9]">Next class</p>
          <p class="mt-2 text-sm font-semibold text-[#071844]">AI Lab at 09:00</p>
          <p class="mt-1 text-sm leading-6 text-[#52617d]">The next lesson and room are visible at a glance.</p>
        </article>
        <article class="spark-card rounded-[8px] p-4 sm:col-span-2">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#1056d9]">Quick handoff</p>
              <p class="mt-2 text-sm font-semibold text-[#071844]">Shortcuts for the active role</p>
            </div>
            <Badge tone="sand">Fast lane</Badge>
          </div>
          <div class="mt-4 flex flex-wrap gap-2">
            <button class="spark-focus spark-motion spark-btn-secondary">Send update</button>
            <button class="spark-focus spark-motion spark-btn-secondary">Publish circular</button>
          </div>
        </article>
      </section>

      <section class="grid gap-6 xl:grid-cols-[1.24fr_0.76fr]">
        <article class="spark-card rounded-[8px] p-5 sm:p-6">
          <div class="flex flex-col gap-4 border-b border-[#d9e4f2] pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-semibold uppercase tracking-[0.16em] text-[#1056d9]">Priority queue</p>
              <h2 class="mt-3 text-2xl font-semibold tracking-tight text-[#071844] text-wrap-balance">Work that needs attention now.</h2>
            </div>
            <Badge tone="orange">4 open</Badge>
          </div>
          <div class="mt-5 space-y-3">
            <For each={['Approve AI policy circular', 'Review Robotics Lab Sprint module', 'Reply to parent communication', 'Resolve cross-school access alert']}>
              {(item, index) => (
                <div class="grid gap-3 rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-3 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:p-4">
                  <span class="grid size-9 place-items-center rounded-[8px] bg-[#eaf4ff] text-sm font-semibold">{index() + 1}</span>
                  <p class="font-semibold text-[#071844]">{item}</p>
                  <Badge tone={index() === 3 ? 'red' : index() === 0 ? 'sand' : 'zinc'}>{index() === 3 ? 'High' : 'Open'}</Badge>
                </div>
              )}
            </For>
          </div>
        </article>

        <div class="grid gap-6">
          <article class="spark-card rounded-[8px] p-5 sm:p-6">
            <div class="flex items-center justify-between gap-4">
              <div>
                <p class="text-sm font-semibold uppercase tracking-[0.16em] text-[#1056d9]">Today schedule</p>
                <h2 class="mt-3 text-xl font-semibold tracking-tight text-[#071844]">School timing at a glance</h2>
              </div>
              <Badge tone="green">On track</Badge>
            </div>
            <div class="mt-5 space-y-3">
              <For each={studentPlan}>
                {([time, subject, room]) => (
                  <div class="grid grid-cols-[72px_1fr] gap-3 rounded-[8px] border border-[#d9e4f2] bg-[#f3f8ff] p-4">
                    <span class="font-mono text-sm font-semibold text-[#ff8a00]">{time}</span>
                    <div>
                      <p class="font-semibold">{subject}</p>
                      <p class="mt-1 text-sm text-[#52617d]">{room}</p>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </article>

          <article class="spark-card rounded-[8px] p-5 sm:p-6 lg:hidden">
            <div class="flex items-center justify-between gap-4">
              <div>
                <p class="text-sm font-semibold uppercase tracking-[0.16em] text-[#1056d9]">Learning pulse</p>
                <h2 class="mt-3 text-xl font-semibold tracking-tight text-[#071844]">Progress and replies in one glance</h2>
              </div>
              <Badge tone="sand">3 tracked</Badge>
            </div>
            <div class="mt-5 space-y-4">
              <For each={studentProgress.slice(0, 2)}>
                {([title, progress, note]) => (
                  <div>
                    <div class="flex items-center justify-between text-sm">
                      <span class="font-semibold text-[#071844]">{title}</span>
                      <span class="font-mono text-[#1056d9]">{progress}</span>
                    </div>
                    <div class="mt-2 h-2 rounded-full bg-[#eaf4ff]">
                      <div class="h-2 rounded-full bg-[#09b8b0]" style={{ width: progress }} />
                    </div>
                    <p class="mt-2 text-xs text-[#52617d]">{note}</p>
                  </div>
                )}
              </For>
              <div class="rounded-[8px] border border-[#d9e4f2] bg-[#fff8ef] p-4">
                <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#a85300]">Replies</p>
                <p class="mt-2 text-sm font-semibold text-[#071844]">3 school messages still need action.</p>
                <div class="mt-4 flex flex-wrap gap-2">
                  <button class="spark-focus spark-motion spark-btn-secondary">Reply now</button>
                  <button class="spark-focus spark-motion spark-btn-secondary">Open thread</button>
                </div>
              </div>
            </div>
          </article>

          <article class="spark-card hidden rounded-[8px] p-5 sm:p-6 lg:block">
            <div class="flex items-center justify-between gap-4">
              <div>
                <p class="text-sm font-semibold uppercase tracking-[0.16em] text-[#1056d9]">Quick actions</p>
                <h2 class="mt-3 text-xl font-semibold tracking-tight text-[#071844]">Shortcuts for the active role</h2>
              </div>
              <Badge tone="sand">Fast lane</Badge>
            </div>
            <div class="mt-5 flex flex-wrap gap-2">
              <button class="spark-focus spark-motion spark-btn-secondary">Send update</button>
              <button class="spark-focus spark-motion spark-btn-secondary">Publish circular</button>
              <button class="spark-focus spark-motion spark-btn-secondary">Review submissions</button>
              <button class="spark-focus spark-motion spark-btn-secondary">Open security log</button>
            </div>
          </article>
        </div>
      </section>

      <section class="grid grid-cols-2 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <For each={props.stats}>
          {([label, value, note]) => (
            <article class="spark-card rounded-[8px] p-4 sm:p-6">
              <p class="text-xs font-semibold text-[#52617d] sm:text-sm">{label}</p>
              <strong class="mt-3 block text-2xl font-semibold tracking-tight sm:mt-4 sm:text-4xl">{value}</strong>
              <p class="mt-2 text-xs font-semibold text-[#1056d9] sm:mt-3 sm:text-sm">{note}</p>
            </article>
          )}
        </For>
      </section>

      <section class="hidden gap-6 lg:grid xl:grid-cols-[1.2fr_0.8fr]">
        <article class="spark-card rounded-[8px] p-5 sm:p-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="text-xl font-semibold tracking-tight">Learning progress</h2>
              <p class="mt-1 text-sm text-[#52617d]">Student movement, lesson completion, and project pace across the active tenant.</p>
            </div>
            <Badge tone="sand">3 tracked strands</Badge>
          </div>
          <div class="mt-6 space-y-4">
            <For each={studentProgress}>
              {([title, progress, note]) => (
                <div>
                  <div class="flex items-center justify-between text-sm">
                    <span class="font-semibold text-[#071844]">{title}</span>
                    <span class="font-mono text-[#1056d9]">{progress}</span>
                  </div>
                  <div class="mt-2 h-2 rounded-full bg-[#eaf4ff]">
                    <div class="h-2 rounded-full bg-[#09b8b0]" style={{ width: progress }} />
                  </div>
                  <p class="mt-2 text-xs text-[#52617d]">{note}</p>
                </div>
              )}
            </For>
          </div>
        </article>

        <article class="spark-card rounded-[8px] p-5 sm:p-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="text-xl font-semibold tracking-tight">Communication requiring action</h2>
              <p class="mt-1 text-sm text-[#52617d]">Replies, acknowledgements, and follow-ups that should not wait.</p>
            </div>
            <Badge tone="orange">Needs response</Badge>
          </div>
          <div class="mt-6 space-y-3">
            <For
              each={[
                ['Parent reply pending', 'Grade 7 parents', 'Reply now'],
                ['Teacher acknowledgement', 'AI policy circular', 'Remind'],
                ['Showcase follow-up', 'Robotics lab event', 'Open thread']
              ]}
            >
              {([title, audience, action]) => (
                <div class="grid gap-3 rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-3 sm:grid-cols-[1fr_auto] sm:items-center sm:p-4">
                  <div>
                    <p class="font-semibold text-[#071844]">{title}</p>
                    <p class="mt-1 text-sm text-[#52617d]">{audience}</p>
                  </div>
                  <button class="spark-focus spark-motion spark-btn-secondary w-full sm:w-auto">{action}</button>
                </div>
              )}
            </For>
          </div>
        </article>
      </section>

      <section class="hidden gap-6 xl:grid xl:grid-cols-2">
        <ContentTable title="Recent modules" rows={props.modules.map((item) => [item.title, item.className, item.status])} />
        <ContentTable title="Recent announcements" rows={props.announcements.map((item) => [item.title, item.audience, item.status])} />
      </section>
    </div>
  );
}

function SchoolSetup() {
  return (
    <div class="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <section class="spark-card rounded-[8px] p-6">
        <h2 class="text-xl font-semibold tracking-tight">Tenant hierarchy</h2>
        <p class="mt-2 text-sm leading-6 text-[#52617d]">Platform to school to branch to class and section. These boundaries drive permissions and visibility.</p>
        <div class="mt-6 space-y-3">
          <For each={schoolTree}>
            {([type, name, meta]) => (
              <article class="rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-4">
                <p class="text-xs font-semibold uppercase tracking-[0.16em] text-[#1056d9]">{type}</p>
                <h3 class="mt-2 font-semibold">{name}</h3>
                <p class="mt-1 text-sm text-[#52617d]">{meta}</p>
              </article>
            )}
          </For>
        </div>
      </section>

      <section class="spark-card rounded-[8px] p-6">
        <h2 class="text-xl font-semibold tracking-tight">School setup forms</h2>
        <div class="mt-6 grid gap-4 md:grid-cols-2">
          <Field label="School name" value="Orchid Valley STEM School" onInput={() => undefined} />
          <Field label="School slug" value="orchid-valley-stem" onInput={() => undefined} />
          <Field label="Branch name" value="Main Campus" onInput={() => undefined} />
          <Field label="Academic year" value="2026-2027" onInput={() => undefined} />
          <SelectField label="Default login method" value="Mobile OTP" options={['Mobile OTP', 'Email OTP', 'Email and password']} onChange={() => undefined} />
          <SelectField label="Portal language" value="English" options={['English', 'Hindi', 'English + local language later']} onChange={() => undefined} />
        </div>
        <button class="spark-focus spark-motion spark-btn-primary mt-6">Save school setup</button>
      </section>
    </div>
  );
}

function Announcements(props: {
  role: Role;
  announcements: Announcement[];
  title: string;
  body: string;
  audience: string;
  onTitle: (value: string) => void;
  onBody: (value: string) => void;
  onAudience: (value: string) => void;
  onCreate: () => void;
}) {
  if (props.role === 'Student' || props.role === 'Parent') {
    return (
      <div class="space-y-6">
        <ContentTable title={props.role === 'Student' ? 'Announcements for my class' : 'Family announcements'} rows={props.announcements.map((item) => [item.title, item.audience, item.status, item.date])} />
        <EmptyState
          title="No action required right now"
          body="School and class announcements appear here for reading. Publishing stays with teachers and school administrators."
          action="Refresh feed"
        />
      </div>
    );
  }

  return (
    <div class="grid gap-6 xl:grid-cols-[0.75fr_1.25fr]">
      <section class="spark-card rounded-[8px] p-6">
        <h2 class="text-xl font-semibold tracking-tight">Create announcement</h2>
        <div class="mt-6 space-y-4">
          <Field label="Title" value={props.title} placeholder="Grade 8 AI lab timing updated" onInput={props.onTitle} />
          <SelectField label="Audience" value={props.audience} options={['Whole school', 'Teachers only', 'Grade 8 - Section B', 'Parents only']} onChange={props.onAudience} />
          <label class="block">
            <span class="text-sm font-semibold text-[#071844]">Message</span>
            <textarea
              value={props.body}
              onInput={(event: TextAreaInputEvent) => props.onBody(event.currentTarget.value)}
              class="spark-focus spark-input mt-2 min-h-36"
              placeholder="Write a school-scoped update."
            />
          </label>
          <button onClick={props.onCreate} class="spark-focus spark-motion spark-btn-primary w-full">
            Save draft announcement
          </button>
        </div>
      </section>
      <ContentTable title="Announcement feed" rows={props.announcements.map((item) => [item.title, item.audience, item.status, item.date])} />
    </div>
  );
}

function Circulars(props: { role: Role }) {
  if (props.role === 'Student' || props.role === 'Parent') {
    return (
      <div class="space-y-6">
        <ContentTable title={props.role === 'Student' ? 'Circulars for me' : 'Circulars for family review'} rows={circulars.map((item) => [item.title, item.audience, item.acknowledgements, item.status])} />
        <EmptyState
          title="No unread circular selected"
          body="Students and families can read circulars, check acknowledgement status, and keep lab policies close without seeing publishing tools."
          action="View latest circular"
        />
      </div>
    );
  }

  return (
    <div class="space-y-6">
      <section class="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
        <ContentTable title="Circular library" rows={circulars.map((item) => [item.title, item.audience, item.acknowledgements, item.status])} />
        <article class="spark-card rounded-[8px] p-6">
          <h2 class="text-xl font-semibold tracking-tight">Publish circular</h2>
          <div class="mt-6 space-y-4">
            <Field label="Circular title" value="" placeholder="AI tools responsible use policy" onInput={() => undefined} />
            <SelectField label="Acknowledgement required" value="Yes" options={['Yes', 'No']} onChange={() => undefined} />
            <div class="rounded-[8px] border border-dashed border-[#c8ddfa] bg-[#ffffff] p-6 text-center">
              <p class="font-semibold">Attach PDF or image</p>
              <p class="mt-2 text-sm text-[#52617d]">Files will be stored privately in R2 and served by signed URLs.</p>
            </div>
            <button class="spark-focus spark-motion spark-btn-primary w-full">Queue circular for review</button>
          </div>
        </article>
      </section>
      <EmptyState title="No unread parent responses selected" body="Select a circular to inspect parent acknowledgements, reminders, and delivery errors." action="View acknowledgements" />
    </div>
  );
}

function Modules(props: {
  role: Role;
  modules: ModuleItem[];
  title: string;
  className: string;
  visibility: string;
  onTitle: (value: string) => void;
  onClass: (value: string) => void;
  onVisibility: (value: string) => void;
  onCreate: () => void;
  editingId: string;
  editingTitle: string;
  onStartEdit: (item: ModuleItem) => void;
  onEditTitle: (value: string) => void;
  onSaveEdit: () => void;
}) {
  if (props.role === 'Student' || props.role === 'Parent') {
    return <LearnerModules modules={props.modules} role={props.role} />;
  }

  return (
    <div class="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
      <section class="spark-card rounded-[8px] p-6">
        <h2 class="text-xl font-semibold tracking-tight">Module builder</h2>
        <p class="mt-2 text-sm leading-6 text-[#52617d]">Create lessons now. Assignments, quizzes, SCORM, and xAPI can attach to this structure later.</p>
        <div class="mt-6 space-y-4">
          <Field label="Module title" value={props.title} placeholder="STEM challenge: sensor mapping" onInput={props.onTitle} />
          <SelectField label="Class and section" value={props.className} options={['Grade 8 - Section B', 'Grade 7 - Section A', 'Grade 6 - Section C']} onChange={props.onClass} />
          <SelectField label="Visibility" value={props.visibility} options={['Students and parents', 'Students only', 'Teachers only', 'Class sections']} onChange={props.onVisibility} />
          <button onClick={props.onCreate} class="spark-focus spark-motion spark-btn-primary w-full">
            Create module
          </button>
        </div>
      </section>

      <section class="spark-card rounded-[8px] p-6">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="text-xl font-semibold tracking-tight">Module workspace</h2>
            <p class="mt-1 text-sm text-[#52617d]">Lesson count, attachments, review status, and target audience.</p>
          </div>
          <Badge tone="sand">{`${props.modules.length} modules`}</Badge>
        </div>
        <div class="mt-6 space-y-3">
          <For each={props.modules}>
            {(item) => (
              <article class="rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-5">
                <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div class="min-w-0 flex-1">
                    <Show
                      when={props.editingId === item.id}
                      fallback={<h3 class="text-lg font-semibold tracking-tight">{item.title}</h3>}
                    >
                      <label class="block">
                        <span class="text-sm font-semibold text-[#071844]">Edit module title</span>
                        <input
                          value={props.editingTitle}
                          onInput={(event: TextInputEvent) => props.onEditTitle(event.currentTarget.value)}
                          class="spark-focus spark-input mt-2"
                        />
                      </label>
                    </Show>
                    <p class="mt-1 text-sm text-[#52617d]">{item.subject} - {item.className} - {item.owner}</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <Badge tone={item.status === 'Published' ? 'green' : item.status === 'Review' ? 'sand' : 'zinc'}>{item.status}</Badge>
                    <Show
                      when={props.editingId === item.id}
                      fallback={
                        <button type="button" onClick={() => props.onStartEdit(item)} class="spark-focus text-sm font-semibold text-[#1056d9]">
                          Edit module
                        </button>
                      }
                    >
                      <button type="button" onClick={props.onSaveEdit} class="spark-focus text-sm font-semibold text-[#07856f]">
                        Save module changes
                      </button>
                    </Show>
                  </div>
                </div>
                <div class="mt-5 grid gap-3 sm:grid-cols-3">
                  <MiniMetric label="Lessons" value={String(item.lessons)} />
                  <MiniMetric label="Attachments" value={String(item.attachments)} />
                  <MiniMetric label="Visibility" value={item.visibility} />
                </div>
              </article>
            )}
          </For>
        </div>
      </section>
    </div>
  );
}

function LearnerModules(props: { modules: ModuleItem[]; role: Role }) {
  return (
    <div class="space-y-6">
      <section class="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <article class="spark-card rounded-[8px] p-6">
          <p class="spark-kicker">{props.role === 'Student' ? 'My learning' : 'Learner progress'}</p>
          <h2 class="mt-5 text-3xl font-semibold tracking-tight text-[#071844]">
            {props.role === 'Student' ? 'Modules assigned to your class.' : 'Modules visible for Aarav.'}
          </h2>
          <p class="mt-3 text-sm leading-6 text-[#52617d]">
            View published lessons, continue lab work, check resources, and track project-linked progress.
          </p>
          <div class="mt-6 grid gap-3">
            <For each={studentProgress}>
              {([title, progress, note]) => (
                <div>
                  <div class="flex items-center justify-between text-sm">
                    <span class="font-semibold text-[#071844]">{title}</span>
                    <span class="font-mono text-[#1056d9]">{progress}</span>
                  </div>
                  <div class="mt-2 h-2 rounded-full bg-[#eaf4ff]">
                    <div class="h-2 rounded-full bg-[#09b8b0]" style={{ width: progress }} />
                  </div>
                  <p class="mt-2 text-xs text-[#52617d]">{note}</p>
                </div>
              )}
            </For>
          </div>
        </article>

        <section class="spark-card rounded-[8px] p-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 class="text-xl font-semibold tracking-tight">Module library</h2>
              <p class="mt-1 text-sm text-[#52617d]">Student-safe cards for lessons, attachments, and visibility.</p>
            </div>
            <Badge tone="sand">{`${props.modules.length} available`}</Badge>
          </div>
          <div class="mt-6 space-y-3">
            <For each={props.modules}>
              {(item) => (
                <article class="rounded-[8px] border border-[#d9e4f2] bg-white p-5">
                  <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <h3 class="text-lg font-semibold tracking-tight text-[#071844]">{item.title}</h3>
                      <p class="mt-1 text-sm text-[#52617d]">{item.subject} - {item.className}</p>
                    </div>
                    <Badge tone={item.status === 'Published' ? 'green' : item.status === 'Review' ? 'sand' : 'zinc'}>{item.status}</Badge>
                  </div>
                  <div class="mt-5 grid gap-3 sm:grid-cols-3">
                    <MiniMetric label="Lessons" value={item.lessons ? String(item.lessons) : '5'} />
                    <MiniMetric label="Resources" value={item.attachments ? String(item.attachments) : '7'} />
                    <MiniMetric label="Next step" value={props.role === 'Student' ? 'Continue lesson' : 'Check progress'} />
                  </div>
                  <button class="spark-focus spark-motion spark-btn-primary mt-5 w-full sm:w-auto">
                    {props.role === 'Student' ? 'Open module' : 'View learner activity'}
                  </button>
                </article>
              )}
            </For>
          </div>
        </section>
      </section>
    </div>
  );
}

function Projects(props: { role: Role }) {
  if (props.role === 'Student') {
    return (
      <div class="space-y-6">
        <section class="spark-card rounded-[8px] p-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="spark-kicker">My project</p>
              <h2 class="mt-5 text-3xl font-semibold tracking-tight text-[#071844]">Smart irrigation sensor</h2>
              <p class="mt-3 max-w-2xl text-sm leading-6 text-[#52617d]">
                Prototype using soil moisture sensing and a small pump relay. Teacher feedback is visible here as it moves through review.
              </p>
            </div>
            <Badge tone="sand">Under review</Badge>
          </div>
          <div class="mt-6 grid gap-4 md:grid-cols-4">
            <MiniMetric label="Creativity" value="21 / 25" />
            <MiniMetric label="Build quality" value="18 / 25" />
            <MiniMetric label="Documentation" value="20 / 25" />
            <MiniMetric label="Reflection" value="23 / 25" />
          </div>
        </section>
        <section class="grid gap-6 xl:grid-cols-3">
          <article class="spark-card rounded-[8px] p-5">
            <h3 class="text-lg font-semibold tracking-tight">Teacher notes</h3>
            <p class="mt-3 text-sm leading-6 text-[#52617d]">Add one more moisture reading and label the relay wiring before final submission.</p>
          </article>
          <article class="spark-card rounded-[8px] p-5">
            <h3 class="text-lg font-semibold tracking-tight">Next upload</h3>
            <p class="mt-3 text-sm leading-6 text-[#52617d]">Project log, build photo, and reflection paragraph.</p>
          </article>
          <article class="spark-card rounded-[8px] p-5">
            <h3 class="text-lg font-semibold tracking-tight">Showcase status</h3>
            <p class="mt-3 text-sm leading-6 text-[#52617d]">Eligible after feedback is addressed and the lab safety circular is acknowledged.</p>
          </article>
        </section>
      </div>
    );
  }

  return (
    <div class="space-y-6">
      <section class="grid gap-6 xl:grid-cols-3">
        {(['Submitted', 'Under review', 'Feedback sent'] as Project['stage'][]).map((stage) => (
          <article class="spark-card rounded-[8px] p-5">
            <h2 class="text-lg font-semibold tracking-tight">{stage}</h2>
            <div class="mt-5 space-y-3">
              <For each={projects.filter((item) => item.stage === stage)}>
                {(item) => (
                  <div class="rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-4">
                    <h3 class="font-semibold">{item.title}</h3>
                    <p class="mt-1 text-sm text-[#52617d]">{item.student} - {item.className}</p>
                    <div class="mt-4 flex items-center justify-between">
                      <Badge tone={item.score === 'Pending' ? 'zinc' : 'green'}>{item.score}</Badge>
                      <button class="spark-focus text-sm font-semibold text-[#1056d9]">{props.role === 'Student' ? 'Open' : 'Review'}</button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </article>
        ))}
      </section>
      <section class="spark-card rounded-[8px] p-6">
        <h2 class="text-xl font-semibold tracking-tight">Rubric and feedback panel</h2>
        <div class="mt-6 grid gap-4 md:grid-cols-4">
          <MiniMetric label="Creativity" value="21 / 25" />
          <MiniMetric label="Build quality" value="18 / 25" />
          <MiniMetric label="Documentation" value="20 / 25" />
          <MiniMetric label="Reflection" value="23 / 25" />
        </div>
      </section>
    </div>
  );
}

function Users(props: {
  users: UserRecord[];
  name: string;
  contact: string;
  role: Role;
  onName: (value: string) => void;
  onContact: (value: string) => void;
  onRole: (value: Role) => void;
  onInvite: () => void;
}) {
  return (
    <div class="grid gap-6 xl:grid-cols-[0.72fr_1.28fr]">
      <section class="spark-card rounded-[8px] p-6">
        <h2 class="text-xl font-semibold tracking-tight">Invite user</h2>
        <div class="mt-6 space-y-4">
          <Field label="Full name" value={props.name} placeholder="Kavya Raman" onInput={props.onName} />
          <Field label="Email or mobile" value={props.contact} placeholder="kavya@school.edu or +91..." onInput={props.onContact} />
          <SelectField label="Role" value={props.role} options={roles} onChange={(value) => props.onRole(value as Role)} />
          <button onClick={props.onInvite} class="spark-focus spark-motion spark-btn-primary w-full">Send invite</button>
        </div>
      </section>
      <ContentTable title="User directory" rows={props.users.map((item) => [item.name, item.role, item.contact, item.state])} />
    </div>
  );
}

function Security() {
  return (
    <div class="space-y-6">
      <section class="grid gap-6 xl:grid-cols-3">
        <article class="spark-card rounded-[8px] p-6">
          <h2 class="text-xl font-semibold tracking-tight">Authentication methods</h2>
          <div class="mt-5 space-y-3">
            <For each={['Email + password', 'Mobile OTP', 'Email OTP', 'MFA for admins and teachers']}>
              {(item) => (
                <div class="flex items-center justify-between rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-4">
                  <span class="text-sm font-semibold">{item}</span>
                  <Badge tone="green">Enabled</Badge>
                </div>
              )}
            </For>
          </div>
        </article>
        <article class="spark-card rounded-[8px] p-6">
          <h2 class="text-xl font-semibold tracking-tight">Rate limits</h2>
          <div class="mt-5 space-y-4">
            <MiniMetric label="OTP requests" value="5 / 15 min" />
            <MiniMetric label="Login attempts" value="8 / hour" />
            <MiniMetric label="Upload signing" value="60 / hour" />
          </div>
        </article>
        <article class="spark-card rounded-[8px] p-6">
          <h2 class="text-xl font-semibold tracking-tight">Provider adapters</h2>
          <p class="mt-3 text-sm leading-6 text-[#52617d]">SMS and email are isolated behind notification adapters. Current local mode uses a mock provider.</p>
          <div class="mt-5 grid gap-3">
            <Badge tone="orange">Twilio ready</Badge>
            <Badge tone="sand">MSG91 ready</Badge>
            <Badge tone="zinc">Email provider ready</Badge>
          </div>
        </article>
      </section>
      <ContentTable title="Audit log" rows={auditLogs} />
    </div>
  );
}

function LmsRoadmap() {
  const roadmap = [
    ['Assignments', 'Submission workflow, due dates, rubric feedback', 'Model-ready'],
    ['Quiz engine', 'MCQ, subjective, file upload, practical questions', 'Planned'],
    ['Progress tracking', 'Lesson completion, parent reports, risk indicators', 'Model-ready'],
    ['SPARK AI', 'Teacher content generation and learner support controls', 'Future hook']
  ];

  return (
    <div class="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <ContentTable title="LMS expansion map" rows={roadmap} />
      <section class="spark-card rounded-[8px] p-6">
        <h2 class="text-xl font-semibold tracking-tight">Why this is not bolted on later</h2>
        <p class="mt-3 text-sm leading-6 text-[#52617d]">
          Modules, projects, attachments, users, classes, sections, and audit logs already use LMS-compatible boundaries.
          New LMS features can attach without changing tenant isolation.
        </p>
        <div class="mt-6 space-y-3">
          <MiniMetric label="SCORM/xAPI" value="Adapter layer planned" />
          <MiniMetric label="AI audit" value="Prompt and output logging planned" />
          <MiniMetric label="Certificates" value="QR verification ready" />
        </div>
      </section>
    </div>
  );
}

function ContentTable(props: { title: string; rows: string[][] }) {
  const [showAllMobile, setShowAllMobile] = createSignal(false);
  const hiddenMobileCount = () => Math.max(props.rows.length - 5, 0);

  return (
    <section class="spark-card rounded-[8px] p-5 sm:p-6">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-xl font-semibold tracking-tight">{props.title}</h2>
        <Show when={hiddenMobileCount() > 0}>
          <span class="rounded-full border border-[#d9e4f2] bg-[#f3f8ff] px-3 py-1 text-xs font-bold text-[#52617d] md:hidden">
            {hiddenMobileCount()} more
          </span>
        </Show>
      </div>
      <div class="spark-table mt-5">
        <For each={props.rows}>
          {(row, rowIndex) => (
            <div class={`${rowIndex() > 4 && !showAllMobile() ? 'hidden md:grid' : 'grid'} gap-2 border-b border-[#d9e4f2] p-3 last:border-b-0 md:grid-cols-4 md:items-center md:gap-3 md:p-4`}>
              <For each={row}>
                {(cell, index) => (
                  <p class={`${index() === 0 ? 'font-semibold text-[#071844]' : 'text-sm text-[#52617d]'} min-w-0 truncate`}>{cell}</p>
                )}
              </For>
            </div>
          )}
        </For>
      </div>
      <Show when={hiddenMobileCount() > 0}>
        <div class="md:hidden">
          <button type="button" onClick={() => setShowAllMobile(!showAllMobile())} class="spark-focus spark-motion spark-btn-secondary mt-4 w-full">
            {showAllMobile() ? 'Collapse list' : `Show ${hiddenMobileCount()} more`}
          </button>
        </div>
      </Show>
    </section>
  );
}

function MiniMetric(props: { label: string; value: string }) {
  return (
    <div class="rounded-[8px] border border-[#d9e4f2] bg-[#ffffff] p-4">
      <p class="text-xs font-semibold uppercase tracking-[0.16em] text-[#52617d]">{props.label}</p>
      <p class="mt-2 text-sm font-semibold text-[#071844]">{props.value}</p>
    </div>
  );
}
