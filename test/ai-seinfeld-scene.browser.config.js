import { defineConfig } from '@playwright/test';
import { join } from 'node:path';
import { createBrowserEnvironment } from './support/browser-environment.js';

const { baseURL, serverEnv, descriptor } = createBrowserEnvironment({ name: 'ai-seinfeld-scene', portEnv: 'HBL_AI_SEINFELD_PORT' });

export default defineConfig({
  globalSetup: './support/browser-global-setup.js',
  metadata: { browserEnvironments: [descriptor] },
  testDir: './e2e',
  testMatch: 'ai-seinfeld-scene.e2e.js',
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  outputDir: join(process.cwd(), 'test-results/ai-seinfeld-scene'),
  reporter: 'list',
  use: { baseURL, browserName: 'chromium', viewport: { width: 1440, height: 900 }, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: {
    command: 'bun --no-env-file run server.js',
    cwd: process.cwd(),
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 60000,
    env: serverEnv,
  },
});
