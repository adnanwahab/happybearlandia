import { defineConfig } from '@playwright/test';
import { join } from 'node:path';
import { createBrowserEnvironment } from './support/browser-environment.js';
import { nativeChromiumLaunchOptions } from './support/native-chromium.js';

const { baseURL, serverEnv, descriptor } = createBrowserEnvironment({ name: 'parallel-primitives', portEnv: 'HBL_PARALLEL_BROWSER_PORT' });

export default defineConfig({
  globalSetup: './support/browser-global-setup.js',
  metadata: { browserEnvironments: [descriptor] },
  testDir: './e2e',
  testMatch: 'parallel-primitives.browser.js',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  outputDir: join(process.cwd(), 'test-results/parallel-primitives'),
  reporter: [['list']],
  use: { baseURL, channel: 'chromium', trace: 'retain-on-failure', launchOptions: nativeChromiumLaunchOptions() },
  webServer: {
    command: 'bun --no-env-file run server.js',
    cwd: process.cwd(),
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: serverEnv,
  },
});
