import type { Page } from '@playwright/test';

export async function authenticateIfRequired(page: Page) {
  const heading = page.getByText('Agent Authentication', { exact: true });
  await page.waitForFunction(() =>
    document.body.textContent?.includes('Agent Authentication') ||
    document.querySelector('canvas') !== null
  );
  if (!(await heading.isVisible())) return;

  await page.getByLabel('Agent ID / Email').fill('admin@netverse.io');
  await page.getByLabel('Access Code / Password').fill('Password123');
  await page.getByRole('button', { name: 'Authorize & Engage' }).click();
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 });
}
