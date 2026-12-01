import { expect, test } from '@playwright/test';

test('inspect claims, compare rules, reopen the same case, and reach Business Simulator', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto('/world/courtroom-of-the-future');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Courtroom of the Future' })).toBeVisible();
  await page.getByText('Nearby households', { exact: false }).click();
  await expect(page.getByText(/Later outdoor pickup/)).toBeVisible();
  await expect(page.locator('[data-scenario="exposure"]')).toHaveText('21');
  await page.getByRole('radio', { name: 'Extend until 11 p.m.' }).check();
  await page.getByRole('slider').fill('0');
  await page.getByRole('button', { name: 'Run matched comparison' }).click();
  await expect(page.locator('#run-status')).toContainText('Extend until 11 p.m.');
  await expect(page.locator('[data-scenario="exposure"]')).toHaveText('120');
  await expect(page.locator('[data-delta="profit"]')).toContainText('−');
  await expect(page).toHaveURL(/plan=extended&demand=0/);
  await page.reload();
  await expect(page.locator('[data-scenario="exposure"]')).toHaveText('120');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
  await page.getByRole('link', { name: /Continue in the full Business simulator/ }).click();
  await expect(page).toHaveURL(/\/business-simulator$/);
  await expect(page).toHaveTitle(/Entrepreneur Mode/);
});
