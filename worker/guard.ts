// Durable Object `WaitlistGuard` (wrangler.jsonc → durable_objects, migrations): one instance for the whole site (name
// "global"), so its limits hold across every Cloudflare location and for a whole day. The Rate Limiting bindings only
// count per location and per minute; a script with many addresses or one victim's address gets past them.
//
// - DAILY_CAP: at most this many double opt-in requests to Brevo per UTC day. Above it the route answers 503
//   not_configured and the form switches to its e-mail route, so the Brevo quota and the sender's reputation are safe.
// - PER_ADDRESS_PER_DAY: at most this many confirmation e-mails to one address per UTC day. More get the same silent
//   success as a known address, so nobody can flood an inbox and nothing reveals the limit.
//
// Privacy: no e-mail address is stored. The Worker sends the SHA-256 of the lowercased address; the guard hashes it
// again with a random salt of the day and keeps only that and a counter. At the first request of a new UTC day it
// deletes everything (including the salt), so no entry lives longer than about a day.
//
// Watchdog (worker/health.ts): the key `health` holds the last known state of the Brevo connection (status, time,
// Brevo's HTTP status, source). It contains no personal data and survives the daily reset.
//
// Plain, erasable TypeScript only (no `cloudflare:workers` import): `npm test` runs it in Node with type stripping. A class
// that does not extend DurableObject is a valid Durable Object with a fetch() handler.

/** Brevo's free plan sends 300 e-mails per day (team/warteliste-setup.md, step 1), and every confirmed sign-up costs
    two (confirmation and welcome e-mail). 140 leaves room for both plus a few mails sent by hand. */
export const DAILY_CAP = 140;
export const PER_ADDRESS_PER_DAY = 2;

export type Verdict = 'ok' | 'daily_cap' | 'address_limit';

/** The part of Durable Object storage the guard uses (DurableObjectStorage in production, a Map in tests). */
export interface GuardStorage {
  get<T>(key: string): Promise<T | undefined>;
  put(entries: Record<string, unknown>): Promise<void>;
  deleteAll(): Promise<void>;
}

/** Storage key of the watchdog state; kept by the daily reset in admit(). */
export const HEALTH_KEY = 'health';
export const HEALTH_STATUSES = ['ok', 'auth_failed', 'error', 'not_configured'] as const;
export type HealthStatus = (typeof HEALTH_STATUSES)[number];

/** One observation of the Brevo connection: by the Cron Trigger or by a real sign-up. */
export interface Health {
  status: HealthStatus;
  /** ISO time of the observation */
  checkedAt: string;
  /** Brevo's HTTP status; null without an answer (timeout, not configured) */
  httpStatus: number | null;
  source: 'cron' | 'signup';
}

function isHealth(value: unknown): value is Health {
  if (!value || typeof value !== 'object') return false;
  const h = value as Record<string, unknown>;
  return (
    (HEALTH_STATUSES as readonly string[]).includes(h.status as string) &&
    typeof h.checkedAt === 'string' &&
    !Number.isNaN(Date.parse(h.checkedAt)) &&
    (h.httpStatus === null || (typeof h.httpStatus === 'number' && Number.isInteger(h.httpStatus))) &&
    (h.source === 'cron' || h.source === 'signup')
  );
}

/**
 * Stores an observation. The cron's always replaces the stored one (its time shows the watchdog runs). A sign-up's only
 * when it changes the status (a 401 after an ok, or the first success after a failure), and with its time cut to the
 * full hour (waitlist.ts): routine sign-ups write nothing, so the public time never tells how often people sign up,
 * and a change of status tells the hour at most.
 */
export async function storeHealth(storage: GuardStorage, health: Health): Promise<boolean> {
  if (health.source === 'signup') {
    const stored = await storage.get<Health>(HEALTH_KEY);
    if (stored?.status === health.status) return false;
  }
  await storage.put({ [HEALTH_KEY]: health });
  return true;
}

interface DayState {
  day: string;
  salt: string;
  count: number;
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(bytes: number): string {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Counts one request for `addressHash` (hex SHA-256 of the lowercased address) unless a limit is reached. */
export async function admit(
  storage: GuardStorage,
  addressHash: string,
  now: number,
  cap: number = DAILY_CAP,
  perAddress: number = PER_ADDRESS_PER_DAY,
): Promise<Verdict> {
  const day = new Date(now).toISOString().slice(0, 10);
  let state = await storage.get<DayState>('day');
  if (!state || state.day !== day) {
    // The watchdog state is no daily data: put it back after the reset
    const health = await storage.get<Health>(HEALTH_KEY);
    await storage.deleteAll();
    state = { day, salt: randomHex(16), count: 0 };
    await storage.put(health ? { day: state, [HEALTH_KEY]: health } : { day: state });
  }
  if (state.count >= cap) return 'daily_cap';
  const key = `a:${await sha256(`${state.salt}:${addressHash}`)}`;
  const sent = (await storage.get<number>(key)) ?? 0;
  if (sent >= perAddress) return 'address_limit';
  await storage.put({ day: { ...state, count: state.count + 1 }, [key]: sent + 1 });
  return 'ok';
}

/** Minimal shape of DurableObjectState. */
interface GuardState {
  storage: GuardStorage;
  blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>;
}

export class WaitlistGuard {
  private readonly state: GuardState;

  constructor(state: GuardState) {
    this.state = state;
  }

  /**
   * POST /admit { hash } → { verdict }. Requests run one after another, so two sign-ups never read the same count.
   * GET /health → { health } (null before the first observation); POST /health <Health> → { stored }.
   */
  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname === '/health') {
      if (request.method === 'GET') return Response.json({ health: (await this.state.storage.get<Health>(HEALTH_KEY)) ?? null });
      const health: unknown = await request.json().catch(() => null);
      if (request.method !== 'POST' || !isHealth(health)) return new Response(null, { status: 400 });
      const stored = await this.state.blockConcurrencyWhile(() => storeHealth(this.state.storage, health));
      return Response.json({ stored });
    }
    const data: unknown = await request.json().catch(() => null);
    const hash = data && typeof data === 'object' ? (data as { hash?: unknown }).hash : undefined;
    if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash)) return new Response(null, { status: 400 });
    const verdict = await this.state.blockConcurrencyWhile(() => admit(this.state.storage, hash, Date.now()));
    return Response.json({ verdict });
  }
}
