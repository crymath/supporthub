import { test as setup, expect } from '@playwright/test';
import path from 'path';

const STORAGE_STATE_DIR = path.join(__dirname, '../.auth');

// Login helper
async function login(page: any, email: string, password: string) {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(portal|app)/);
}

setup('authenticate as acme requester', async ({ page }) => {
  await login(page, 'requester@acme.test', 'password123');
  await expect(page).toHaveURL(/\/portal/);
  await page.context().storageState({ path: path.join(STORAGE_STATE_DIR, 'acme-requester.json') });
});

setup('authenticate as acme agent', async ({ page }) => {
  await login(page, 'agent@acme.test', 'password123');
  await expect(page).toHaveURL(/\/portal/);
  await page.context().storageState({ path: path.join(STORAGE_STATE_DIR, 'acme-agent.json') });
});

setup('authenticate as acme admin', async ({ page }) => {
  await login(page, 'admin@acme.test', 'password123');
  await expect(page).toHaveURL(/\/portal/);
  await page.context().storageState({ path: path.join(STORAGE_STATE_DIR, 'acme-admin.json') });
});

setup('authenticate as globex requester', async ({ page }) => {
  await login(page, 'requester@globex.test', 'password123');
  await expect(page).toHaveURL(/\/portal/);
  await page.context().storageState({ path: path.join(STORAGE_STATE_DIR, 'globex-requester.json') });
});
