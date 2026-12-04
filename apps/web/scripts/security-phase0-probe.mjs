import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

async function request(baseUrl, routePath, options = {}) {
  const res = await fetch(`${baseUrl}${routePath}`, options);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-json response
  }
  return { status: res.status, text, json };
}

async function runSuite(baseUrl, { testWebhookSecret = '', expectMissingSecret = false } = {}) {
  console.log(`[Phase 0 Probe] Target: ${baseUrl} (expectMissingSecret=${expectMissingSecret})`);

  // 1. delete-child-data must reject unauthenticated callers even with confirmationText
  const delRes = await request(baseUrl, '/api/compliance/delete-child-data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId: '00000000-0000-0000-0000-000000000001',
      confirmationText: 'DELETE_MY_CHILD_DATA',
    }),
  });
  assert.equal(delRes.status, 401, `Expected 401 on unauthenticated delete-child-data, got ${delRes.status}`);
  console.log('PASS: POST /api/compliance/delete-child-data unauthenticated -> 401');

  // 2. onboard-pupils must return 403 for GET, POST, and legacy ?secret=edvoura_pupils_2026
  const onboardGet = await request(baseUrl, '/api/admin/onboard-pupils');
  assert.equal(onboardGet.status, 403, `Expected 403 on GET onboard-pupils, got ${onboardGet.status}`);
  const onboardLegacy = await request(baseUrl, '/api/admin/onboard-pupils?secret=edvoura_pupils_2026', { method: 'POST' });
  assert.equal(onboardLegacy.status, 403, `Expected 403 on POST onboard-pupils with legacy secret, got ${onboardLegacy.status}`);
  console.log('PASS: GET/POST /api/admin/onboard-pupils -> 403');

  // 3. Paystack webhooks fail closed
  const webhookPayload = JSON.stringify({ event: 'unknown.probe', data: {} });
  for (const endpoint of ['/api/webhooks/paystack', '/api/billing/webhook/paystack']) {
    if (expectMissingSecret) {
      const missingRes = await request(baseUrl, endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-paystack-signature': 'deadbeef' },
        body: webhookPayload,
      });
      assert.equal(missingRes.status, 500, `Expected 500 when secret missing at ${endpoint}, got ${missingRes.status}`);
      console.log(`PASS: ${endpoint} missing secret -> 500 (fail closed)`);
    } else {
      const noSig = await request(baseUrl, endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: webhookPayload,
      });
      assert.equal(noSig.status, 401, `Expected 401 on missing signature at ${endpoint}, got ${noSig.status}`);

      const badSig = await request(baseUrl, endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-paystack-signature': '00'.repeat(64) },
        body: webhookPayload,
      });
      assert.equal(badSig.status, 401, `Expected 401 on invalid signature at ${endpoint}, got ${badSig.status}`);
      console.log(`PASS: ${endpoint} missing/invalid signature -> 401`);

      if (testWebhookSecret) {
        const validSig = crypto
          .createHmac('sha512', testWebhookSecret)
          .update(webhookPayload)
          .digest('hex');
        const goodRes = await request(baseUrl, endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-paystack-signature': validSig },
          body: webhookPayload,
        });
        assert.equal(goodRes.status, 200, `Expected 200 on valid signature at ${endpoint}, got ${goodRes.status}`);
        assert.equal(goodRes.json?.received, true);
        console.log(`PASS: ${endpoint} valid HMAC-SHA512 signature -> 200`);
      }
    }
  }
}

async function waitForReady(baseUrl, child) {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) {
      throw new Error(`Next dev exited early with code ${child.exitCode}`);
    }
    try {
      const res = await fetch(`${baseUrl}/api/admin/onboard-pupils`);
      if (res.status > 0) return;
    } catch {
      // keep polling until server listens
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Timed out waiting for Next dev server');
}

async function runWithSpawn(port, extraEnv, opts) {
  const nextBin = require.resolve('next/dist/bin/next');
  const appDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:59999',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'synthetic-anon-key-for-probe',
    SUPABASE_SERVICE_ROLE_KEY: 'synthetic-service-role-key-for-probe',
    ...extraEnv,
  };
  const child = spawn(process.execPath, [nextBin, 'start', '-p', String(port)], {
    cwd: appDir,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  child.stdout.on('data', (d) => { logs += d.toString(); });
  child.stderr.on('data', (d) => { logs += d.toString(); });

  try {
    const url = `http://127.0.0.1:${port}`;
    await waitForReady(url, child);
    await runSuite(url, opts);
  } catch (err) {
    console.error('Server output tail:\n', logs.slice(-1500));
    throw err;
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 500));
    if (child.exitCode === null) child.kill('SIGKILL');
  }
}

async function main() {
  if (process.argv.includes('--self-test')) {
    await runWithSpawn(3198, {
      PAYSTACK_WEBHOOK_SECRET: '',
      PAYSTACK_LIVE_SECRET_KEY_EDVOURA: '',
      PAYSTACK_SECRET_KEY: '',
    }, { expectMissingSecret: true });

    const syntheticSecret = `probe_hmac_${crypto.randomBytes(16).toString('hex')}`;
    await runWithSpawn(3199, {
      PAYSTACK_WEBHOOK_SECRET: syntheticSecret,
      PAYSTACK_LIVE_SECRET_KEY_EDVOURA: '',
      PAYSTACK_SECRET_KEY: '',
    }, { expectMissingSecret: false, testWebhookSecret: syntheticSecret });
  } else {
    const baseUrl = process.env.PROBE_BASE_URL || 'http://127.0.0.1:3199';
    await runSuite(baseUrl, {
      testWebhookSecret: process.env.PAYSTACK_TEST_PROBE_SECRET || '',
      expectMissingSecret: process.env.EXPECT_MISSING_WEBHOOK_SECRET === '1',
    });
  }
  console.log('[Phase 0 Probe] All assertions passed.');
}

main().catch((err) => {
  console.error('[Phase 0 Probe] FAILED:', err);
  process.exit(1);
});
