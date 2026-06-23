import { expect, test, type Page } from '@playwright/test';

const secondSchoolId = '2aaaaaaa-2222-4222-8222-222222222222';

async function passwordLogin(page: Page, identifier = 'mira@orchidstem.local') {
  await page.goto('/login');
  await page.getByLabel('Email address or mobile').fill(identifier);
  await page.getByLabel('Password').fill('school123');
  await page.getByRole('button', { name: /Continue securely|Checking account/ }).click();
  await expect(page).toHaveURL(/\/portal/);
  await expect(page.getByText('Orchid Valley STEM School').first()).toBeVisible();
}

async function sessionToken(page: Page) {
  const cookie = (await page.context().cookies()).find((item) => item.name === 'creaspark-session');
  expect(cookie?.value).toBeTruthy();
  return cookie?.value ?? '';
}

test.describe('local workflow', () => {
  test('password login opens the tenant portal', async ({ page }) => {
    await passwordLogin(page);
    await expect(page.getByText(/Mira Fernandes/).first()).toBeVisible();
    await expect(page.getByText('Dashboard').first()).toBeVisible();
  });

  test('OTP login consumes a stored challenge and opens parent portal', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Mobile number').fill('+91 98472 61840');
    await page.getByRole('button', { name: /Send verification code|Sending verification/ }).click();

    const code = (await page.locator('.font-mono').textContent())?.trim();
    expect(code).toMatch(/^\d{6}$/);

    await page.getByLabel('Verification code').fill(code ?? '');
    await page.getByRole('button', { name: 'Verify and open portal' }).click();
    await expect(page).toHaveURL(/\/portal/);
    await expect(page.getByText(/Sameer Kulkarni/).first()).toBeVisible();
  });

  test('student login opens a learner-facing portal', async ({ page }) => {
    await passwordLogin(page, 'aarav@orchidstem.local');
    await expect(page.getByText('Student workspace')).toBeVisible();
    await expect(page.getByText('What you can do next')).toBeVisible();

    await page.getByRole('button', { name: 'Modules' }).click();
    await expect(page.getByText('Module library')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open module' }).first()).toBeVisible();
    await expect(page.getByText('Module builder')).toHaveCount(0);

    await page.getByRole('button', { name: 'Announcements' }).click();
    await expect(page.getByText('Announcements for my class')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save draft announcement' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Projects' }).click();
    await expect(page.getByText('Smart irrigation sensor').first()).toBeVisible();
    await expect(page.getByText('Teacher notes')).toBeVisible();
  });

  test('module creation and editing persist through backend and reload', async ({ page, request }) => {
    await passwordLogin(page);

    const title = `Playwright module ${Date.now()}`;
    const editedTitle = `${title} edited`;
    await page.getByRole('button', { name: 'Modules' }).click();
    await page.getByLabel('Module title').fill(title);
    await page.getByRole('button', { name: 'Create module' }).click();
    await expect(page.getByText(title)).toBeVisible();
    await expect(page.getByText('Module saved to local tenant data.')).toBeVisible();

    const token = await sessionToken(page);
    const response = await request.get('/api/modules', {
      headers: { authorization: `Bearer ${token}` }
    });
    expect(response.ok()).toBeTruthy();
    const payload = await response.json();
    expect(payload.data.some((item: { title: string }) => item.title === title)).toBeTruthy();

    const moduleCard = page.locator('article').filter({ hasText: title }).first();
    await moduleCard.getByRole('button', { name: 'Edit module' }).click();
    await page.getByLabel('Edit module title').fill(editedTitle);
    await page.getByRole('button', { name: 'Save module changes' }).click();
    await expect(page.getByText('Module changes saved to local tenant data.')).toBeVisible();

    const editedResponse = await request.get('/api/modules', {
      headers: { authorization: `Bearer ${token}` }
    });
    const editedPayload = await editedResponse.json();
    expect(editedPayload.data.some((item: { title: string }) => item.title === editedTitle)).toBeTruthy();

    await page.reload();
    await page.getByRole('button', { name: 'Modules' }).click();
    await expect(page.getByText(editedTitle)).toBeVisible();
  });

  test('school admin can invite a user and backend rejects duplicates', async ({ page, request }) => {
    await passwordLogin(page, 'priya@orchidstem.local');

    const token = await sessionToken(page);
    const identifier = `teacher.${Date.now()}@orchidstem.local`;
    const payload = {
      displayName: 'Nisha Varghese',
      role: 'teacher',
      identifierType: 'email',
      identifier
    };

    const first = await request.post('/api/users/invite', {
      headers: { authorization: `Bearer ${token}` },
      data: payload
    });
    expect(first.status()).toBe(201);

    const duplicate = await request.post('/api/users/invite', {
      headers: { authorization: `Bearer ${token}` },
      data: payload
    });
    expect(duplicate.status()).toBe(400);
  });
});

test.describe('security checks', () => {
  test('protected APIs reject anonymous requests', async ({ request }) => {
    for (const path of ['/api/me', '/api/dashboard', '/api/modules', '/api/announcements']) {
      const response = await request.get(path);
      expect(response.status(), `${path} should reject anonymous access`).toBe(401);
    }
    const invite = await request.post('/api/users/invite', {
      data: {
        displayName: 'Anonymous User',
        role: 'teacher',
        identifierType: 'email',
        identifier: `anon.${Date.now()}@orchidstem.local`
      }
    });
    expect(invite.status(), '/api/users/invite should reject anonymous access').toBe(401);
  });

  test('invalid bearer token is rejected', async ({ request }) => {
    const response = await request.get('/api/modules', {
      headers: { authorization: 'Bearer not-a-real-token' }
    });
    expect(response.status()).toBe(401);
  });

  test('tenant-scoped read blocks cross-school access', async ({ page, request }) => {
    await passwordLogin(page);
    const token = await sessionToken(page);
    const response = await request.get(`/api/modules?schoolId=${secondSchoolId}`, {
      headers: { authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(403);
  });

  test('teacher cannot use admin-only invite API', async ({ page, request }) => {
    await passwordLogin(page);
    const token = await sessionToken(page);
    const response = await request.post('/api/users/invite', {
      headers: { authorization: `Bearer ${token}` },
      data: {
        displayName: 'Unauthorized Teacher Invite',
        role: 'teacher',
        identifierType: 'email',
        identifier: `blocked.${Date.now()}@orchidstem.local`
      }
    });
    expect(response.status()).toBe(403);
  });

  test('OTP verification rejects wrong code', async ({ request }) => {
    const challenge = await request.post('/api/auth/request-otp', {
      data: { channel: 'email', identifier: 'mira@orchidstem.local' }
    });
    expect(challenge.status()).toBe(200);
    const challengePayload = await challenge.json();

    const wrong = await request.post('/api/auth/verify-otp', {
      data: {
        challengeId: challengePayload.challengeId,
        channel: 'email',
        identifier: 'mira@orchidstem.local',
        code: '000000'
      }
    });
    expect(wrong.status()).toBe(401);
  });
});
