// Shape check of the state stored in localStorage (store.tsx → load()). A stored value from an older build, a broken
// write or a hand edit must never crash a view: anything that does not fit is dropped and the app starts from the seed.
// Checks every field the reducer and the views rely on (types, enum values the lookup tables are keyed by, arrays that
// are mapped) and every id a view resolves with "!" (the signed-in personas, the club and firm of each partnership,
// the firm of each draft). No dependency, no runtime imports: `node --test` runs test/validate.test.ts on this file
// without a build step (erasable TypeScript only).
import type { AppState } from '../data/types';

/** Written next to the state (`{ version, ...state }`). Values stored before 2026-12-12 have none and are still checked. */
export const STATE_VERSION = 2;

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const oneOf =
  <T extends string>(values: readonly T[]) =>
  (v: unknown): v is T =>
    typeof v === 'string' && (values as readonly string[]).includes(v);
const arrOf = <T>(v: unknown, item: (x: unknown) => boolean): v is T[] => Array.isArray(v) && v.every(item);
const strs = (v: unknown): v is string[] => arrOf<string>(v, isStr);
const optional = (v: unknown, check: (x: unknown) => boolean) => v === undefined || check(v);
/** Every listed key holds a string. */
const strFields = (o: Obj, keys: string[]) => keys.every((k) => isStr(o[k]));

const isRole = oneOf(['seeker', 'sponsor'] as const);
const isRegion = oneOf(['Winterthur', 'Zürich', 'Zürcher Oberland', 'Zürcher Unterland', 'Weinland', 'Thurgau', 'Schaffhausen', 'St. Gallen'] as const);
const isSupport = oneOf(['Geld', 'Material', 'Dienstleistung', 'Infrastruktur'] as const);
const isSeekerKind = oneOf(['verein', 'athlet', 'kultur'] as const);
const isTint = oneOf(['ink', 'amber', 'sky', 'oat'] as const);
const isStage = oneOf(['entwurf', 'angefragt', 'gespraech', 'vereinbart', 'aktiv', 'abgeschlossen', 'abgesagt'] as const);
const isParty = oneOf(['seeker', 'sponsor', 'ki', 'system'] as const);
const isTimelineKind = oneOf(['nachricht', 'status', 'leistung', 'notiz', 'ki'] as const);
const isDraftKind = oneOf(['anfrage', 'update', 'dank', 'verlaengerung', 'bericht'] as const);
const isDraftStatus = oneOf(['neu', 'bearbeitet', 'gesendet', 'verworfen'] as const);
const isTaskKind = oneOf(['leistung', 'antwort', 'profil', 'termin', 'entwurf'] as const);
const isAutonomy = oneOf(['vorschlagen', 'entwerfen', 'erledigen'] as const);
const isProofKind = oneOf(['foto', 'link', 'datei'] as const);

const isRange = (v: unknown) => isObj(v) && isNum(v.min) && isNum(v.max);
const isContact = (v: unknown) => isObj(v) && strFields(v, ['name', 'role']);

const isPackage = (v: unknown) =>
  isObj(v) && strFields(v, ['id', 'name', 'summary']) && isNum(v.priceChf) && strs(v.includes) && isNum(v.slots) && isNum(v.taken);

const isSeeker = (v: unknown) =>
  isObj(v) &&
  strFields(v, ['id', 'name', 'initials', 'discipline', 'town', 'tagline', 'about', 'audience', 'updatedAt']) &&
  isSeekerKind(v.kind) &&
  isTint(v.tint) &&
  isRegion(v.region) &&
  arrOf(v.needs, isSupport) &&
  isRange(v.budget) &&
  strs(v.preferredIndustries) &&
  strs(v.themes) &&
  arrOf(v.reach, (r) => isObj(r) && strFields(r, ['label', 'value'])) &&
  arrOf(v.packages, isPackage) &&
  isContact(v.contact) &&
  isNum(v.completeness);

const isSponsor = (v: unknown) =>
  isObj(v) &&
  strFields(v, ['id', 'name', 'initials', 'industry', 'town', 'employees', 'about', 'responseTime']) &&
  isTint(v.tint) &&
  isRegion(v.region) &&
  arrOf(v.offers, isSupport) &&
  isRange(v.budget) &&
  isNum(v.yearlyBudget) &&
  strs(v.goals) &&
  strs(v.interests) &&
  arrOf(v.supports, isSeekerKind) &&
  isContact(v.contact) &&
  isNum(v.activeCount) &&
  isBool(v.open);

const isDeliverable = (v: unknown) =>
  isObj(v) &&
  strFields(v, ['id', 'text', 'due']) &&
  isBool(v.done) &&
  optional(v.proof, (p) => isObj(p) && isProofKind(p.kind) && isStr(p.label));

const isTimelineItem = (v: unknown) => isObj(v) && strFields(v, ['id', 'at', 'text']) && isParty(v.by) && isTimelineKind(v.kind);

const isPartnership = (v: unknown) =>
  isObj(v) &&
  strFields(v, ['id', 'seekerId', 'sponsorId', 'title', 'start', 'end', 'nextStep', 'updatedAt']) &&
  isStage(v.stage) &&
  isSupport(v.support) &&
  isNum(v.valueChf) &&
  arrOf(v.deliverables, isDeliverable) &&
  arrOf(v.timeline, isTimelineItem);

const isDraft = (v: unknown) =>
  isObj(v) &&
  strFields(v, ['id', 'sponsorId', 'subject', 'body', 'reason', 'createdAt']) &&
  isDraftKind(v.kind) &&
  isDraftStatus(v.status) &&
  optional(v.partnershipId, isStr) &&
  strs(v.sources);

const isTask = (v: unknown) => isObj(v) && strFields(v, ['id', 'title', 'due', 'to']) && isTaskKind(v.kind) && isBool(v.done) && isRole(v.role);

const isAppointment = (v: unknown) =>
  isObj(v) &&
  strFields(v, ['id', 'at', 'title', 'place']) &&
  isRole(v.role) &&
  optional(v.partnershipId, isStr) &&
  optional(v.tentative, isBool);

const isNotification = (v: unknown) => isObj(v) && strFields(v, ['id', 'at', 'text', 'to']) && isBool(v.read) && isRole(v.role);

/**
 * The stored value as AppState, or null when it does not fit (the caller then drops it and starts from the seed).
 * Unknown extra keys are left out. Saved and hidden lists keep only ids that still exist (a stale id there breaks
 * nothing but a count).
 */
export function parseStoredState(raw: unknown): AppState | null {
  if (!isObj(raw)) return null;
  const o = raw;
  if (o.version !== undefined && o.version !== STATE_VERSION) return null;

  if (!(o.role === null || isRole(o.role))) return null;
  if (!isStr(o.seekerId) || !isStr(o.sponsorId) || !isAutonomy(o.autonomy)) return null;
  if (!arrOf(o.seekers, isSeeker) || !arrOf(o.sponsors, isSponsor)) return null;
  if (!arrOf(o.partnerships, isPartnership) || !arrOf(o.drafts, isDraft) || !arrOf(o.tasks, isTask)) return null;
  if (!arrOf(o.appointments, isAppointment) || !arrOf(o.notifications, isNotification)) return null;
  if (!strs(o.saved) || !strs(o.hidden) || !strs(o.sponsorSaved)) return null;

  const state = o as unknown as AppState;
  const seekerIds = new Set(state.seekers.map((x) => x.id));
  const sponsorIds = new Set(state.sponsors.map((x) => x.id));
  const partnershipIds = new Set(state.partnerships.map((x) => x.id));

  // References the views resolve without a fallback
  if (!seekerIds.has(state.seekerId) || !sponsorIds.has(state.sponsorId)) return null;
  if (!state.partnerships.every((p) => seekerIds.has(p.seekerId) && sponsorIds.has(p.sponsorId))) return null;
  if (!state.drafts.every((d) => sponsorIds.has(d.sponsorId) && (d.partnershipId === undefined || partnershipIds.has(d.partnershipId)))) return null;
  if (!state.appointments.every((a) => a.partnershipId === undefined || partnershipIds.has(a.partnershipId))) return null;

  return {
    role: state.role,
    seekerId: state.seekerId,
    sponsorId: state.sponsorId,
    seekers: state.seekers,
    sponsors: state.sponsors,
    partnerships: state.partnerships,
    drafts: state.drafts,
    tasks: state.tasks,
    appointments: state.appointments,
    notifications: state.notifications,
    saved: state.saved.filter((id) => sponsorIds.has(id)),
    hidden: state.hidden.filter((id) => sponsorIds.has(id)),
    sponsorSaved: state.sponsorSaved.filter((id) => seekerIds.has(id)),
    autonomy: state.autonomy,
  };
}
