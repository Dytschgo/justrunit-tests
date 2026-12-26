import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';

function targetOrigin() {
  try {
    const url = new URL(process.env.JRI_TEST_ORIGIN);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    const supportedProtocol = url.protocol === 'https:' || (loopback && url.protocol === 'http:');
    if (supportedProtocol && !url.username && !url.password &&
        url.pathname === '/' && !url.search && !url.hash) {
      return url.origin;
    }
  } catch {
    // The public workflow must never print the supplied URL.
  }
  throw new Error('Set JRI_TEST_ORIGIN to an HTTPS origin or a local HTTP origin.');
}

const origin = targetOrigin();

async function request(path) {
  return fetch(new URL(path, origin), { redirect: 'error', signal: AbortSignal.timeout(10_000) });
}

test('the deployed application is healthy', async () => {
  try {
    const response = await request('/api/health');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ok, true);
  } catch {
    throw new Error('The health endpoint did not return a successful health response.');
  }
});

test('an anonymous visitor has no session', async () => {
  try {
    const response = await request('/api/session');
    assert.equal(response.status, 401);
  } catch {
    throw new Error('The session endpoint did not return HTTP 401.');
  }
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`the sign-in screen is usable at ${viewport.width}px`, async () => {
    const timeout = 10_000;
    const browser = await chromium.launch({ timeout }).catch(() => {
      throw new Error('Chromium could not start.');
    });
    try {
      const page = await browser.newPage({ viewport });
      const response = await page.goto(origin, { waitUntil: 'domcontentloaded', timeout });
      assert.equal(response?.ok(), true);
      assert.equal(new URL(page.url()).origin, origin);
      await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor({ timeout });
      await page.getByLabel('Email address', { exact: true }).waitFor({ timeout });
      const password = page.getByLabel('Password', { exact: true });
      await password.waitFor({ timeout });
      assert.equal(await password.getAttribute('type', { timeout }), 'password');
      const submit = page.getByRole('button', { name: 'Sign in', exact: true });
      await submit.waitFor({ timeout });
      assert.equal(await submit.isEnabled({ timeout }), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    } catch {
      throw new Error('The sign-in screen could not be loaded or its controls failed validation.');
    } finally {
      await browser.close();
    }
  });
}
