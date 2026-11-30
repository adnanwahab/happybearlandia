import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { MODEL_VERSION } from '../../world/helios-laws/model.js';
import { benefitsForLaw } from '../../world/helios-laws/benefits.js';
import { researchForLaw } from '../../world/helios-laws/research-evidence.js';

const catalog = JSON.parse(readFileSync(join(process.cwd(), 'world/helios-laws/catalog.json'), 'utf8'));
const source = JSON.parse(readFileSync(join(process.cwd(), 'world/helios-laws/provenance.json'), 'utf8'));
const route = '/world/helios-laws/';
const law = id => catalog.goals.find(item => item.id === id);
const browserErrors = new WeakMap();

test.beforeEach(async ({ page }) => {
  const errors = [];
  browserErrors.set(page, errors);
  page.on('pageerror', error => errors.push(error.message));
});

test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page), 'No uncaught page exceptions').toEqual([]);
});

async function openLab(page, query = '') {
  await page.goto(`${route}${query}`);
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#error')).toBeHidden();
}

async function selectLaw(page, id) {
  const disclosure = page.locator('#catalog-disclosure');
  if (!await disclosure.evaluate(element => element.open)) await disclosure.locator('summary').click();
  await page.locator(`#law-list button[data-law="${id}"]`).click();
  await expect(page.locator('#law-code')).toContainText(id);
}

async function setRange(page, id, value) {
  await page.locator(`#${id}`).evaluate((element, next) => {
    element.value = String(next);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

async function metricNumber(page, id) {
  return page.locator(`#${id}`).evaluate(element => Number(element.firstChild.textContent.replaceAll(',', '').replace('−', '-')));
}

async function downloadJSON(page, selector, testInfo, name) {
  const pending = page.waitForEvent('download');
  await page.locator(selector).click();
  const download = await pending;
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toMatch(/\.json$/);
  const path = await download.path();
  if (!path) throw new Error('The browser did not supply the exported JSON file.');
  const bytes = await readFile(path);
  const report = JSON.parse(bytes.toString('utf8'));
  await testInfo.attach(name, { body: bytes, contentType: 'application/json' });
  return report;
}

test('the normal homepage opens all 100 canonical proposal dashboards', async ({ page }) => {
  await page.goto('/');
  const entry = page.getByRole('link', { name: 'Simulate the 100 Helios laws', exact: true });
  await expect(entry).toBeVisible();
  await expect(entry).toHaveAttribute('href', route);
  await entry.click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#law-list button[data-law]')).toHaveCount(100);
  expect(await page.locator('#law-list button[data-law]').evaluateAll(buttons => buttons.map(button => button.dataset.law)))
    .toEqual(catalog.goals.map(item => item.id));
  await expect(page.locator('#law-title')).toHaveText(law('HGA-012').sourceProposalTitle);
  await expect(page.locator('#law-implementation')).toHaveText(law('HGA-012').illustrativeLocalOption);
  await page.locator('#run-all').click();
  await expect(page.locator('#status')).toContainText('100 independent proposal scenarios');
  await expect(page.locator('#law-list .card-result')).toHaveCount(100);
});

test('homepage navigation respects reduced motion when portal setup arrives late', async ({ page }) => {
  await page.goto('/');
  // Reproduce the first-paint race without masking browser promise rejections.
  // Routing disables the cache, so the destination really waits for this script.
  await page.route('**/world/universe/portal.js', async intercepted => {
    await new Promise(resolve => setTimeout(resolve, 400));
    await intercepted.continue();
  });
  await page.getByRole('link', { name: 'Simulate the 100 Helios laws', exact: true }).click();
  await page.waitForLoadState('load');
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/portal-reduced/);
  await expect(page.locator('#law-benefits li')).toHaveText(benefitsForLaw(law('HGA-012')).intendedBenefits);
});

test('a live local motion preference keeps homepage and law navigation consistent', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const policy = () => page.evaluate(() => Array.from(document.styleSheets)
    .flatMap(sheet => Array.from(sheet.cssRules))
    .filter(rule => rule.constructor.name === 'CSSViewTransitionRule').at(-1)?.navigation);
  await expect.poll(policy).toBe('auto');
  const inspector = page.locator('[data-motion-inspector]');
  await inspector.locator('summary').click();
  const reduced = inspector.getByRole('checkbox', { name: 'Reduce motion', exact: true });
  await reduced.check();
  await expect.poll(policy).toBe('none');
  await reduced.uncheck();
  await expect.poll(policy).toBe('auto');
  await reduced.check();
  await expect.poll(policy).toBe('none');
  await page.getByRole('link', { name: 'Simulate the 100 Helios laws', exact: true }).click();
  await page.waitForLoadState('load');
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/portal-reduced/);
});

test('search, categories and recorded-mechanism filtering compose without inventing coverage', async ({ page }) => {
  await openLab(page);
  await page.locator('#search').fill('HFL-031');
  await expect(page.locator('#law-list button')).toHaveCount(1);
  await selectLaw(page, 'HGA-031');
  await expect(page.locator('#law-title')).toHaveText(law('HGA-031').sourceProposalTitle);
  await page.locator('#search').fill('no-matching-proposal-xyz');
  await expect(page.locator('#empty-search')).toBeVisible();
  await expect(page.locator('#law-list button')).toHaveCount(0);
  await page.locator('#search').fill('');
  await page.locator('#category').selectOption(law('HGA-031').category);
  await expect(page.locator('#law-list button')).toHaveCount(10);
  await page.locator('#supported-only').check();
  await expect(page.locator('#law-list button')).toHaveCount(1);
  await expect(page.locator('#law-list button')).toHaveAttribute('data-law', 'HGA-031');
  await page.locator('#category').selectOption('');
  await expect(page.locator('#law-list button')).toHaveCount(4);
  expect(await page.locator('#law-list button').evaluateAll(buttons => buttons.map(button => button.dataset.law)))
    .toEqual(['HGA-013', 'HGA-031', 'HGA-042', 'HGA-095']);
  await selectLaw(page, 'HGA-095');
  await expect(page.locator('#run-behavior')).toBeVisible();
  await page.locator('#supported-only').uncheck();
  await expect(page.locator('#law-list button')).toHaveCount(100);
});

test('zero and adverse effects stay isolated to the selected law through batch recalculation', async ({ page }) => {
  await openLab(page, '?law=HGA-012');
  expect(await metricNumber(page, 'metric-scenario')).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'No rollout', exact: true }).click();
  await expect(page.locator('#reach')).toHaveValue('0');
  expect(await metricNumber(page, 'metric-scenario')).toBe(100);
  expect(await metricNumber(page, 'metric-delta')).toBe(0);

  await selectLaw(page, 'HGA-031');
  await expect(page.locator('#reach')).toHaveValue('60');
  expect(await metricNumber(page, 'metric-scenario')).toBeLessThan(100);
  await page.getByRole('button', { name: 'Adverse effect', exact: true }).click();
  await expect(page.locator('#effect')).toHaveValue('-20');
  expect(await metricNumber(page, 'metric-scenario')).toBeGreaterThan(100);
  await page.locator('#run-all').click();

  await selectLaw(page, 'HGA-012');
  await expect(page.locator('#reach')).toHaveValue('0');
  await expect(page.locator('#effect')).toHaveValue('20');
  expect(await metricNumber(page, 'metric-scenario')).toBe(100);
  await selectLaw(page, 'HGA-031');
  await expect(page.locator('#effect')).toHaveValue('-20');
  await page.locator('#reset-assumptions').click();
  await expect(page.locator('#effect')).toHaveValue('20');
  expect(await metricNumber(page, 'metric-scenario')).toBeLessThan(100);
  await selectLaw(page, 'HGA-012');
  await expect(page.locator('#reach')).toHaveValue('0');
});

test('fractional recipes remain valid and editable after exponent-form URL replay', async ({ page }) => {
  await openLab(page, '?law=HGA-012&reach=0.00000001&capacity=65.125&effect=.25&rolloutYears=1.25&delayYears=.125&sensitivity=.75&years=8&year=3');
  expect(await page.locator('#assumptions').evaluate(form => form.checkValidity())).toBe(true);
  for (const [id, value] of Object.entries({ reach: 1e-8, capacity: 65.125, effect: .25, rolloutYears: 1.25, delayYears: .125, sensitivity: .75 })) {
    expect(await page.locator(`#${id}`).evaluate(element => element.valueAsNumber)).toBe(value);
  }
  await page.locator('#delayYears').fill('0.625');
  await expect.poll(() => new URL(page.url()).searchParams.get('delayYears')).toBe('0.625');
  expect(new URL(page.url()).searchParams.get('reach')).toBe('1e-8');
  expect(new URL(page.url()).searchParams.get('effect')).toBe('0.25');
  await page.reload();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#error')).toBeHidden();
  expect(await page.locator('#assumptions').evaluate(form => form.checkValidity())).toBe(true);
  expect(await page.locator('#reach').evaluate(element => element.valueAsNumber)).toBe(1e-8);
  await page.locator('#rolloutYears').fill('1.75');
  await expect.poll(() => new URL(page.url()).searchParams.get('rolloutYears')).toBe('1.75');
  await expect(page.locator('#delayYears')).toHaveValue('0.625');
  await expect(page.locator('#year')).toHaveValue('3');
});

test('benefits and related evidence follow proposal content instead of matching note numbers', async ({ page }) => {
  await openLab(page, '?law=HGA-042');
  const expected = benefitsForLaw(law('HGA-042'));
  await expect(page.locator('#law-benefits li')).toHaveText(expected.intendedBenefits);
  await page.locator('.benefit-note-details > summary').click();
  await expect(page.locator('#benefit-note-matches')).toContainText('Note 6');
  await expect(page.locator('#benefit-note-matches')).not.toContainText('Note 42');
  await expect(page.locator('#benefit-catalog-note')).toContainText('different numbering');
  await expect(page.locator('#benefit-evidence-status')).toContainText('related');
  await page.locator('.research-details > summary').click();
  await expect(page.locator('#research-records .research-record')).toHaveCount(researchForLaw(law('HGA-042')).records.length);
  for (const link of await page.locator('#research-records a').all()) expect(await link.getAttribute('href')).toMatch(/^https:\/\//);

  const unreviewed = catalog.goals.find(item => researchForLaw(item).status === 'not-reviewed');
  expect(unreviewed).toBeTruthy();
  await selectLaw(page, unreviewed.id);
  await expect(page.locator('#law-benefits li')).toHaveText(benefitsForLaw(unreviewed).intendedBenefits);
  await expect(page.locator('#benefit-evidence-status')).toHaveText('Research not yet reviewed');
  await expect(page.locator('#research-records .research-record')).toHaveCount(0);
  await expect(page.locator('#research-records')).toContainText('not a substitute for evidence');
});

test('visible arithmetic verifies the full calculation and exported proof passes the independent CLI', async ({ page }, testInfo) => {
  await openLab(page, '?law=HGA-012');
  await expect(page.locator('#index-equation')).toContainText('= +8.4 index points');
  await expect(page.locator('.default-calculation-note')).toContainText('not 100 independently estimated policy effects');
  await page.locator('#verify-calculation').click();
  await expect(page.locator('#computation-state')).toHaveAttribute('data-verified', 'true');
  await expect(page.locator('#verification-checks .check-passed')).toHaveCount(5);
  await expect(page.locator('#verification-status')).toContainText('all 11 yearly records');
  const first = await downloadJSON(page, '#export-proof', testInfo, 'verified-default-index.json');
  expect(first.computationVerification.passed).toBe(true);
  expect(first.computationVerification.hashes.recorded).toBe(first.computationVerification.hashes.recomputed);
  expect(first.benefitEvidence.benefits.lawId).toBe('HGA-012');
  expect(first.benefitEvidence.research.conclusion).toBeTruthy();

  await setRange(page, 'reach', 30);
  await expect(page.locator('#index-equation')).toContainText('= +4.2 index points');
  await expect(page.locator('#computation-state')).toHaveAttribute('data-verified', 'false');
  await expect(page.locator('#export-proof')).toBeDisabled();
  await page.locator('#verify-calculation').click();
  await expect(page.locator('#computation-state')).toHaveAttribute('data-verified', 'true');
  const changed = await downloadJSON(page, '#export-proof', testInfo, 'verified-changed-index.json');
  expect(changed.result.assumptions.reach).toBe(30);
  expect(changed.computationVerification.hashes.recorded).not.toBe(first.computationVerification.hashes.recorded);
  const reportPath = testInfo.outputPath('verified-index-for-cli.json');
  await writeFile(reportPath, JSON.stringify(changed));
  const output = execFileSync('bun', ['scripts/verify-helios-law-report.js', reportPath], { cwd: process.cwd(), encoding: 'utf8', timeout: 30_000 });
  await testInfo.attach('independent-cli-verification.txt', { body: output, contentType: 'text/plain' });
});

test('an in-flight verification cannot certify a changed recipe or another law', async ({ page }, testInfo) => {
  await openLab(page, '?law=HGA-012');
  let releaseSource, sourceRequested;
  const sourceGate = new Promise(resolve => { releaseSource = resolve; });
  const requested = new Promise(resolve => { sourceRequested = resolve; });
  await page.route('**/world/helios-laws/catalog.json', async intercepted => {
    sourceRequested();
    await sourceGate;
    await intercepted.continue();
  });
  await page.locator('#verify-calculation').click();
  await requested;
  await expect(page.locator('#verify-calculation')).toBeDisabled();
  await setRange(page, 'reach', 30);
  await expect(page.locator('#export-proof')).toBeDisabled();
  await selectLaw(page, 'HGA-042');
  await page.locator('#verify-calculation').click();
  releaseSource();
  await expect(page.locator('#computation-state')).toHaveAttribute('data-verified', 'true');
  const selected = await downloadJSON(page, '#export-proof', testInfo, 'verified-after-law-switch.json');
  expect(selected.law.id).toBe('HGA-042');
  expect(selected.computationVerification.authority.lawId).toBe('HGA-042');
  await selectLaw(page, 'HGA-012');
  await expect(page.locator('#index-equation')).toContainText('= +4.2 index points');
  await expect(page.locator('#computation-state')).toHaveAttribute('data-verified', 'false');
  await expect(page.locator('#export-proof')).toBeDisabled();
});

test('share and export retain the exact proposal, assumptions, selected year and source versions', async ({ page }, testInfo) => {
  await openLab(page, '?law=HGA-051&years=12&reach=72.5&effect=17.5&rolloutYears=3.25&year=4');
  const before = await page.locator('.metrics').innerText();
  await page.locator('#share').click();
  await expect(page.locator('#share-dialog')).toBeVisible();
  const shared = await page.locator('#share-url').inputValue();
  const query = new URL(shared).searchParams;
  expect(query.get('v')).toBe('1');
  expect(query.get('catalog')).toBe(source.commit);
  expect(query.get('model')).toBe(MODEL_VERSION);
  expect(query.get('law')).toBe('HGA-051');
  expect(query.get('year')).toBe('4');
  await page.getByRole('button', { name: 'Close share dialog' }).click();
  await page.goto(shared);
  await expect(page.locator('#workspace')).toBeVisible();
  expect(await page.locator('.metrics').innerText()).toBe(before);
  await expect(page.locator('#year')).toHaveValue('4');

  const report = await downloadJSON(page, '#export', testInfo, 'exact-proposal-report.json');
  expect(report.schemaVersion).toBe('hbl-helios-law-report.v1');
  expect(report.law).toEqual(law('HGA-051'));
  expect(report.source).toEqual(source);
  expect(report.selectedYear).toBe(4);
  expect(report.result.modelVersion).toBe(MODEL_VERSION);
  expect(report.result.lawId).toBe('HGA-051');
  expect(report.result.assumptions).toMatchObject({ years: 12, reach: 72.5, effect: 17.5, rolloutYears: 3.25 });
  expect(report.result.points).toHaveLength(13);
  expect(report.result.points[4].year).toBe(4);
  expect(report.units.delta).toBe('index points');
  expect(report.scenarioUrl).toBe(shared);
  expect(report.recordedBehavior).toBeUndefined();
  expect(report.limitations.join(' ')).toContain('not a confidence interval');
});

for (const [key, value, message] of [
  ['model', 'not-the-current-model', 'different model version'],
  ['catalog', 'not-the-pinned-catalog', 'different Helios catalog revision'],
]) {
  test(`a mismatched ${key} link hides results and offers a clean recovery`, async ({ page }) => {
    await page.goto(`${route}?${new URLSearchParams({ law: 'HGA-031', [key]: value })}`);
    await expect(page.locator('#error')).toBeVisible();
    await expect(page.locator('#error-message')).toContainText(message);
    await expect(page.locator('#workspace')).toBeHidden();
    await expect(page.locator('#share')).toBeDisabled();
    await expect(page.locator('#export')).toBeDisabled();
    await page.locator('#reset-link').click();
    await expect(page.locator('#workspace')).toBeVisible();
    await expect(page.locator('#error')).toBeHidden();
    await expect(page.locator('#law-code')).toContainText('HGA-012');
  });
}

for (const viewport of [{ width: 1440, height: 1000, name: 'desktop' }, { width: 390, height: 844, name: 'mobile' }]) {
  test(`${viewport.name} dashboard and catalog fit their viewport`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await openLab(page, '?law=HGA-095');
    await expect.poll(() => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth)).toBeLessThanOrEqual(1);
    await expect(page.locator('#law-title')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`helios-laws-${viewport.name}.png`), fullPage: true });
    if (viewport.name === 'mobile') {
      await expect(page.locator('#catalog-disclosure')).not.toHaveAttribute('open');
      await page.locator('#catalog-disclosure > summary').click();
      await expect(page.locator('#search')).toBeVisible();
      await expect.poll(() => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth)).toBeLessThanOrEqual(1);
      await page.locator('#search').fill('HFL-031');
      await selectLaw(page, 'HGA-031');
      await expect(page.locator('#catalog-disclosure')).not.toHaveAttribute('open');
      await expect(page.locator('#dashboard')).toBeFocused();
    }
  });
}

test('real worker checkpoints scrub and export independently, and cancellation cannot show stale results', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const workers = [];
  page.on('worker', worker => workers.push(worker.url()));
  await openLab(page, '?law=HGA-095');
  await page.locator('#run-behavior').click();
  await expect(page.locator('#behavior-results')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('#behavior-status')).toContainText('Comparison complete');
  expect(workers.some(url => url.includes('/world/laws/comparison.worker.js'))).toBe(true);
  expect(await page.locator('#behavior-metrics tr').count()).toBeGreaterThan(0);
  const last = await page.locator('#behavior-frame').evaluate(element => Number(element.max));
  expect(last).toBeGreaterThan(0);
  await expect(page.locator('#behavior-frame')).toHaveValue(String(last));
  const endLabel = await page.locator('#behavior-time').innerText();
  await setRange(page, 'behavior-frame', 0);
  await expect(page.locator('#behavior-time')).toContainText('Minute 0');
  expect(await page.locator('#behavior-time').innerText()).not.toBe(endLabel);
  await setRange(page, 'behavior-frame', last);
  await expect(page.locator('#behavior-time')).toHaveText(endLabel);
  await page.locator('.behavior-panel').screenshot({ path: testInfo.outputPath('transit-recorded-checkpoints.png') });

  const behavior = await downloadJSON(page, '#export-behavior', testInfo, 'transit-recorded-comparison.json');
  expect(behavior.schemaVersion).toBe('hbl-helios-recorded-behavior.v1');
  expect(behavior.heliosLawId).toBe('HGA-095');
  expect(behavior.source).toEqual(source);
  expect(behavior.mapping).toMatchObject({ heliosId: 'HGA-095', lawId: 83, engine: 'population' });
  expect(behavior.mapping.bridgeVersion).toMatch(/^hbl-helios-behavior-bridge\./);
  expect(behavior.receipt).toMatchObject({ status: 'completed', engine: 'population', unit: 'minute', law: { id: 'law-83' } });
  expect(behavior.receipt.frames).toHaveLength(last + 1);
  expect(behavior.receipt.manifest).toMatchObject({ seed: 42, pairedInitialState: true, recordedCheckpoints: last + 1 });
  expect(behavior.receipt.manifest.modelVersion).toBeTruthy();
  expect(behavior.receipt.frames[0].time).toBe(0);
  expect(behavior.receipt.frames.every((frame, index, frames) => index === 0 || frame.time > frames[index - 1].time)).toBe(true);
  expect(behavior.receipt.frames.at(-1).time).toBe(behavior.receipt.manifest.end);
  expect(behavior.receipt.frames[0].baseline.actors.length).toBeGreaterThan(0);
  expect(Object.keys(behavior.receipt.frames.at(-1).baseline.metrics).length).toBeGreaterThan(0);
  expect(behavior.receipt.frames.every(frame => frame.baseline.actors.length <= 12 && frame.edited.actors.length <= 12)).toBe(true);
  for (const frame of behavior.receipt.frames) {
    expect(frame.edited.actors.map(actor => actor.id)).toEqual(frame.baseline.actors.map(actor => actor.id));
  }

  await page.locator('#verify-behavior').click();
  await expect(page.locator('#behavior-verification-state')).toHaveAttribute('data-verified', 'true', { timeout: 60_000 });
  await expect(page.locator('#behavior-verification-status')).toContainText(`all ${last + 1} checkpoints`);
  expect(workers.length).toBeGreaterThanOrEqual(2);
  const replayed = await downloadJSON(page, '#export-behavior', testInfo, 'transit-replay-verified.json');
  expect(replayed.verification.passed).toBe(true);
  expect(replayed.verification.hashes.recorded).toBe(replayed.verification.hashes.recomputed);
  expect(replayed.receipt).toEqual(behavior.receipt);
  const replayPath = testInfo.outputPath('verified-behavior-for-cli.json');
  await writeFile(replayPath, JSON.stringify(replayed));
  const replayOutput = execFileSync('bun', ['scripts/verify-helios-law-report.js', replayPath, '--behavior'], { cwd: process.cwd(), encoding: 'utf8', timeout: 30_000 });
  await testInfo.attach('independent-behavior-cli.txt', { body: replayOutput, contentType: 'text/plain' });

  await page.evaluate(() => {
    document.getElementById('verify-behavior').click();
    document.getElementById('cancel-behavior').click();
  });
  await expect(page.locator('#behavior-status')).toContainText('Replay verification cancelled');
  await expect(page.locator('#behavior-results')).toBeVisible();
  await expect(page.locator('#behavior-verification-state')).toHaveAttribute('data-verified', 'false');
  await expect.poll(() => page.workers().length).toBe(0);

  // Editing the separate illustrative index must not rewrite a completed actual-engine receipt.
  await page.getByRole('button', { name: 'No rollout', exact: true }).click();
  const combined = await downloadJSON(page, '#export', testInfo, 'transit-report-with-separate-models.json');
  expect(combined.result.assumptions.reach).toBe(0);
  expect(combined.recordedBehavior.receipt).toEqual(behavior.receipt);
  expect(combined.recordedBehavior.source).toEqual(source);

  // Trigger both user actions in one turn so cancellation is tested while a worker is still starting.
  await page.evaluate(() => {
    document.getElementById('run-behavior').click();
    document.getElementById('cancel-behavior').click();
  });
  await expect(page.locator('#behavior-status')).toContainText('Run cancelled');
  await expect(page.locator('#behavior-results')).toBeHidden();
  await expect(page.locator('#run-behavior')).toBeEnabled();
  await expect.poll(() => page.workers().length).toBe(0);

  await page.evaluate(() => {
    document.getElementById('run-behavior').click();
    document.querySelector('#law-list button[data-law="HGA-012"]').click();
  });
  await expect(page.locator('#law-code')).toContainText('HGA-012');
  await expect(page.locator('#behavior-engine')).toHaveText('No mapped mechanism');
  await expect(page.locator('#behavior-results')).toBeHidden();
  await expect(page.locator('#behavior-controls')).toBeHidden();
  await expect.poll(() => page.workers().length).toBe(0);
  await selectLaw(page, 'HGA-095');
  await expect(page.locator('#behavior-results')).toBeHidden();
  await expect(page.locator('#run-behavior')).toBeEnabled();

  // Invalid history navigation hides the experiment and must stop its computation.
  await page.evaluate(() => {
    document.getElementById('run-behavior').click();
    history.pushState(null, '', '?law=HGA-095&model=unavailable-model');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator('#error')).toBeVisible();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect.poll(() => page.workers().length).toBe(0);
});
