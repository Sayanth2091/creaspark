import { expect, test, type Page } from '@playwright/test';

async function passwordLogin(page: Page, identifier = 'mira@orchidstem.local') {
  await page.goto('/login');
  await page.getByLabel('Email address or mobile').fill(identifier);
  await page.getByLabel('Password').fill('school123');
  await page.getByRole('button', { name: /Continue securely|Checking account/ }).click();
  await expect(page).toHaveURL(/\/portal/);
}

test.describe('public surfaces', () => {
  test('homepage presents a premium product story', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /One system for STEM learning, school operations, and secure family access/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in to the portal' })).toBeVisible();
    await expect(page.getByText('Private school operating system')).toBeVisible();
  });

  test('login page separates password and otp access', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Access your school portal' })).toBeVisible();
    await expect(page.getByText('Password is for staff accounts. OTP is for parents and guardians.')).toBeVisible();
    await expect(page.getByText('Access control')).toBeVisible();
  });
});

test.describe('portal responsive structure', () => {
  test('mobile portal keeps priority navigation and action-first layout', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await passwordLogin(page);

    const mobileNav = page.getByLabel('Priority mobile navigation');

    await expect(page.getByText('Balanced command')).toBeVisible();
    await expect(page.getByText('Today focus')).toBeVisible();
    await expect(page.getByText('Learning pulse')).toBeVisible();
    await expect(mobileNav.getByRole('button', { name: 'Dashboard' })).toBeVisible();
    await expect(mobileNav.getByRole('button', { name: 'Modules' })).toBeVisible();
    await expect(mobileNav.getByRole('button', { name: 'Projects' })).toBeVisible();
    await expect(mobileNav.getByRole('button', { name: /Updates|Announcements/ })).toBeVisible();
  });
});
