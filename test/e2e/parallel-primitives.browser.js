import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const route = '/tools/webgpu/parallel-algorithms.html';
const operations = ['map', 'stencil', 'reduction', 'histogram', 'scan', 'compaction', 'spatial', 'graph'];

async function cpu(page) {
  await expect(page.locator('#backend')).toBeEnabled();
  await page.locator('#backend').selectOption('cpu');
  await expect(page.locator('#engine-name')).toHaveText('CPU reference active');
  await expect(page.locator('#run-status')).toContainText('completed on the CPU reference');
}

test('Compute Lab leads to all eight working primitives, checks, and a replayable export', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/tools/webgpu/');
  await expect(page.locator('#result-count')).toHaveText('Showing all 8 experiments');
  await page.getByRole('button', { name: 'Foundations', exact: true }).click();
  await expect(page.locator('#result-count')).toHaveText('Showing 3 of 8 experiments');
  await page.locator('.card[href="parallel-algorithms.html"]').click();
  await expect(page).toHaveURL(new RegExp('parallel-algorithms\\.html$'));
  await cpu(page);
  await page.locator('#count').selectOption('256');
  await expect(page.locator('.algorithm')).toHaveCount(8);
  for (const id of operations) {
    await page.locator(`[data-operation="${id}"]`).click();
    await expect(page.locator('#run-status')).toContainText('completed on the CPU reference');
    await expect(page.locator('#output-preview')).not.toHaveText('No result yet.');
  }
  await page.locator('#run-all').click();
  await expect(page.locator('#run-status')).toContainText('All eight workloads completed on the CPU reference');
  await page.locator('#verify').click();
  await expect(page.locator('#verification-summary')).toHaveAttribute('data-result', 'passed');
  await expect(page.locator('#verification-details li')).toHaveCount(38);
  await expect(page.locator('.check-card[data-state="passed"]')).toHaveCount(8);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export').click();
  const download = await downloadPromise;
  const receipt = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(receipt.backend).toBe('cpu');
  expect(receipt.seed).toBe(42);
  expect(receipt.input.values).toHaveLength(256);
  expect(receipt.result).toHaveLength(144);
  expect(receipt.batchTimings).toHaveLength(8);
  expect(receipt.modelVersion).toBe('parallel-primitives.1.0.0');
  await page.locator('[data-operation="stencil"]').click();
  await expect(page.locator('#run-status')).toContainText('completed on the CPU reference');
  await page.screenshot({ path: info.outputPath('parallel-desktop.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('missing WebGPU and invalid inputs are visible and recoverable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }));
  await page.goto(route);
  await expect(page.locator('#engine-name')).toHaveText('CPU reference active');
  await expect(page.locator('#engine-note')).toContainText('WebGPU unavailable');
  await expect(page.locator('#backend')).toBeEnabled();
  await page.locator('#backend').selectOption('webgpu');
  await expect(page.locator('#engine-name')).toHaveText('Engine unavailable');
  await expect(page.locator('#run-all')).toBeDisabled();
  await expect(page.locator('#run-status')).toContainText('WebGPU is unavailable');
  await cpu(page);
  await page.locator('#seed').fill('-1');
  await page.locator('#run').click();
  await expect(page.locator('#run-status')).toContainText('Seed must be a uint32');
  await expect(page.locator('#export')).toBeDisabled();
  await page.locator('#seed').fill('42');
  await page.locator('#run').click();
  await expect(page.locator('#run-status')).toContainText('completed on the CPU reference');
});

test('mobile controls and numerical output remain usable without horizontal overflow', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await cpu(page);
  await page.locator('[data-operation="graph"]').click();
  await expect(page.locator('#result-label')).toHaveText('Reached nodes');
  await expect(page.locator('#run-status')).toContainText('completed on the CPU reference');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole('button', { name: 'Run all eight', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('parallel-mobile.png'), fullPage: true });
});

test('browser WebGPU runs the same complete fixture checks when an adapter is available', async ({ page }) => {
  await page.goto(route);
  await expect(page.locator('#backend')).toBeEnabled();
  const active = await page.locator('#engine-name').textContent();
  test.skip(active === 'CPU reference active', 'This browser exposes no usable WebGPU adapter; actual WGSL execution is covered by the Dawn/Vulkan job.');
  await expect(page.locator('#engine-name')).toHaveText('WebGPU compute active');
  await page.locator('#verify').click();
  await expect(page.locator('#verification-summary')).toHaveAttribute('data-result', 'passed');
  await expect(page.locator('#verification-summary')).toContainText('All 38 checks passed on WebGPU');
});
