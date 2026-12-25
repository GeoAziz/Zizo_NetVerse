import { expect, test } from '@playwright/test';
import { authenticateIfRequired } from './helpers/auth';

test('Globe Workstation controls update the rendered view', async ({ page }) => {
  await page.goto('/threat-map');
  await authenticateIfRequired(page);
  if (new URL(page.url()).pathname !== '/threat-map') {
    await page.goto('/threat-map');
  }

  await expect(page.getByText('GLOBE WORKSTATION')).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15000 });

  const networkOpsTab = page.getByRole('tab', { name: 'Network Ops' });
  await networkOpsTab.click();
  await expect(networkOpsTab).toHaveAttribute('aria-selected', 'true');

  await page.getByRole('button', { name: 'Capture snapshot' }).click();
  await expect(page.getByRole('button', { name: 'Resume live' })).toBeVisible();

  const projectionButton = page.getByRole('button', {
    name: 'Toggle 3D or 2D View',
  });
  await projectionButton.click();
  await expect(projectionButton).toHaveText('2D Table');
});
