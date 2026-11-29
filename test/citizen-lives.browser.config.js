import { defineConfig } from '@playwright/test';
import { join } from 'node:path';
import { createBrowserEnvironment } from './support/browser-environment.js';

const repository = process.cwd();
const app = createBrowserEnvironment({ name: 'citizen-lives', portEnv: 'HBL_CITIZEN_LIVES_BROWSER_PORT' });
export default defineConfig({
  globalSetup: './support/browser-global-setup.js',
  metadata: { browserEnvironments: [app.descriptor] },
  testDir: './e2e',
  testMatch: 'citizen-lives.e2e.js',
  outputDir: join(repository, 'test-results/citizen-lives'),
  reporter: [
    ['list'],
    ['html', { outputFolder: join(repository, 'playwright-report/citizen-lives'), open: 'never' }],
  ],
  workers: 1,
  timeout: 120000,
  expect: { timeout: 30000 },
  use: { baseURL: app.baseURL, browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: {
    command: 'bun --no-env-file run server.js', cwd: repository,
    url: app.baseURL + '/api/health', reuseExistingServer: false,
    timeout: 60000, env: app.serverEnv,
  },
});
