import { test, expect } from '@playwright/test';

test('change scene reads a link, selects an AI provider, and replaces the script after a valid response', async ({ page }) => {
  const pageErrors = [];
  let submission;
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('https://cdn.tailwindcss.com/**', route => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.route('https://cdn.jsdelivr.net/**', route => route.fulfill({ status: 200, contentType: 'text/javascript', body: 'export {};' }));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.route('**/api/ai-seinfeld/providers', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ providers: [
      { id: 'anthropic', label: 'Claude', configured: false, model: null },
      { id: 'openai', label: 'OpenAI', configured: true, model: 'test-model' },
      { id: 'gemini', label: 'Gemini', configured: false, model: null },
    ] }),
  }));
  await page.route('**/api/ai-seinfeld/script', async route => {
    submission = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        sceneTitle: 'The Link Preview',
        beats: [
          { character: 'jerry', text: 'I clicked one link. It opened a page about the link.' },
          { character: 'elaine', text: 'That is the entire internet now.' },
          { character: 'george', text: 'I was trying to cancel the preview.' },
        ],
        source: { title: 'Public Article', url: 'https://example.com/story' },
        provider: 'OpenAI', model: 'test-model',
      }),
    });
  });

  await page.goto('/tools/ai-seinfeld?universeId=universe%3Ahbl%3Amain&worldId=world%3Ahbl%3Amain&scenarioId=scenario%3Ahbl%3Abaseline', { waitUntil: 'domcontentloaded' });
  const dialog = page.getByRole('dialog', { name: 'Turn a link into a script' });
  await page.getByRole('button', { name: 'Change scene' }).click();
  await expect(dialog).toBeVisible();
  await page.getByLabel('Article or page link').fill('https://example.com/story');
  await page.getByLabel('What should happen in the scene?').fill('Argue about the article’s most ridiculous detail.');
  await expect(page.locator('#scene-provider')).toHaveValue('openai');
  await page.getByRole('button', { name: 'Generate scene' }).click();
  await expect(page.locator('#scene-location-label')).toHaveText('The Link Preview');
  await expect(page.locator('#script-feed')).toContainText('I clicked one link. It opened a page about the link.');
  await expect(page.locator('#scene-source-label')).toContainText('Public Article');
  await expect(page.locator('#scene-source-link')).toHaveAttribute('href', 'https://example.com/story');
  await expect(dialog).not.toBeVisible();
  expect(submission).toEqual({ provider: 'openai', link: 'https://example.com/story', prompt: 'Argue about the article’s most ridiculous detail.' });
  expect(pageErrors).toEqual([]);
});
