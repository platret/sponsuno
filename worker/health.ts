// Watchdog of the waitlist route (docs/betrieb-warteliste.md). Brevo locks an API key to the IP addresses it learns in
// its first 30 days (Settings → Security → Authorized IPs); a Worker has no fixed outgoing IP, so the sign-ups may start
// failing with 401 one day, and with Workers observability off nobody would see it. Three parts:
//
// - checkBrevo(): run by the Cron Trigger (wrangler.jsonc → triggers.crons, production only: Cloudflare runs no crons
//   for PR previews). One GET /v3/account with the key; costs no e-mail and touches no contact.
// - The waitlist route (waitlist.ts) reports what its own Brevo call showed: auth_failed on 401/403, ok on success.
// - GET /api/status (handleStatus): reads the stored state for an uptime monitor. It never calls Brevo, so it cannot
//   be used to burn the Brevo quota, and it stores nothing about the visitor.
//
// The state lives in the Durable Object WaitlistGuard (guard.ts) under the key `health`, which the daily reset keeps.
// It holds no personal data: status, time and Brevo's HTTP status only. The API key is never logged or returned.
//
// Plain, erasable TypeScript only: `npm test` runs it in Node with type stripping.

import { HEALTH_STATUSES, type Health, type HealthStatus } from './guard.ts';
import { brevoConfig, BREVO_TIMEOUT_MS, JSON_HEADERS, json, type GuardNamespace, type WaitlistEnv } from './waitlist.ts';

export const BREVO_ACCOUNT_URL = 'https://api.brevo.com/v3/account';
/** Matches triggers.crons in wrangler.jsonc ("0 *\/6 * * *"). */
export const CHECK_INTERVAL_MS = 6 * 3600_000;
/** A stored `ok` older than this (two missed cron runs plus a margin) means the watchdog itself has stopped. */
export const STALE_AFTER_MS = 2 * CHECK_INTERVAL_MS + 3600_000;

export type PublicBrevo = HealthStatus | 'unknown';

/** Brevo's answer to an authenticated call → stored status. */
export function statusFromHttp(httpStatus: number): HealthStatus {
  if (httpStatus >= 200 && httpStatus < 300) return 'ok';
  if (httpStatus === 401 || httpStatus === 403) return 'auth_failed';
  return 'error';
}

/** One authenticated call to Brevo that sends nothing and changes nothing. */
export async function probeBrevo(env: WaitlistEnv, fetcher: typeof fetch, now: number = Date.now()): Promise<Health> {
  const checkedAt = new Date(now).toISOString();
  // Same test as the waitlist route: without the secret or the IDs, sign-ups answer not_configured
  const config = brevoConfig(env);
  if (!config) return { status: 'not_configured', checkedAt, httpStatus: null, source: 'cron' };
  try {
    const res = await fetcher(BREVO_ACCOUNT_URL, {
      method: 'GET',
      headers: { 'api-key': config.apiKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
    });
    await res.body?.cancel();
    return { status: statusFromHttp(res.status), checkedAt, httpStatus: res.status, source: 'cron' };
  } catch {
    // Timeout or network error
    return { status: 'error', checkedAt, httpStatus: null, source: 'cron' };
  }
}

const guardStub = (guard: GuardNamespace) => guard.get(guard.idFromName('global'));

/** Stores an observation. A `signup` observation is written only when it changes the stored status (see guard.ts). */
export async function recordHealth(guard: GuardNamespace, health: Health): Promise<void> {
  const res = await guardStub(guard).fetch('https://guard/health', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(health),
  });
  await res.body?.cancel();
}

/** The stored observation; null before the first one. Throws when the guard cannot be asked. */
export async function readHealth(guard: GuardNamespace): Promise<Health | null> {
  const res = await guardStub(guard).fetch('https://guard/health', { method: 'GET' });
  if (!res.ok) throw new Error(`guard answered ${res.status}`);
  const data = (await res.json()) as { health?: unknown };
  const health = data.health as Health | null | undefined;
  if (!health) return null;
  if (!(HEALTH_STATUSES as readonly string[]).includes(health.status) || typeof health.checkedAt !== 'string') {
    throw new Error('guard answered an unknown shape');
  }
  return health;
}

/** Cron Trigger: probe Brevo and store the result. Status only in the log line, never the key. */
export async function checkBrevo(env: WaitlistEnv, fetcher: typeof fetch = fetch, now: number = Date.now()): Promise<Health> {
  const health = await probeBrevo(env, fetcher, now);
  if (health.status !== 'ok') console.warn(`watchdog: Brevo ${health.status}${health.httpStatus ? ` (${health.httpStatus})` : ''}`);
  if (env.WAITLIST_GUARD) await recordHealth(env.WAITLIST_GUARD, health);
  return health;
}

export interface StatusBody {
  ok: boolean;
  brevo: PublicBrevo;
  checkedAt: string | null;
}

/**
 * The public view of the stored state, and the HTTP status an uptime monitor reacts to:
 * - ok, checked within STALE_AFTER_MS → 200 { ok: true }
 * - no observation yet (fresh deploy before the first cron run, a PR preview) → 200 { ok: false, brevo: 'unknown' }:
 *   nothing is known to be broken, so a monitor stays green
 * - ok but older than STALE_AFTER_MS → 503 { ok: false, brevo: 'unknown', checkedAt: <old time> }: the cron stopped
 * - auth_failed, error, not_configured → 503, however old
 */
export function statusView(health: Health | null, now: number): { status: number; body: StatusBody } {
  if (!health) return { status: 200, body: { ok: false, brevo: 'unknown', checkedAt: null } };
  const age = now - Date.parse(health.checkedAt);
  if (health.status === 'ok') {
    if (Number.isFinite(age) && age <= STALE_AFTER_MS) return { status: 200, body: { ok: true, brevo: 'ok', checkedAt: health.checkedAt } };
    return { status: 503, body: { ok: false, brevo: 'unknown', checkedAt: health.checkedAt } };
  }
  return { status: 503, body: { ok: false, brevo: health.status, checkedAt: health.checkedAt } };
}

/** GET /api/status (HEAD too, for monitors that only look at the status code). */
export async function handleStatus(request: Request, env: WaitlistEnv, now: number = Date.now()): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json(405, { ok: false, reason: 'method_not_allowed' }, { Allow: 'GET, HEAD' });
  }
  let view: { status: number; body: StatusBody };
  if (!env.WAITLIST_GUARD) {
    view = statusView(null, now);
  } else {
    try {
      view = statusView(await readHealth(env.WAITLIST_GUARD), now);
    } catch {
      // The guard cannot be asked: sign-ups would fail too (they ask it first), so red
      view = { status: 503, body: { ok: false, brevo: 'unknown', checkedAt: null } };
    }
  }
  const text = request.method === 'HEAD' ? null : JSON.stringify(view.body);
  return new Response(text, { status: view.status, headers: JSON_HEADERS });
}
