import { defineConfig } from '@playwright/test';

const LOCAL_SUPABASE_URL = 'http://127.0.0.1:15421';
const LOCAL_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const LOCAL_SERVICE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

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
