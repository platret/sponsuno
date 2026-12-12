// App state: one reducer over the sample data, kept in localStorage so the prototype remembers what a visitor did.
// Supabase replaces this later; the actions are named like the future API calls.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { seedState, TODAY } from '../data/seed';
import { dateShort } from './format';
import { parseStoredState, STATE_VERSION } from './validate';
import type {
  AppState,
  Appointment,
  Autonomy,
  Deliverable,
  Draft,
  Partnership,
  Role,
  Seeker,
  Sponsor,
  Stage,
  TimelineItem,
} from '../data/types';

// Everything the app keeps in localStorage. The website's Datenschutzerklärung (../src/content.ts → legal.datenschutz,
// section "app") names these keys: change both together.
/** The app state (this file). */
const KEY = 'sponsuno-app-v2';
/** The sample photo chosen per Instagram draft (components/KiDraft.tsx). */
export const KI_PHOTOS_KEY = 'sponsuno-ki-photos';
/** Whether the profile shows its sample photos (views/Profile.tsx). */
export const PROFILE_PHOTOS_KEY = 'sponsuno-prof-photos';

/** Drops the photo choices (part of "Beispieldaten zurücksetzen"). */
function clearExtras(): void {
  try {
    localStorage.removeItem(KI_PHOTOS_KEY);
    localStorage.removeItem(PROFILE_PHOTOS_KEY);
  } catch {
    /* storage blocked: nothing stored either */
  }
}

/** Drops everything the app stored, so the next load starts from the seed (error screen, broken stored value). */
export function clearStoredState(): void {
  clearExtras();
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: nothing stored either */
  }
}

export type Action =
  | { type: 'role'; role: Role | null }
  | { type: 'toggleSaved'; sponsorId: string }
  | { type: 'toggleHidden'; sponsorId: string }
  | { type: 'toggleSponsorSaved'; seekerId: string }
  | { type: 'stage'; id: string; stage: Stage; by: Role; note?: string }
  | { type: 'deliverable'; id: string; deliverableId: string; done: boolean; proof?: Deliverable['proof'] }
  | { type: 'message'; id: string; by: Role; text: string }
  | { type: 'createPartnership'; partnership: Partnership }
  | { type: 'addDraft'; draft: Draft }
  | { type: 'updateDraft'; id: string; subject: string; body: string }
  | { type: 'sendDraft'; id: string }
  | { type: 'discardDraft'; id: string }
  | { type: 'toggleTask'; id: string }
  | { type: 'addAppointment'; appointment: Appointment }
  | { type: 'readNotifications'; role: Role }
  | { type: 'readNotification'; id: string }
  | { type: 'clearNotifications'; role: Role }
  | { type: 'autonomy'; value: Autonomy }
  | { type: 'updateSeeker'; patch: Partial<Seeker> }
  | { type: 'updateSponsor'; patch: Partial<Sponsor> }
  | { type: 'reset' };

/** "Now" inside the prototype: TODAY at 08:xx, so new timeline items sort after the seed data. */
export function nowIso(): string {
  const d = new Date();
  return `${TODAY}T${String(8 + (d.getMinutes() % 10)).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

let seq = 0;
export function uid(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${(seq++).toString(36)}`;
}

function item(by: TimelineItem['by'], kind: TimelineItem['kind'], text: string): TimelineItem {
  return { id: uid('t'), at: nowIso(), by, kind, text };
}

export const STAGE_LABEL: Record<Stage, string> = {
  entwurf: 'Entwurf',
  angefragt: 'Angefragt',
  gespraech: 'Im Gespräch',
  vereinbart: 'Vereinbart',
  aktiv: 'Aktiv',
  abgeschlossen: 'Abgeschlossen',
  abgesagt: 'Abgesagt',
};

/** Board columns in order ("abgesagt" is listed separately). */
export const STAGES: Stage[] = ['entwurf', 'angefragt', 'gespraech', 'vereinbart', 'aktiv', 'abgeschlossen'];


/** After a counter-service is done: the next open one becomes the next step of an active partnership. */
function withNextStep(p: Partnership): Partnership {
  if (p.stage !== 'aktiv') return p;
  const next = p.deliverables.filter((d) => !d.done).sort((a, b) => a.due.localeCompare(b.due))[0];
  return { ...p, nextStep: next ? `Nächste Leistung: ${next.text} bis ${dateShort(next.due)}` : 'Alle Gegenleistungen erbracht' };
}

function patchPartnership(s: AppState, id: string, fn: (p: Partnership) => Partnership): AppState {
  return { ...s, partnerships: s.partnerships.map((p) => (p.id === id ? { ...fn(p), updatedAt: nowIso() } : p)) };
}

function baseReducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'role':
      return { ...s, role: a.role };
    case 'toggleSaved':
      return { ...s, saved: s.saved.includes(a.sponsorId) ? s.saved.filter((x) => x !== a.sponsorId) : [...s.saved, a.sponsorId] };
    case 'toggleHidden':
      return { ...s, hidden: s.hidden.includes(a.sponsorId) ? s.hidden.filter((x) => x !== a.sponsorId) : [...s.hidden, a.sponsorId] };
    case 'toggleSponsorSaved':
      return {
        ...s,
        sponsorSaved: s.sponsorSaved.includes(a.seekerId) ? s.sponsorSaved.filter((x) => x !== a.seekerId) : [...s.sponsorSaved, a.seekerId],
      };
    case 'stage':
      return patchPartnership(s, a.id, (p) => ({
        ...p,
        stage: a.stage,
        nextStep: a.note ?? p.nextStep,
        timeline: [...p.timeline, item(a.by, 'status', `Status: ${STAGE_LABEL[a.stage]}`)],
      }));
    case 'deliverable':
      return patchPartnership(s, a.id, (p) => {
        const d = p.deliverables.find((x) => x.id === a.deliverableId);
        return withNextStep({
          ...p,
          deliverables: p.deliverables.map((x) => (x.id === a.deliverableId ? { ...x, done: a.done, proof: a.done ? a.proof ?? x.proof : undefined } : x)),
          timeline: a.done && d ? [...p.timeline, item('seeker', 'leistung', `Leistung erbracht: ${d.text}${a.proof ? ', Nachweis angehängt' : ''}`)] : p.timeline,
        });
      });
    case 'message':
      return patchPartnership(s, a.id, (p) => ({ ...p, timeline: [...p.timeline, item(a.by, 'nachricht', a.text)] }));
    case 'createPartnership':
      return { ...s, partnerships: [a.partnership, ...s.partnerships] };
    case 'addDraft':
      return { ...s, drafts: [a.draft, ...s.drafts] };
    case 'updateDraft':
      return { ...s, drafts: s.drafts.map((d) => (d.id === a.id ? { ...d, subject: a.subject, body: a.body, status: d.status === 'neu' ? 'bearbeitet' : d.status } : d)) };
    case 'sendDraft': {
      const d = s.drafts.find((x) => x.id === a.id);
      if (!d) return s;
      let next: AppState = { ...s, drafts: s.drafts.map((x) => (x.id === a.id ? { ...x, status: 'gesendet' } : x)) };
      if (d.partnershipId && d.kind === 'dank') {
        // A published thank-you post is the agreed counter-service: record it as done, with the post as proof
        next = patchPartnership(next, d.partnershipId, (p) => {
          const target = p.deliverables.find((x) => !x.done && /dank|instagram/i.test(x.text));
          if (!target) return { ...p, timeline: [...p.timeline, item('seeker', 'nachricht', `Veröffentlicht: ${d.subject}`)] };
          return withNextStep({
            ...p,
            deliverables: p.deliverables.map((x) => (x.id === target.id ? { ...x, done: true, proof: { kind: 'link', label: `Beitrag vom ${dateShort(TODAY)}` } } : x)),
            timeline: [...p.timeline, item('seeker', 'leistung', `Leistung erbracht: ${target.text}, Beitrag veröffentlicht`)],
          });
        });
      } else if (d.partnershipId) {
        next = patchPartnership(next, d.partnershipId, (p) => ({
          ...p,
          stage: p.stage === 'entwurf' ? 'angefragt' : p.stage,
          nextStep: p.stage === 'entwurf' ? 'Warten auf Antwort' : p.nextStep,
          timeline: [...p.timeline, item('seeker', d.kind === 'anfrage' ? 'status' : 'nachricht', d.kind === 'anfrage' ? 'Anfrage gesendet' : `Gesendet: ${d.subject}`)],
        }));
      }
      // A sent draft closes the task that pointed to it
      next = { ...next, tasks: next.tasks.map((t) => (t.to === `/ki-manager/${d.id}` ? { ...t, done: true } : t)) };
      return next;
    }
    case 'discardDraft':
      return { ...s, drafts: s.drafts.map((d) => (d.id === a.id ? { ...d, status: 'verworfen' } : d)) };
    case 'toggleTask':
      return { ...s, tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, done: !t.done } : t)) };
    case 'addAppointment':
      return { ...s, appointments: [...s.appointments, a.appointment] };
    case 'readNotification':
      return { ...s, notifications: s.notifications.map((n) => (n.id === a.id ? { ...n, read: true } : n)) };
    case 'clearNotifications':
      return { ...s, notifications: s.notifications.filter((n) => n.role !== a.role) };
    case 'readNotifications':
      return { ...s, notifications: s.notifications.map((n) => (n.role === a.role ? { ...n, read: true } : n)) };
    case 'autonomy':
      return { ...s, autonomy: a.value };
    case 'updateSeeker':
      return { ...s, seekers: s.seekers.map((x) => (x.id === s.seekerId ? { ...x, ...a.patch, updatedAt: TODAY } : x)) };
    case 'updateSponsor':
      return { ...s, sponsors: s.sponsors.map((x) => (x.id === s.sponsorId ? { ...x, ...a.patch } : x)) };
    case 'reset':
      return { ...seedState(), role: s.role };
  }
}

/** What one side does shows up as a new notification on the other side (the prototype has one club and one firm). */
function notify(s: AppState, role: Role, text: string, to: string): AppState {
  return { ...s, notifications: [{ id: uid('n'), at: nowIso(), text, to, read: false, role }, ...s.notifications] };
}

function reducer(s: AppState, a: Action): AppState {
  const next = baseReducer(s, a);
  if (next === s) return next;
  const pOf = (id: string) => next.partnerships.find((p) => p.id === id);
  const isOurs = (id: string) => {
    const p = pOf(id);
    return !!p && p.seekerId === next.seekerId && p.sponsorId === next.sponsorId;
  };
  const seekerName = next.seekers.find((x) => x.id === next.seekerId)?.name ?? 'Der Verein';
  const firmName = next.sponsors.find((x) => x.id === next.sponsorId)?.name ?? 'Die Firma';
  switch (a.type) {
    case 'message':
      if (!isOurs(a.id)) return next;
      return a.by === 'seeker'
        ? notify(next, 'sponsor', `Neue Nachricht von ${seekerName}.`, `/firma/partnerschaften/${a.id}`)
        : notify(next, 'seeker', `Neue Nachricht von ${firmName}.`, `/partnerschaften/${a.id}`);
    case 'stage':
      if (!isOurs(a.id)) return next;
      return a.by === 'seeker'
        ? notify(next, 'sponsor', `${seekerName}: Status jetzt «${STAGE_LABEL[a.stage]}».`, `/firma/partnerschaften/${a.id}`)
        : notify(next, 'seeker', `${firmName}: Status jetzt «${STAGE_LABEL[a.stage]}».`, `/partnerschaften/${a.id}`);
    case 'sendDraft': {
      const d = next.drafts.find((x) => x.id === a.id);
      if (!d?.partnershipId || !isOurs(d.partnershipId)) return next;
      return notify(next, 'sponsor', d.kind === 'anfrage' ? `Neue Anfrage von ${seekerName}.` : `Neue Nachricht von ${seekerName}: ${d.subject}`, d.kind === 'anfrage' ? `/firma/anfragen/${d.partnershipId}` : `/firma/partnerschaften/${d.partnershipId}`);
    }
    case 'createPartnership':
      if (a.partnership.timeline[0]?.by === 'sponsor' && a.partnership.seekerId === next.seekerId && a.partnership.sponsorId === next.sponsorId)
        return notify(next, 'seeker', `${firmName} hat Interesse an einer Partnerschaft.`, `/partnerschaften/${a.partnership.id}`);
      return next;
    default:
      return next;
  }
}

/** The stored state if it fits the current shape (lib/validate.ts); otherwise the seed, and the bad value is dropped. */
function load(): AppState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    /* private mode or storage blocked: start fresh */
  }
  if (raw) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      /* broken JSON: dropped below */
    }
    const state = parseStoredState(parsed);
    if (state) return state;
    clearStoredState();
  }
  return seedState();
}

interface Store {
  state: AppState;
  dispatch: (a: Action) => void;
  me: Seeker;
  firm: Sponsor;
  seeker: (id: string) => Seeker | undefined;
  sponsor: (id: string) => Sponsor | undefined;
  partnership: (id: string) => Partnership | undefined;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, undefined, load);
  // "Beispieldaten zurücksetzen" also forgets the photo choices kept outside the state
  const dispatch = useCallback((a: Action) => {
    if (a.type === 'reset') clearExtras();
    rawDispatch(a);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: STATE_VERSION, ...state }));
    } catch {
      /* storage full or blocked: the prototype still works for this visit */
    }
  }, [state]);

  const store = useMemo<Store>(() => {
    const seekerMap = new Map(state.seekers.map((x) => [x.id, x]));
    const sponsorMap = new Map(state.sponsors.map((x) => [x.id, x]));
    const pMap = new Map(state.partnerships.map((x) => [x.id, x]));
    return {
      state,
      dispatch,
      me: seekerMap.get(state.seekerId)!,
      firm: sponsorMap.get(state.sponsorId)!,
      seeker: (id) => seekerMap.get(id),
      sponsor: (id) => sponsorMap.get(id),
      partnership: (id) => pMap.get(id),
    };
  }, [state]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}

/** Partnerships of the signed-in side. */
export function useMyPartnerships(): Partnership[] {
  const { state } = useStore();
  return state.role === 'sponsor'
    ? state.partnerships.filter((p) => p.sponsorId === state.sponsorId)
    : state.partnerships.filter((p) => p.seekerId === state.seekerId);
}
