// Which landing page is shown: the one for firms, or the one for athletes and clubs. The answer to the opening question
// (Hero.tsx) lives in the address only (?fuer=firma | sport | verein), so it can be shared, a reload keeps it and the
// back button returns to the question; nothing is stored in the browser. index.html reads the same parameters before the
// first paint (html.asking / html.side-wait): keep both in step.
import type { Entry, Role, Side } from '../content';
import { ROLE_PARAM } from './links';

const SIDE_PARAM = 'fuer';
const VALUES: Record<Entry, string> = { sponsor: 'firma', athlete: 'sport', sportverein: 'verein' };
const ROLES: Role[] = ['sponsor', 'athlete', 'sportverein', 'kulturverein'];

export const sideOf = (role: Role): Side => (role === 'sponsor' ? 'sponsor' : 'seeker');
const entryOf = (role: Role): Entry => (role === 'kulturverein' ? 'sportverein' : role);

/** The role the address asks for; null = ask the visitor. A link to a section or a waitlist role skips the question. */
export function roleFromUrl(): Role | null {
  const params = new URLSearchParams(window.location.search);
  const role = ROLES.find((r) => r === params.get(ROLE_PARAM))
    ?? ROLES.find((r) => r !== 'kulturverein' && VALUES[entryOf(r)] === params.get(SIDE_PARAM));
  return role ?? (window.location.hash.length > 1 ? 'sponsor' : null);
}

/** The current address with the given answer (null = the question); other parameters stay, the waitlist role goes. */
export function urlFor(role: Role | null): string {
  const params = new URLSearchParams(window.location.search);
  params.delete(ROLE_PARAM);
  if (role) params.set(SIDE_PARAM, VALUES[entryOf(role)]);
  else params.delete(SIDE_PARAM);
  const query = params.toString();
  return window.location.pathname + (query && `?${query}`);
}
