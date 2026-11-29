import { test, expect } from '@playwright/test';

async function ready(page) {
  await expect(page.locator('#run-output')).toBeVisible();
  await expect(page.locator('#advance-day')).toBeEnabled();
  await expect(page.locator('#run-error')).toBeHidden();
}

test('homepage entry, consequential memories, citizen lookup and exact checkpoint continuation', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('link', { name: 'Citizen Lives · wants & memories', exact: true }).click();
  await expect(page).toHaveURL(/\/world\/citizen-lives\.html/);
  await ready(page);
  await page.locator('#population').selectOption('100');
  await page.locator('#compare-button').click();
  await ready(page);
  await expect(page.locator('#population-summary')).toContainText('100');
  await expect(page.locator('#chart-day')).toHaveAttribute('max', '1');
  await page.locator('#citizen-query').fill('99');
  await page.locator('#citizen-search-form button').click();
  await expect(page.locator('#citizen-id')).toContainText('-p99');
  await expect(page.locator('#citizen-needs [role="meter"]')).toHaveCount(7);
  await expect(page.locator('#citizen-life [data-citizen-want]')).not.toHaveCount(0);
  await expect(page.locator('#citizen-life [data-memory-kind]')).not.toHaveCount(0);
  const id = await page.locator('#citizen-id').textContent();
  const savedMemories = await page.locator('#citizen-life').textContent();
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.locator('#download-checkpoint').click(),
  ]);
  const checkpoint = testInfo.outputPath('citizen-lives-checkpoint.json');
  await download.saveAs(checkpoint);
  await page.locator('#advance-day').click();
  await ready(page);
  await expect(page.locator('#chart-day')).toHaveAttribute('max', '2');
  const continuedMetrics = await page.locator('#metric-rows').textContent();
  await page.locator('#checkpoint-file').setInputFiles(checkpoint);
  await ready(page);
  await expect(page.locator('#chart-day')).toHaveAttribute('max', '1');
  await page.locator('#citizen-query').fill('99');
  await page.locator('#citizen-search-form button').click();
  await expect(page.locator('#citizen-id')).toHaveText(id);
  await expect(page.locator('#citizen-life')).toHaveText(savedMemories);
  await page.locator('#advance-day').click();
  await ready(page);
  await expect(page.locator('#chart-day')).toHaveAttribute('max', '2');
  await expect(page.locator('#metric-rows')).toHaveText(continuedMetrics);
  await testInfo.attach('citizen-lives-desktop', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  expect(errors).toEqual([]);
});

test('mobile layout, baseline selection and invalid-save recovery preserve the current world', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/world/citizen-lives.html');
  await ready(page);
  await page.locator('#show-baseline').click();
  await expect(page.locator('#show-baseline')).toHaveAttribute('aria-pressed', 'true');
  const before = await page.locator('#metric-rows').textContent();
  await page.locator('#checkpoint-file').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"schemaVersion":"wrong"}') });
  await expect(page.locator('#run-error')).toBeVisible();
  await expect(page.locator('#metric-rows')).toHaveText(before);
  await expect(page.locator('#advance-day')).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await testInfo.attach('citizen-lives-mobile', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('cancel and cached-page recovery preserve the previous completed experiment', async ({ page }) => {
  await page.goto('/world/citizen-lives.html');
  await ready(page);
  const completedMetrics = await page.locator('#metric-rows').textContent();
  await page.locator('#advance-week').click();
  await page.locator('#cancel-run').click();
  await ready(page);
  await expect(page.locator('#chart-day')).toHaveAttribute('max', '1');
  await expect(page.locator('#metric-rows')).toHaveText(completedMetrics);
  await page.locator('#citizen-query').fill('99');
  await page.locator('#citizen-search-form button').click();
  await expect(page.locator('#citizen-id')).toContainText('-p99');
  // Playwright may disable the actual browser cache. Exercise its page lifecycle
  // events explicitly so this regression remains deterministic in that runtime.
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await ready(page);
  await expect(page.locator('#citizen-id')).toContainText('-p99');
  await expect(page.locator('#metric-rows')).toHaveText(completedMetrics);
  await page.locator('#advance-day').click();
  await ready(page);
  await expect(page.locator('#chart-day')).toHaveAttribute('max', '2');
});
