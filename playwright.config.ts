import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const path = new URL(process.env.SITE_URL || 'http://localhost:4321/').pathname.replace(
  /\/?$/,
  '/',
);
const baseURL = 'http://127.0.0.1:4379' + path;
export default defineConfig({
  testDir: './tests/browser',
  timeout: 45000,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL,
    channel:
      !process.env.CI && existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'node studio/server.mjs --fixture', url: 'http://127.0.0.1:4311' },
    {
      command: 'npm run preview -- --ignore-lock --host 127.0.0.1 --port 4379',
      url: baseURL,
      timeout: 30000,
    },
  ],
});
