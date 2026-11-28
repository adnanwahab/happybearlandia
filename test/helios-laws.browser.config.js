import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createBrowserEnvironment } from './support/browser-environment.js';

const repository = fileURLToPath(new URL('..', import.meta.url));
const app = createBrowserEnvironment({ name: 'helios-laws', portEnv: 'HBL_HELIOS_LAWS_BROWSER_PORT' });
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: './e2e',
  testMatch: 'helios-laws.e2e.js',
  globalSetup: './support/browser-global-setup.js',
  metadata: { browserEnvironments: [app.descriptor] },
  outputDir: join(repository, 'test-results/helios-laws'),
  reporter: [
    ['list'],
    ['html', { outputFolder: join(repository, 'playwright-report/helios-laws'), open: 'never' }],
  ],
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: app.baseURL,
    browserName: 'chromium',
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
    acceptDownloads: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: {
    command: 'bun --no-env-file run server.js',
    cwd: repository,
    env: app.serverEnv,
    url: `${app.baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
