// Worker `sponsuno` (wrangler.jsonc → main). Static assets in dist/ are served by Cloudflare without running this script;
// `assets.run_worker_first: ["/api/*"]` sends only /api/* here, so the pages stay pure assets (no Worker invocation,
// no added latency). AGENTS.md → Architecture, team/warteliste-setup.md, docs/betrieb-warteliste.md.
import { checkBrevo, handleStatus } from './health.ts';
import { handleWaitlist, json, type WaitlistEnv } from './waitlist.ts';

// Durable Object class of the binding WAITLIST_GUARD (wrangler.jsonc): must be exported from the main module
export { WaitlistGuard } from './guard.ts';

interface Env extends WaitlistEnv {
  /** Static assets binding (wrangler.jsonc → assets.binding) */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** Minimal shapes of ScheduledController and ExecutionContext. */
interface ScheduledEvent {
  cron: string;
  scheduledTime: number;
}
interface Context {
  waitUntil(promise: Promise<unknown>): void;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/warteliste' || pathname === '/api/warteliste/') return handleWaitlist(request, env);
    if (pathname === '/api/status' || pathname === '/api/status/') return handleStatus(request, env);
    if (pathname === '/api' || pathname.startsWith('/api/')) return json(404, { ok: false, reason: 'not_found' });
    // Not reached with run_worker_first limited to /api/*; kept so a config change cannot break the site
    return env.ASSETS.fetch(request);
  },

  // Cron Trigger (wrangler.jsonc → triggers.crons; production only, Cloudflare runs no crons for PR previews): the
  // watchdog's check of the Brevo key (worker/health.ts)
  async scheduled(_event: ScheduledEvent, env: Env, ctx: Context): Promise<void> {
    ctx.waitUntil(
      checkBrevo(env).then(
        () => undefined,
        () => console.warn('watchdog: guard unreachable'),
      ),
    );
  },
};
