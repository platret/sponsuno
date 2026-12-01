// Small helpers for the firm side (Übersicht, Entdecken, Anfragen): the match criteria worded from the firm's point of
// view, the budget overview, and the simulated request letter. Styles live in styles/firm.css (prefix firm-).
import { Check, Handshake, MapPin, Minus, Target, Wallet, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { matchOf } from '../lib/match';
import { chf, chfRange, dateLong } from '../lib/format';
import type { Criterion, CriterionKey, Match, Partnership, Seeker, SeekerKind, Sponsor } from '../data/types';

export const KIND_LABEL: Record<SeekerKind, string> = { verein: 'Verein', athlet: 'Athlet/in', kultur: 'Kultur' };
export const KIND_PLURAL: Record<SeekerKind, string> = { verein: 'Vereine', athlet: 'Athletinnen und Athleten', kultur: 'Kulturvereine' };

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} und ${xs[xs.length - 1]}`);

/** matchOf() speaks to the club ("Bietet Geld …"). The firm reads the same four criteria from its own side. */
export function firmMatch(seeker: Seeker, firm: Sponsor): Match {
  const m = matchOf(seeker, firm);
  const criteria: Criterion[] = m.criteria.map((c) => ({ ...c, detail: firmDetail(c, seeker, firm) }));
  return { ...m, criteria };
}

function firmDetail(c: Criterion, s: Seeker, f: Sponsor): string {
  switch (c.key) {
    case 'region':
      if (c.state === 'match') return `${s.town} liegt wie Sie in der Region ${f.region}.`;
      if (c.state === 'partial') return `${s.town === s.region ? s.town : `${s.town} (${s.region})`} liegt in einer Nachbarregion von ${f.region}.`;
      return `${s.town} (${s.region}) liegt ausserhalb Ihrer Region.`;
    case 'support': {
      const overlap = s.needs.filter((k) => f.offers.includes(k));
      const rest = s.needs.filter((k) => !f.offers.includes(k));
      if (c.state === 'match') return `Sucht ${list(overlap)}, das bieten Sie.`;
      if (c.state === 'partial') return `Sucht ${list(overlap)}, dazu ${list(rest)}, das Sie nicht anbieten.`;
      return `Sucht ${list(s.needs)}, Sie bieten ${list(f.offers)}.`;
    }
    case 'interest': {
      const hits = s.themes.filter((t) => f.interests.includes(t));
      if (c.state === 'match') return hits.length ? `${s.discipline} und ${hits[0]} gehören zu Ihren Interessen.` : `${s.discipline} gehört zu Ihren Interessen.`;
      if (c.state === 'partial') return `${list(hits)} passt zu Ihren Interessen, ${s.discipline} nicht speziell.`;
      return `${s.discipline} gehört nicht zu Ihren Interessen.`;
    }
    case 'budget':
      if (c.state === 'match') return `Sucht ${chfRange(s.budget)}, das passt zu Ihrem Rahmen von ${chfRange(f.budget)}.`;
      if (c.state === 'partial') return `Sucht ${chfRange(s.budget)}, teils über Ihrem Rahmen.`;
      return `Sucht ${chfRange(s.budget)}, mehr als Ihr Rahmen pro Partnerschaft.`;
  }
}

/** The strongest reason, for rows and cards. */
export function firmReason(m: Match): string {
  const best = m.criteria.find((c) => c.key === 'interest' && c.state === 'match') ?? m.criteria.find((c) => c.state === 'match');
  return (best ?? m.criteria[0]).detail;
}

const ICON: Record<CriterionKey, ReactNode> = {
  region: <MapPin />,
  support: <Handshake />,
  interest: <Target />,
  budget: <Wallet />,
};
const STATE_LABEL = { match: 'erfüllt', partial: 'teilweise', miss: 'nicht erfüllt' } as const;

/** The four criteria as a list with an icon, the state and one sentence each. */
export function CriteriaList({ criteria }: { criteria: Criterion[] }) {
  return (
    <ul className="firm-crit">
      {criteria.map((c) => (
        <li key={c.key} data-s={c.state}>
          <span className="firm-crit-icon" aria-hidden="true">
            {ICON[c.key]}
          </span>
          <span className="firm-crit-main">
            <span className="firm-crit-label">
              {c.label}
              <span className="firm-crit-state">
                {c.state === 'match' ? <Check aria-hidden="true" /> : c.state === 'partial' ? <Minus aria-hidden="true" /> : <X aria-hidden="true" />}
                {STATE_LABEL[c.state]}
              </span>
            </span>
            <span className="firm-crit-detail">{c.detail}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// ---------- Budget ----------

/** The year the firm's recorded budget (Sponsor.yearlyBudget) belongs to: the prototype's current year. */
export const BUDGET_YEAR = 2026;

/**
 * Which budget year a partnership counts against. Choice: the year its term starts. A season from August 2026 to
 * July 2027 is paid and planned in 2026; a request for April 2027 belongs to 2027. Simpler to read than a split by
 * months, and it matches how small firms usually book a sponsoring payment (once, at the start).
 */
export const budgetYearOf = (p: Partnership) => Number(p.start.slice(0, 4));

export interface Budget {
  year: number;
  /** False when the year has no budget of its own yet: the figures then use the yearly budget as an estimate. */
  recorded: boolean;
  total: number;
  /** "Zugesagt": vereinbart, aktiv, abgeschlossen. */
  used: number;
  /** "Im Gespräch". */
  planned: number;
  /** "Frei" (never below 0). */
  free: number;
  /** Partnerships behind the two sums, biggest first. */
  usedItems: Partnership[];
  plannedItems: Partnership[];
}

const COMMITTED = new Set(['vereinbart', 'aktiv', 'abgeschlossen']);

export function budgetOf(firm: Sponsor, mine: Partnership[], year = BUDGET_YEAR): Budget {
  const inYear = mine.filter((p) => budgetYearOf(p) === year);
  const usedItems = inYear.filter((p) => COMMITTED.has(p.stage)).sort((a, b) => b.valueChf - a.valueChf);
  const plannedItems = inYear.filter((p) => p.stage === 'gespraech').sort((a, b) => b.valueChf - a.valueChf);
  const used = usedItems.reduce((s, p) => s + p.valueChf, 0);
  const planned = plannedItems.reduce((s, p) => s + p.valueChf, 0);
  const total = firm.yearlyBudget;
  return { year, recorded: year === BUDGET_YEAR, total, used, planned, free: Math.max(0, total - used - planned), usedItems, plannedItems };
}

/** Honest note for a year without its own budget. */
export function unrecordedNote(b: Budget): string {
  return `Läuft ${b.year}. Ihr Budget ${b.year} ist noch nicht erfasst – gerechnet mit dem Jahresbudget von ${chf(b.total)}.`;
}

// ---------- A request judged on its own terms ----------

/**
 * For a request the amount and the kind of help are known, so budget and support are judged on the request itself
 * (not on the club's general range). Region and interests stay as in firmMatch().
 */
export function requestMatch(p: Partnership, s: Seeker, f: Sponsor): Match {
  const m = firmMatch(s, f);
  const v = p.valueChf;
  const criteria: Criterion[] = m.criteria.map((c) => {
    if (c.key === 'budget') {
      const range = chfRange(f.budget);
      if (v >= f.budget.min && v <= f.budget.max) return { ...c, state: 'match', detail: `${chf(v)} liegt in Ihrem Rahmen von ${range}.` };
      if (v > f.budget.max) return { ...c, state: v <= f.budget.max * 1.25 ? 'partial' : 'miss', detail: `${chf(v)} liegt über Ihrem Rahmen von ${range}.` };
      return { ...c, state: 'partial', detail: `${chf(v)} liegt unter Ihrem Rahmen von ${range}.` };
    }
    if (c.key === 'support') {
      return f.offers.includes(p.support)
        ? { ...c, state: 'match', detail: `Gefragt ist ${p.support}, das bieten Sie.` }
        : { ...c, state: 'miss', detail: `Gefragt ist ${p.support}, Sie bieten ${list(f.offers)}.` };
    }
    return c;
  });
  const value = (x: Criterion) => (x.state === 'match' ? 1 : x.state === 'partial' ? 0.5 : 0);
  return { ...m, criteria, score: criteria.filter((c) => c.state === 'match').length, sortValue: criteria.reduce((a, c) => a + value(c), 0) };
}

// ---------- What the firm's people can take part in ----------

/** One thing a club offers in return, with where it comes from (a package, or a request/partnership with this firm). */
export interface OfferItem {
  text: string;
  source: string;
  from: 'paket' | 'angebot';
}

export function offerItems(s: Seeker, mine: Partnership[]): OfferItem[] {
  const out: OfferItem[] = s.packages.flatMap((p) => p.includes.map((text) => ({ text, source: p.name, from: 'paket' as const })));
  for (const p of mine.filter((x) => x.seekerId === s.id)) {
    for (const d of p.deliverables) if (!out.some((o) => o.text === d.text)) out.push({ text: d.text, source: p.title, from: 'angebot' });
  }
  return out;
}

/** "Was Ihre Leute erleben": experiences for employees and apprentices, read from the package texts. */
export const EXPERIENCES: { value: string; label: string; re: RegExp }[] = [
  { value: 'training', label: 'Training mitmachen', re: /\btraining\b|mitmachen/i },
  { value: 'schnupper', label: 'Schnuppertag für Lernende', re: /schnupper|lernende/i },
  { value: 'clinic', label: 'Vortrag oder Clinic', re: /vortrag|clinic/i },
  { value: 'anlass', label: 'Anlass fürs Team', re: /firmenanlass|anlass|für ihr team|mit ihrem team|apéro/i },
];

/** Her goals that clubs can serve directly, and what to look for in their offers. */
const GOAL_HINTS: { goal: RegExp; short: string; item: RegExp }[] = [
  { goal: /lernende/i, short: 'Lernende', item: /schnupper|lernende/i },
  { goal: /mitarbeitende/i, short: 'Mitarbeitende', item: /\btraining\b|mitarbeitende|clinic|vortrag|für ihr team|mit ihrem team/i },
];

/** "Lernende: Schnuppertag für Lernende im Angebot «Partner Junioren-Camp»", one per goal that has a match. */
export function goalLinks(f: Sponsor, items: OfferItem[]): { goal: string; short: string; item: OfferItem }[] {
  const out: { goal: string; short: string; item: OfferItem }[] = [];
  for (const g of f.goals) {
    const hint = GOAL_HINTS.find((h) => h.goal.test(g));
    if (!hint) continue;
    const item = items.find((i) => hint.item.test(i.text) && !out.some((o) => o.item === i));
    if (item) out.push({ goal: g, short: hint.short, item });
  }
  return out;
}

// ---------- Simulated request letter ----------

/** A short, plausible request text built from the seeker's profile. The prototype has no real letters. */
export function requestLetter(p: Partnership, s: Seeker, f: Sponsor): string {
  const m = matchOf(s, f);
  const interest = m.criteria.find((c) => c.key === 'interest')!;
  const hits = s.themes.filter((t) => f.interests.includes(t));
  const why =
    interest.state === 'match'
      ? `Sie fördern ${s.discipline}${hits.length ? ` und ${hits[0]}` : ''}`
      : hits.length
        ? `Sie fördern ${list(hits)}`
        : `Sie engagieren sich für Vereine in der Region`;
  const reach = s.reach
    .slice(0, 2)
    .map((r) => `${r.value} ${r.label}`)
    .join(', ');
  const gives = p.deliverables.map((d) => `– ${d.text}`).join('\n');
  // A single athlete writes in the first person singular
  const solo = s.kind === 'athlet' && s.contact.name === s.name;
  const [wir, uns] = solo ? ['ich', 'mich'] : ['wir', 'uns'];
  return [
    `Guten Tag ${f.contact.name}`,
    `Kurz zu ${s.name}: ${s.about}`,
    `Für «${p.title}» suche${solo ? '' : 'n'} ${wir} eine Partnerfirma aus der Region. ${why}, und ${f.name.replace(/ AG$| GmbH$/, '')} ist in ${f.town} zuhause. Darum frage${solo ? '' : 'n'} ${wir} Sie an: Könnten Sie ${uns} mit ${chf(p.valueChf)} (${p.support}) unterstützen, vom ${dateLong(p.start)} bis ${dateLong(p.end)}?`,
    `Im Gegenzug biete${solo ? '' : 'n'} ${wir}:\n${gives}`,
    reach ? `Zur Einordnung: ${reach}. ${s.audience}` : s.audience,
    `Gerne stelle${solo ? ' ich mich' : 'n wir uns'} bei einem kurzen Treffen vor.`,
    `Freundliche Grüsse\n${s.contact.name}\n${s.contact.role}, ${s.name}`,
  ].join('\n\n');
}
