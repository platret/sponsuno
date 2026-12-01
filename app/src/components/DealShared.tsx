// Shared bits of the partnership views (board, list, record page): role-aware counterpart, paths, the "Verschieben
// nach …" menu, and a media-query hook. Used by views/Deals.tsx and views/DealDetail.tsx.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { Check, MoreHorizontal } from 'lucide-react';
import { STAGE_LABEL, STAGES, useStore } from '../lib/store';
import { dateShort, daysFromToday, monthYear, parse } from '../lib/format';
import type { Appointment, Deliverable, Draft, Partnership, Role, Seeker, Sponsor, Stage } from '../data/types';
import { useMenu, useToast } from './ui';

/** Default "next step" line after a manual stage change. */
export const NEXT_NOTE: Record<Stage, string> = {
  entwurf: 'Anfrage fertig schreiben',
  angefragt: 'Warten auf Antwort',
  gespraech: 'Termin für ein Gespräch finden',
  vereinbart: 'Vereinbarung von beiden Seiten bestätigen',
  aktiv: 'Gegenleistungen planen',
  abgeschlossen: 'Bericht und Dank senden',
  abgesagt: 'Abgesagt',
};

export type Counterpart = Seeker | Sponsor;

export function useDealCtx() {
  const { state, seeker, sponsor } = useStore();
  const role: Role = state.role === 'sponsor' ? 'sponsor' : 'seeker';
  const base = role === 'sponsor' ? '/firma/partnerschaften' : '/partnerschaften';
  // Drafts are the club's private work: the firm never sees the "Entwurf" column
  const stages: Stage[] = role === 'sponsor' ? STAGES.filter((s) => s !== 'entwurf') : STAGES;
  return {
    role,
    base,
    stages,
    counterpart: (p: Partnership): Counterpart => (role === 'sponsor' ? seeker(p.seekerId)! : sponsor(p.sponsorId)!),
    profileHref: (p: Partnership) => (role === 'sponsor' ? `/firma/entdecken/${p.seekerId}` : `/sponsoren/${p.sponsorId}`),
    /** An unsent KI draft for this partnership (club side only). */
    openDraft: (p: Partnership): Draft | undefined =>
      role === 'seeker' ? state.drafts.find((d) => d.partnershipId === p.id && (d.status === 'neu' || d.status === 'bearbeitet')) : undefined,
  };
}

/** Days since the request went out (club) or came in (firm). */
export function requestAge(p: Partnership): number {
  const req = p.timeline.find((t) => t.kind === 'status' && t.text.startsWith('Anfrage'));
  return Math.max(0, -daysFromToday((req ?? p.timeline[0])?.at ?? p.updatedAt));
}

/** "August 2026 – Juli 2027" */
export function term(p: Partnership) {
  return `${monthYear(p.start)} – ${monthYear(p.end)}`;
}

export function sinceText(days: number): string {
  if (days === 0) return 'seit heute';
  if (days === 1) return 'seit gestern';
  return `seit ${days} Tagen`;
}

/** The firm made the first move ("Interesse zeigen" on a club profile). */
export function firmStarted(p: Partnership): boolean {
  const first = [...p.timeline].sort((a, b) => a.at.localeCompare(b.at))[0];
  return first?.by === 'sponsor';
}

/** A firm-started partnership the club has not answered yet. */
export function waitingForClub(p: Partnership): boolean {
  return firmStarted(p) && (p.stage === 'angefragt' || p.stage === 'gespraech') && !p.timeline.some((t) => t.by === 'seeker');
}

/** Status of one counter-service, for the pill shown where nobody can tick it off. */
export function dueState(d: Deliverable): { label: string; tone: 'ok' | 'warn' | 'due' | 'open' } {
  if (d.done) return { label: 'erbracht', tone: 'ok' };
  const days = daysFromToday(d.due);
  if (days < 0) return { label: 'überfällig', tone: 'warn' };
  if (days <= 21) return { label: `fällig ${dateShort(d.due)}`, tone: 'due' };
  return { label: 'offen', tone: 'open' };
}

export function DuePill({ d }: { d: Deliverable }) {
  const s = dueState(d);
  const cls = s.tone === 'ok' ? 'tag tag-ok' : s.tone === 'warn' ? 'tag tag-warn' : s.tone === 'due' ? 'tag tag-amber' : 'tag';
  return <span className={`${cls} deal-pill`}>{s.label}</span>;
}

const MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];

/**
 * The appointment that belongs to a "next step" line: same partnership, and the same date if the line names one,
 * otherwise a shared word ("Training", "Gespräch"). None when nothing fits, so the headline never contradicts it.
 */
export function matchAppointment(nextStep: string, appts: Appointment[]): Appointment | undefined {
  const text = nextStep.toLowerCase();
  const m = text.match(/(\d{1,2})\.\s*(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)/);
  if (m) {
    const day = Number(m[1]);
    const month = MONTHS.indexOf(m[2]);
    return appts.find((a) => {
      const d = parse(a.at);
      return d.getDate() === day && d.getMonth() === month;
    });
  }
  return appts.find((a) =>
    a.title
      .toLowerCase()
      .split(/[^a-zäöü]+/)
      .filter((w) => w.length >= 6)
      .some((w) => text.includes(w)),
  );
}

export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const m = matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);
}

/** "…" menu on a card: move the partnership to another stage. Real buttons, arrow keys, Escape returns focus. */
export function DealMoveMenu({ p, name }: { p: Partnership; name: string }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const { role, stages } = useDealCtx();
  const { open, setOpen, ref } = useMenu();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const targets = [...stages, 'abgesagt' as Stage].filter((s) => s !== p.stage);

  function toggle() {
    if (!open && trigger.current) {
      const r = trigger.current.getBoundingClientRect();
      const h = 48 + targets.length * 38;
      const below = r.bottom + 4 + h < innerHeight;
      setPos({ top: below ? r.bottom + 4 : Math.max(8, r.top - 4 - h), left: Math.max(8, Math.min(r.right - 232, innerWidth - 240)) });
    }
    setOpen(!open);
  }

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    const close = (e: Event) => {
      if (list.current && e.target instanceof Node && list.current.contains(e.target)) return;
      setOpen(false);
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open, setOpen]);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const items = [...(list.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next]?.focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false);
      if (e.key === 'Escape') trigger.current?.focus();
    }
  }

  function move(s: Stage) {
    const prev = { stage: p.stage, note: p.nextStep };
    dispatch({ type: 'stage', id: p.id, stage: s, by: role, note: NEXT_NOTE[s] });
    setOpen(false);
    trigger.current?.focus();
    toast(`${name}: verschoben nach ${STAGE_LABEL[s]}`, {
      label: 'Rückgängig',
      run: () => dispatch({ type: 'stage', id: p.id, stage: prev.stage, by: role, note: prev.note }),
    });
  }

  return (
    <div className="deal-move" ref={ref}>
      <button
        ref={trigger}
        type="button"
        className="btn btn-quiet btn-icon btn-sm deal-move-btn"
        aria-label={`Aktionen für ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <MoreHorizontal />
      </button>
      {open && (
        <div ref={list} className="menu deal-move-menu" role="menu" aria-label="Verschieben nach" style={{ top: pos.top, left: pos.left }} onKeyDown={onKey}>
          <p className="deal-move-label">Verschieben nach …</p>
          {[...stages, 'abgesagt' as Stage].map((s) =>
            s === p.stage ? (
              <span key={s} className="deal-move-current">
                <span className="stage" data-stage={s}>
                  {STAGE_LABEL[s]}
                </span>
                <Check className="check-mark" aria-hidden="true" />
              </span>
            ) : (
              <button key={s} type="button" role="menuitem" onClick={() => move(s)}>
                <span className="stage" data-stage={s}>
                  {STAGE_LABEL[s]}
                </span>
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
