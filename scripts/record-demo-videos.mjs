import { chromium } from '@playwright/test';
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseURL = process.env.CREASPARK_DEMO_URL ?? 'http://localhost:4321';
const videoDir = resolve(root, 'docs', 'videos');
const tempDir = resolve(root, 'test-results', 'demo-video-temp');
const viewport = { width: 1440, height: 960 };
const runStamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
const demoModuleTitle = `Demo Robotics Circuit ${runStamp}`;
const demoAnnouncementTitle = `Demo Robotics lab teams ${runStamp}`;

let serverProcess;

async function sleep(ms) {
  await new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function isServerReady() {
  try {
    const response = await fetch(baseURL);
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await isServerReady()) return;

  serverProcess = spawn('cmd.exe', ['/c', 'npm', 'run', 'dev', '--', '--port', '4321'], {
    cwd: root,
    stdio: 'pipe',
    windowsHide: true
  });

  let lastOutput = '';
  serverProcess.stdout.on('data', (chunk) => {
    lastOutput += chunk.toString();
  });
  serverProcess.stderr.on('data', (chunk) => {
    lastOutput += chunk.toString();
  });

  for (let attempt = 0; attempt < 45; attempt += 1) {
    if (await isServerReady()) return;
    await sleep(1000);
  }

  throw new Error(`Timed out waiting for ${baseURL}\n${lastOutput}`);
}

function stopServer() {
  if (!serverProcess?.pid) return;

  try {
    execFileSync('taskkill', ['/pid', String(serverProcess.pid), '/t', '/f'], { stdio: 'ignore' });
  } catch {
    serverProcess.kill('SIGTERM');
  }
}

async function addCaption(page, title, body) {
  await page.evaluate(
    ({ captionTitle, captionBody }) => {
      let caption = document.querySelector('#creaspark-demo-caption');
      if (!caption) {
        caption = document.createElement('aside');
        caption.id = 'creaspark-demo-caption';
        caption.setAttribute('aria-live', 'polite');
        caption.style.position = 'fixed';
        caption.style.left = '24px';
        caption.style.bottom = '24px';
        caption.style.zIndex = '2147483647';
        caption.style.maxWidth = '560px';
        caption.style.border = '1px solid rgba(255,255,255,0.22)';
        caption.style.borderRadius = '12px';
        caption.style.background = 'linear-gradient(135deg, rgba(6,21,61,0.94), rgba(11,45,115,0.92))';
        caption.style.color = '#ffffff';
        caption.style.boxShadow = '0 24px 80px -42px rgba(7,24,68,0.9)';
        caption.style.padding = '18px 20px';
        caption.style.fontFamily = 'ui-sans-serif, system-ui, sans-serif';
        caption.style.pointerEvents = 'none';
        document.body.append(caption);
      }

      caption.replaceChildren();
      const label = document.createElement('p');
      label.textContent = captionTitle;
      label.style.margin = '0 0 8px';
      label.style.fontSize = '12px';
      label.style.fontWeight = '800';
      label.style.letterSpacing = '0.14em';
      label.style.textTransform = 'uppercase';
      label.style.color = '#b8eee9';

      const text = document.createElement('p');
      text.textContent = captionBody;
      text.style.margin = '0';
      text.style.fontSize = '18px';
      text.style.lineHeight = '1.45';
      text.style.fontWeight = '650';

      caption.append(label, text);
    },
    { captionTitle: title, captionBody: body }
  );
  await sleep(1500);
}

async function removeCaption(page) {
  await page.evaluate(() => document.querySelector('#creaspark-demo-caption')?.remove());
}

async function login(page, identifier) {
  await page.goto(`${baseURL}/login`);
  await page.getByLabel('Email address').fill(identifier);
  await page.getByLabel('Password').fill('school123');
  await page.getByRole('button', { name: /Continue securely|Checking account/ }).click();
  await page.waitForURL(/\/portal/);
  await page.getByRole('button', { name: 'Dashboard' }).waitFor();
  await sleep(900);
}

async function recordVideo(fileName, flow) {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    baseURL,
    viewport,
    recordVideo: {
      dir: tempDir,
      size: viewport
    }
  });
  const page = await context.newPage();

  try {
    await flow(page);
    await removeCaption(page).catch(() => undefined);
    await sleep(600);
  } finally {
    const video = page.video();
    await context.close();
    await browser.close();

    if (!video) throw new Error(`No video was recorded for ${fileName}`);
    const source = await video.path();
    const destination = resolve(videoDir, fileName);
    await copyFile(source, destination);
  }
}

async function recordTeacherDemo(page) {
  await login(page, 'mira@orchidstem.local');
  await addCaption(page, 'Teacher demo', 'Mira starts in the teacher workspace, where modules, announcements, and project reviews are grouped by school tenant.');

  await page.getByRole('button', { name: 'Modules' }).click();
  await addCaption(page, 'Create class content', 'The teacher creates a new Grade 8 module that students will see later in their learner library.');
  await page.getByLabel('Module title').fill(demoModuleTitle);
  await page.getByRole('button', { name: 'Create module' }).click();
  await page.getByText('Module saved to local tenant data.').waitFor();
  await page.getByText(demoModuleTitle).first().waitFor();
  await sleep(1200);

  await page.getByRole('button', { name: 'Announcements' }).click();
  await addCaption(page, 'Publish communication', 'The teacher prepares a class announcement so learners get the next lab instruction in the same portal.');
  await page.getByLabel('Title').fill(demoAnnouncementTitle);
  await page.getByLabel('Audience').selectOption({ label: 'Grade 8 - Section B' });
  await page.getByLabel('Message').fill('Bring the sensor kit, sketch the circuit, and update the project log before the next lab.');
  await page.getByRole('button', { name: 'Save draft announcement' }).click();
  await page.getByText('Announcement saved as a local draft.').waitFor();
  await sleep(1200);

  await page.getByRole('button', { name: 'Projects' }).click();
  await addCaption(page, 'Review project work', 'Projects are grouped by review stage, with rubric scores ready for feedback and portfolio tracking.');
  await page.getByText('Rubric and feedback panel').waitFor();
  await sleep(1800);
}

async function recordStudentDemo(page) {
  await login(page, 'aarav@orchidstem.local');
  await addCaption(page, 'Student demo', 'Aarav lands on a learner-only dashboard with timetable, next actions, project status, and fee signals.');

  await page.getByRole('button', { name: 'Modules' }).click();
  await addCaption(page, 'Learner module library', 'The teacher-created module is visible here, but the staff module builder is not exposed to the student.');
  await page.getByRole('heading', { name: 'Module library' }).waitFor();
  await page.getByText(demoModuleTitle).first().waitFor({ timeout: 8000 }).catch(() => undefined);
  await sleep(1600);

  await page.getByRole('button', { name: 'Announcements' }).click();
  await addCaption(page, 'Read-only communication', 'Students read class updates from teachers and admins. Publishing controls stay hidden.');
  await page.getByText('Announcements for my class').waitFor();
  await page.getByText(demoAnnouncementTitle).first().waitFor({ timeout: 8000 }).catch(() => undefined);
  await sleep(1600);

  await page.getByRole('button', { name: 'Projects' }).click();
  await addCaption(page, 'Project feedback', 'The student sees rubric scores, teacher notes, next upload guidance, and showcase readiness in one place.');
  await page.getByRole('heading', { name: 'Teacher notes' }).waitFor();
  await sleep(1800);
}

async function recordStaffDemo(page) {
  await login(page, 'priya@orchidstem.local');
  await addCaption(page, 'Creaspark staff/admin demo', 'Priya reviews the school tenant workspace that supports Creaspark programs inside the school.');

  await page.getByRole('button', { name: 'School setup' }).click();
  await addCaption(page, 'Tenant hierarchy', 'Institution, branch, program, class, and section boundaries drive what each role can see and manage.');
  await page.getByRole('heading', { name: 'Tenant hierarchy' }).waitFor();
  await sleep(1400);

  await page.getByRole('button', { name: 'Users' }).click();
  await addCaption(page, 'Invite users', 'Staff can add teachers, students, and families with role-aware access and MFA expectations.');
  const inviteEmail = `demo.teacher.${runStamp}@orchidstem.local`;
  await page.getByLabel('Full name').fill(`Demo Teacher ${runStamp.slice(-4)}`);
  await page.getByLabel('Email or mobile').fill(inviteEmail);
  await page.getByLabel('Role').selectOption({ label: 'Teacher' });
  await page.getByRole('button', { name: 'Send invite' }).click();
  await page.getByText('User added locally. Temporary password is school123.').waitFor();
  await page.getByText(inviteEmail).waitFor();
  await sleep(1400);

  await page.getByRole('button', { name: 'Security' }).click();
  await addCaption(page, 'Security controls', 'Authentication methods, rate limits, provider adapters, and audit logs are visible from the admin side.');
  await page.getByRole('heading', { name: 'Authentication methods' }).waitFor();
  await sleep(1500);

  await page.getByRole('button', { name: 'LMS roadmap' }).click();
  await addCaption(page, 'Expansion roadmap', 'Assignments, quizzes, progress tracking, certificates, and SPARK AI hooks are ready to attach to the same role model.');
  await page.getByRole('heading', { name: 'LMS expansion map' }).waitFor();
  await sleep(1800);
}

async function writeWatchPage() {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>CREASPARK Demo Videos</title>
    <style>
      :root { color-scheme: dark; }
      body {
        margin: 0;
        min-height: 100dvh;
        background: radial-gradient(circle at 80% 10%, rgba(255, 138, 0, 0.16), transparent 26rem), linear-gradient(135deg, #06153d, #0b2d73 58%, #0b625d);
        color: #fff;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      main { width: min(100% - 32px, 1180px); margin: 0 auto; padding: 48px 0; }
      h1 { margin: 0; font-size: clamp(30px, 5vw, 56px); letter-spacing: -0.03em; }
      p { color: #d7e6ff; line-height: 1.7; }
      section { margin-top: 28px; padding: 18px; border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 12px; background: rgba(255, 255, 255, 0.08); }
      h2 { margin: 0 0 12px; font-size: 22px; }
      video { width: 100%; border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 8px; background: #000; }
    </style>
  </head>
  <body>
    <main>
      <h1>CREASPARK Demo Videos</h1>
      <p>Teacher, student, and Creaspark staff/admin flows recorded from the local app. Storyboards are in <code>demo-storyboards.md</code>.</p>
      <section>
        <h2>Teacher side</h2>
        <video controls src="./creaspark-teacher-demo.webm"></video>
      </section>
      <section>
        <h2>Student side</h2>
        <video controls src="./creaspark-student-demo.webm"></video>
      </section>
      <section>
        <h2>Creaspark staff/admin side</h2>
        <video controls src="./creaspark-staff-demo.webm"></video>
      </section>
    </main>
  </body>
</html>
`;
  await writeFile(resolve(videoDir, 'watch-creaspark-demos.html'), html, 'utf8');
}

async function main() {
  await mkdir(videoDir, { recursive: true });
  await rm(tempDir, { recursive: true, force: true });
  await mkdir(tempDir, { recursive: true });
  await ensureServer();

  await recordVideo('creaspark-teacher-demo.webm', recordTeacherDemo);
  await recordVideo('creaspark-student-demo.webm', recordStudentDemo);
  await recordVideo('creaspark-staff-demo.webm', recordStaffDemo);
  await writeWatchPage();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    stopServer();
  });
