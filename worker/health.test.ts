// Unit tests of the waitlist watchdog (worker/health.ts): the Cron Trigger's Brevo check, the stored state in
// WaitlistGuard and GET /api/status (`npm test`). Brevo is mocked, the Durable Object runs in memory.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { admit, HEALTH_KEY, storeHealth, WaitlistGuard, type GuardStorage, type Health } from './guard.ts';
import { BREVO_ACCOUNT_URL, checkBrevo, handleStatus, STALE_AFTER_MS, statusView } from './health.ts';
import worker from './index.ts';
import type { GuardNamespace, WaitlistEnv } from './waitlist.ts';

const NOW = Date.UTC(2026, 11, 12, 6);
const KEY = 'test-key-123';

/** In-memory GuardStorage. */
function memoryStorage(): GuardStorage & { map: Map<string, unknown> } {
  const map = new Map<string, unknown>();
  return {
    map,
    get: async <T>(key: string) => structuredClone(map.get(key)) as T | undefined,
    put: async (entries) => {
      for (const [k, v] of Object.entries(entries)) map.set(k, structuredClone(v));
    },
    deleteAll: async () => map.clear(),
  };
}

/** A WAITLIST_GUARD namespace backed by one real WaitlistGuard with in-memory storage. */
function realGuard() {
  const storage = memoryStorage();
  const guard = new WaitlistGuard({ storage, blockConcurrencyWhile: (fn) => fn() });
  const namespace: GuardNamespace = {
    idFromName: (name) => name,
    get: () => ({ fetch: (input, init) => guard.fetch(new Request(input, init)) }),
  };
  return { storage, namespace };
}

function env(extra: Partial<WaitlistEnv> = {}): WaitlistEnv {
  return { BREVO_API_KEY: KEY, BREVO_LIST_ID: '3', BREVO_DOI_TEMPLATE_ID: '1', ...extra };
}

type Call = { url: string; init: RequestInit };
function brevo(answer: () => Response) {
  const calls: Call[] = [];
  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), init: init ?? {} });
    return answer();
  }) as typeof fetch;
  return { calls, fetcher };
}

/** Collects console.warn lines, so a test can check that no key or address is logged. */
async function quietly<T>(fn: () => Promise<T>): Promise<{ value: T; logs: string[] }> {
  const logs: string[] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => void logs.push(args.join(' '));
  try {
    return { value: await fn(), logs };
  } finally {
    console.warn = original;
  }
}

describe('Cron Trigger: checkBrevo', () => {
  test('ok: one GET /v3/account with the key and a timeout, stored as ok', async () => {
    const { storage, namespace } = realGuard();
    const { calls, fetcher } = brevo(() => Response.json({ email: 'account@example.ch' }));
    const health = await checkBrevo(env({ WAITLIST_GUARD: namespace }), fetcher, NOW);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, BREVO_ACCOUNT_URL);
    assert.equal(calls[0].init.method, 'GET');
    assert.equal((calls[0].init.headers as Record<string, string>)['api-key'], KEY);
    assert.ok(calls[0].init.signal, 'request has a timeout signal');
    const expected: Health = { status: 'ok', checkedAt: new Date(NOW).toISOString(), httpStatus: 200, source: 'cron' };
    assert.deepEqual(health, expected);
    assert.deepEqual(storage.map.get(HEALTH_KEY), expected);
    // Nothing of Brevo's answer (the account data) is kept
    assert.ok(!JSON.stringify([...storage.map]).includes('account@'));
  });

  test('401 and 403: auth_failed with the HTTP status; the log names the status, never the key', async () => {
    for (const status of [401, 403]) {
      const { storage, namespace } = realGuard();
      const { value, logs } = await quietly(() =>
        checkBrevo(env({ WAITLIST_GUARD: namespace }), brevo(() => Response.json({ code: 'unauthorized' }, { status })).fetcher, NOW),
      );
      assert.equal(value.status, 'auth_failed');
      assert.equal((storage.map.get(HEALTH_KEY) as Health).httpStatus, status);
      assert.equal(logs.length, 1);
      assert.ok(!logs.some((line) => line.includes(KEY)));
    }
  });

  test('other status, timeout or network error: error', async () => {
    const answers: (() => Response)[] = [
      () => new Response('oops', { status: 500 }),
      () => new Response(null, { status: 429 }),
      () => {
        throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
      },
      () => {
        throw new TypeError('fetch failed');
      },
    ];
    for (const answer of answers) {
      const { storage, namespace } = realGuard();
      const { value } = await quietly(() => checkBrevo(env({ WAITLIST_GUARD: namespace }), brevo(answer).fetcher, NOW));
      assert.equal(value.status, 'error');
      assert.equal((storage.map.get(HEALTH_KEY) as Health).status, 'error');
    }
    const { value } = await quietly(() =>
      checkBrevo(env(), brevo(() => {
        throw new DOMException('timeout', 'TimeoutError');
      }).fetcher, NOW),
    );
    assert.equal(value.httpStatus, null);
  });

  test('without the secret (or the IDs): not_configured, Brevo is not called', async () => {
    for (const extra of [{ BREVO_API_KEY: '' }, { BREVO_API_KEY: undefined }, { BREVO_LIST_ID: '' }]) {
      const { storage, namespace } = realGuard();
      const { calls, fetcher } = brevo(() => new Response('{}'));
      const { value } = await quietly(() => checkBrevo(env({ ...extra, WAITLIST_GUARD: namespace }), fetcher, NOW));
      assert.equal(value.status, 'not_configured');
      assert.equal(calls.length, 0);
      assert.equal((storage.map.get(HEALTH_KEY) as Health).status, 'not_configured');
    }
  });

  test('scheduled() hands the check to waitUntil', async () => {
    const { storage, namespace } = realGuard();
    const pending: Promise<unknown>[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = brevo(() => new Response('{}', { status: 200 })).fetcher;
    try {
      await worker.scheduled(
        { cron: '0 */6 * * *', scheduledTime: NOW },
        { ...env({ WAITLIST_GUARD: namespace }), ASSETS: { fetch: async () => new Response('') } },
        { waitUntil: (promise) => void pending.push(promise) },
      );
      await Promise.all(pending);
    } finally {
      globalThis.fetch = originalFetch;
    }
    assert.equal(pending.length, 1);
    assert.equal((storage.map.get(HEALTH_KEY) as Health).status, 'ok');
  });
});

describe('WaitlistGuard: watchdog state', () => {
  const at = (ms: number) => new Date(ms).toISOString();
  const cron = (status: Health['status'], ms = NOW): Health => ({ status, checkedAt: at(ms), httpStatus: 200, source: 'cron' });
  const signup = (status: Health['status'], ms = NOW): Health => ({ status, checkedAt: at(ms), httpStatus: 201, source: 'signup' });

  test('the daily reset keeps the watchdog state', async () => {
    const storage = memoryStorage();
    await storeHealth(storage, cron('ok'));
    await admit(storage, 'a'.repeat(64), NOW, 10, 2);
    await admit(storage, 'a'.repeat(64), NOW + 24 * 3600_000, 10, 2);
    assert.deepEqual(storage.map.get(HEALTH_KEY), cron('ok'));
    assert.equal(storage.map.size, 3);
  });

  test('a sign-up writes only when it changes the status; the cron always writes', async () => {
    const storage = memoryStorage();
    assert.equal(await storeHealth(storage, cron('ok')), true);
    assert.equal(await storeHealth(storage, signup('ok', NOW + 1000)), false);
    assert.equal((storage.map.get(HEALTH_KEY) as Health).checkedAt, at(NOW));
    assert.equal(await storeHealth(storage, signup('auth_failed', NOW + 2000)), true);
    assert.equal(await storeHealth(storage, signup('auth_failed', NOW + 3000)), false);
    assert.equal(await storeHealth(storage, signup('ok', NOW + 4000)), true);
    assert.equal(await storeHealth(storage, cron('ok', NOW + 5000)), true);
    assert.equal((storage.map.get(HEALTH_KEY) as Health).checkedAt, at(NOW + 5000));
  });

  test('fetch(): GET /health reads, POST /health validates', async () => {
    const { namespace } = realGuard();
    const stub = namespace.get(namespace.idFromName('global'));
    assert.deepEqual(await (await stub.fetch('https://guard/health', { method: 'GET' })).json(), { health: null });
    const write = (body: unknown) => stub.fetch('https://guard/health', { method: 'POST', body: JSON.stringify(body) });
    assert.equal((await write({ status: 'broken', checkedAt: at(NOW), httpStatus: null, source: 'cron' })).status, 400);
    assert.equal((await write({ status: 'ok', checkedAt: 'gestern', httpStatus: null, source: 'cron' })).status, 400);
    assert.equal((await write({ status: 'ok', checkedAt: at(NOW), httpStatus: 200, source: 'visitor' })).status, 400);
    assert.equal((await write(cron('ok'))).status, 200);
    assert.deepEqual(await (await stub.fetch('https://guard/health', { method: 'GET' })).json(), { health: cron('ok') });
  });
});

describe('GET /api/status', () => {
  const request = (method = 'GET', path = '/api/status') => new Request(`https://sponsuno.ch${path}`, { method });
  const at = (ms: number) => new Date(ms).toISOString();

  async function statusWith(stored: Health | null, now = NOW, method = 'GET') {
    const { storage, namespace } = realGuard();
    if (stored) storage.map.set(HEALTH_KEY, stored);
    return handleStatus(request(method), env({ WAITLIST_GUARD: namespace }), now);
  }

  test('ok → 200 with ok true, no-store', async () => {
    const res = await statusWith({ status: 'ok', checkedAt: at(NOW - 3600_000), httpStatus: 200, source: 'cron' });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, brevo: 'ok', checkedAt: at(NOW - 3600_000) });
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    assert.match(res.headers.get('Content-Type') ?? '', /application\/json/);
  });

  test('auth_failed, error, not_configured → 503 with the stored state', async () => {
    for (const status of ['auth_failed', 'error', 'not_configured'] as const) {
      const res = await statusWith({ status, checkedAt: at(NOW), httpStatus: null, source: 'cron' });
      assert.equal(res.status, 503, status);
      assert.deepEqual(await res.json(), { ok: false, brevo: status, checkedAt: at(NOW) });
    }
  });

  test('no check yet → 200 with ok false and brevo unknown (a fresh deploy stays green)', async () => {
    const res = await statusWith(null);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: false, brevo: 'unknown', checkedAt: null });
  });

  test('an ok older than two missed cron runs → 503 unknown (the watchdog stopped)', async () => {
    const old = at(NOW - STALE_AFTER_MS - 1);
    const res = await statusWith({ status: 'ok', checkedAt: old, httpStatus: 200, source: 'cron' });
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false, brevo: 'unknown', checkedAt: old });
    // A stale failure stays a failure
    assert.equal(statusView({ status: 'auth_failed', checkedAt: old, httpStatus: 401, source: 'signup' }, NOW).body.brevo, 'auth_failed');
  });

  test('guard unreachable → 503 unknown', async () => {
    const namespace: GuardNamespace = {
      idFromName: (name) => name,
      get: () => ({
        fetch: async () => {
          throw new Error('guard down');
        },
      }),
    };
    const res = await handleStatus(request(), env({ WAITLIST_GUARD: namespace }), NOW);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false, brevo: 'unknown', checkedAt: null });
  });

  test('HEAD gives the status without a body; other methods 405', async () => {
    const head = await statusWith({ status: 'auth_failed', checkedAt: at(NOW), httpStatus: 401, source: 'cron' }, NOW, 'HEAD');
    assert.equal(head.status, 503);
    assert.equal(await head.text(), '');
    const post = await statusWith(null, NOW, 'POST');
    assert.equal(post.status, 405);
    assert.equal(post.headers.get('Allow'), 'GET, HEAD');
  });

  test('reads only: never calls Brevo, never writes', async () => {
    const { storage, namespace } = realGuard();
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw new Error('Brevo must not be called');
    }) as typeof fetch;
    try {
      const routed = await worker.fetch(request('GET', '/api/status/'), { ...env({ WAITLIST_GUARD: namespace }), ASSETS: { fetch: async () => new Response('') } });
      assert.equal(routed.status, 200);
    } finally {
      globalThis.fetch = originalFetch;
    }
    assert.equal(storage.map.size, 0);
  });

  test('end to end: a sign-up answered 401 turns the status red without a Brevo check', async () => {
    const { namespace } = realGuard();
    const { handleWaitlist } = await import('./waitlist.ts');
    const allow = { limit: async () => ({ success: true }) };
    const signUpEnv = env({ WAITLIST_GUARD: namespace, WAITLIST_IP_LIMIT: allow, WAITLIST_EMAIL_LIMIT: allow });
    const req = new Request('https://sponsuno.ch/api/warteliste', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://sponsuno.ch' },
      body: JSON.stringify({ email: 'name@beispiel.ch', rolle: 'sponsor', website: '' }),
    });
    const { value: res } = await quietly(() =>
      handleWaitlist(req, signUpEnv, brevo(() => Response.json({ code: 'unauthorized' }, { status: 401 })).fetcher),
    );
    assert.equal(res.status, 502);
    const status = await handleStatus(request(), signUpEnv);
    assert.equal(status.status, 503);
    assert.equal(((await status.json()) as { brevo: string }).brevo, 'auth_failed');
  });
});
