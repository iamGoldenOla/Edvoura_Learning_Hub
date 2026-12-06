import { defineConfig } from '@playwright/test';

const LOCAL_SUPABASE_URL =
  process.env.LOCAL_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:15421';
const LOCAL_ANON_KEY =
  process.env.LOCAL_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const LOCAL_SERVICE_KEY =
  process.env.LOCAL_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!LOCAL_ANON_KEY || !LOCAL_SERVICE_KEY) {
  throw new Error(
    'Set LOCAL_SUPABASE_ANON_KEY and LOCAL_SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY) in the environment before running local Playwright tests.',
  );
}

Object.assign(process.env, {
  NEXT_PUBLIC_SUPABASE_URL: LOCAL_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: LOCAL_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: LOCAL_SERVICE_KEY,
  NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3005',
  NEXT_PUBLIC_APP_URL: 'http://127.0.0.1:3005',
  PAYSTACK_WEBHOOK_SECRET: 'local-test-paystack-secret',
  ADMIN_BOOTSTRAP_TOKEN: 'local-test-admin-bootstrap',
  SUPER_ADMIN_BOOTSTRAP_TOKEN: 'local-test-superadmin-bootstrap',
  RESEND_API_KEY: 're_local_test_key',
  RESEND_API_URL: 'http://127.0.0.1:15499/emails',
  LOCAL_E2E_RUN_ID: process.env.LOCAL_E2E_RUN_ID || String(Date.now()),
});

export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.local\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL: 'http://127.0.0.1:3005',
    channel: 'chrome',
    headless: true,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node node_modules/next/dist/bin/next start -p 3005 -H 127.0.0.1',
    url: 'http://127.0.0.1:3005/login',
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
    env: {
      NEXT_PUBLIC_SUPABASE_URL: LOCAL_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: LOCAL_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: LOCAL_SERVICE_KEY,
      NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3005',
      NEXT_PUBLIC_APP_URL: 'http://127.0.0.1:3005',
      PAYSTACK_WEBHOOK_SECRET: 'local-test-paystack-secret',
      ADMIN_BOOTSTRAP_TOKEN: 'local-test-admin-bootstrap',
      SUPER_ADMIN_BOOTSTRAP_TOKEN: 'local-test-superadmin-bootstrap',
      RESEND_API_KEY: 're_local_test_key',
      RESEND_API_URL: 'http://127.0.0.1:15499/emails',
    },
  },
});
