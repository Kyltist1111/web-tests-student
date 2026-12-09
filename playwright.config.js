import { defineConfig, devices } from '@playwright/test';
import { assertTestboardOrigin } from './configs/environment.js';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  // До двух 30-секундных POST подготовки плюс переходы и UI-проверки.
  timeout: 120_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: assertTestboardOrigin(),
    serviceWorkers: 'block',
    // Полный trace сохраняет секреты в параметрах и сетевых данных.
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
