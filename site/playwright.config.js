import { defineConfig } from '@playwright/test';

const localUrl = 'http://127.0.0.1:4175';
const smokeUrl = process.env.SMOKE_BASE_URL;

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  reporter: 'list',
  use: { browserName: 'chromium' },
  projects: [
    { name: 'local', testMatch: '**/diary.spec.js', use: { baseURL: localUrl } },
    { name: 'smoke', testMatch: '**/smoke.spec.js', use: { baseURL: smokeUrl } },
  ],
  webServer: smokeUrl ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort',
    url: localUrl,
    reuseExistingServer: false,
    env: {
      VITE_SUPABASE_URL: 'https://career-diary-test.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'local-browser-test-key',
    },
  },
});
