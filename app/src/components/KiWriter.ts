// The KI-Manager's "writing" in the prototype: deterministic text templates and rewrites, no model behind it.
// Rules from the agent concept: formal Sie, Swiss spelling, no emoji, no invented numbers (every fact comes from
// the club profile or a partnership), never promises money or services.
import { matchesForSeeker, matchOf } from '../lib/match';
import { chf, dateLong, daysFromToday, plural } from '../lib/format';
import type { Draft, DraftKind, DraftStatus, Partnership, Seeker, Sponsor } from '../data/types';

export const KIND_LABEL: Record<DraftKind, string> = {
  anfrage: 'Anfrage',
  update: 'Nachfrage',
  dank: 'Dank',
  verlaengerung: 'Verlängerung',
  bericht: 'Bericht',
};

/** The agent writes without emoji; seed texts are cleaned when they are opened. */
export function clean(text: string): string {
  return text.replace(/[ \t]*\p{Extended_Pictographic}️?/gu, '');
}

/** A draft that is a social media post rather than an e-mail. */
export function isPost(d: Pick<Draft, 'subject'>): boolean {
  return /^Instagram/i.test(d.subject);
}

/** Status as the user reads it: an Instagram post is "veröffentlicht", not "gesendet". */
export function statusLabel(status: DraftStatus, post: boolean): string {
  return post && status === 'gesendet' ? 'veröffentlicht' : status;
}

/** Avatar letters: "KI" would read as an AI badge next to the KI-Manager, so Kern Informatik shows "KE". */
export function avatarInitials(sp: Pick<Sponsor, 'initials'>): string {
  return sp.initials.toUpperCase() === 'KI' ? 'KE' : sp.initials;
}

const FEMALE = new Set(['Sandra', 'Ruth', 'Nadia', 'Claudia', 'Anna', 'Eva', 'Sophie', 'Isabel', 'Tamara', 'Nina', 'Lea', 'Laura', 'Sarah']);

/** "Frau Brunner" / "Herr Steiner" from "Sandra Brunner" (titles like "Dr." are kept). */
export function salutation(name: string): string {
  const parts = name.split(' ');
  const title = parts[0].endsWith('.') ? `${parts.shift()} ` : '';
  const first = parts[0];
  const last = parts[parts.length - 1];
  return `${FEMALE.has(first) ? 'Frau' : 'Herr'} ${title}${last}`;
}

const signOff = (me: Seeker) => `Freundliche Grüsse\n${me.contact.name}\n${me.name}`;

function listJoin(xs: string[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} und ${xs[xs.length - 1]}`;
}

// ---------- Rewrites ("Anders formulieren") ----------

const isGreeting = (p: string) => /^(Guten Tag|Sehr geehrte|Liebe|Hallo|Grüezi)/.test(p);
const isClosing = (p: string) => /Grüsse|Grüssen/.test(p);
const isList = (p: string) => /(^|\n)–/.test(p);

/** Kürzer: greeting and closing stay, every other paragraph keeps its first sentence (lists keep their lead line). */
export function shorter(body: string): string {
  const paras = body.split(/\n{2,}/);
  const out = paras.map((p) => {
    if (isGreeting(p) || isClosing(p) || p.startsWith('#')) return p;
    if (isList(p)) {
      const lines = p.split('\n');
      return lines[0].startsWith('–') ? lines[0] : lines.slice(0, 2).join('\n');
    }
    const m = p.match(/^[\s\S]*?[.?!:](?=\s|$)/);
    return m ? m[0] : p;
  });
  // Drop a paragraph that only offered more ("Gerne erzählen wir …") when the text is long
  const filtered = out.filter((p, i) => !(i > 1 && i < out.length - 1 && /^(Gerne|Falls es hilft)/.test(p)));
  return filtered.join('\n\n');
}

/** Persönlicher: one sentence about what the club and the firm share, warmer closing. */
export function personal(body: string, line: string): string {
  if (body.includes(line)) return body;
  const paras = body.split(/\n{2,}/);
  const at = isGreeting(paras[0]) ? 1 : Math.min(1, paras.length);
  paras.splice(at, 0, line);
  return paras.join('\n\n').replace('Freundliche Grüsse', 'Herzliche Grüsse');
}

export function personalLine(me: Seeker, sp: Sponsor, post: boolean): string {
  const shared = [me.discipline, ...me.themes].filter((t) => sp.interests.includes(t));
  if (post) {
    return shared.length
      ? `Was uns verbindet: ${sp.name} fördert ${listJoin(shared.slice(0, 2))}, genau wie wir.`
      : `${sp.name} und wir: beide in der Region ${sp.region} zu Hause.`;
  }
  return shared.length
    ? `Ich schreibe Ihnen persönlich, weil uns etwas verbindet: Sie fördern ${listJoin(shared.slice(0, 2))}, und dafür setzen wir uns jede Woche ein.`
    : `Ich schreibe Ihnen persönlich, weil wir beide in der Region ${sp.region} zu Hause sind.`;
}

const FORMAL: [RegExp, string][] = [
  [/Guten Tag Frau /g, 'Sehr geehrte Frau '],
  [/Guten Tag Herr /g, 'Sehr geehrter Herr '],
  [/Herzliche Grüsse/g, 'Freundliche Grüsse'],
  [/Ich wollte kurz nachfragen, ob/g, 'Gerne erkundige ich mich, ob'],
  [/Danke!/g, 'Herzlichen Dank.'],
  [/Danke für/g, 'Vielen Dank für'],
  [/Danke, /g, 'Vielen Dank, '],
  [/Passt Ihnen ([^?]*)\?/g, 'Wäre Ihnen $1 möglich?'],
  [/Kommt vorbei/g, 'Besuchen Sie uns'],
  [/Gerne erzählen wir/g, 'Sehr gerne erzählen wir'],
  [/einem kurzen Treffen/g, 'einem persönlichen Gespräch'],
  [/ kurz /g, ' '],
  [/Zeit für einen kurzen Rückblick:/g, 'Gerne gebe ich Ihnen einen Rückblick:'],
  [/Wir freuen uns!/g, 'Wir freuen uns darauf.'],
  [/!/g, '.'],
];

/** Formeller: casual phrases become formal ones; no exclamation marks. */
export function formal(body: string): string {
  let out = body;
  for (const [re, to] of FORMAL) out = out.replace(re, to);
  return out;
}

// ---------- The chat: understand a request, answer with facts or propose a draft ----------
// The prototype has no language model. It recognises a few clear intents and says honestly when it cannot help.
// A draft is never created straight from a message: the agent first proposes what it would write and to whom.

const STOP = new Set(['ag', 'gmbh', 'und', 'der', 'die', 'das', 'west', 'winterthur', 'thurgau']);

export function findSponsor(text: string, sponsors: Sponsor[]): Sponsor | undefined {
  const t = text.toLowerCase();
  let best: Sponsor | undefined;
  let bestScore = 0;
  for (const s of sponsors) {
    let score = 0;
    if (t.includes(s.name.toLowerCase())) score = 10;
    else {
      const tokens = s.name
        .toLowerCase()
        .split(/[\s-]+/)
        .filter((w) => w.length >= 4 && !STOP.has(w));
      score = tokens.filter((w) => new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(t)).length;
    }
    if (score > bestScore) {
      best = s;
      bestScore = score;
    }
  }
  return best;
}

/** The kind of text asked for, or null when the message names none. */
export function kindFromText(text: string): DraftKind | null {
  const t = text.toLowerCase();
  if (/verlänger|weiterführ|erneuer/.test(t)) return 'verlaengerung';
  if (/bericht|rückblick|bilanz/.test(t)) return 'bericht';
  if (/dank/.test(t)) return 'dank';
  if (/nachfrag|erinner|nachhak|nachfass/.test(t)) return 'update';
  if (/anfrag|anschreib|kontaktier/.test(t)) return 'anfrage';
  return null;
}

/** What the agent would write: kind, firm and (if any) the partnership it is about. */
export interface Target {
  kind: DraftKind;
  sponsorId: string;
  partnershipId?: string;
  /** Instagram post instead of an e-mail (thank-you posts). */
  post?: boolean;
  /** Topic the user named, e.g. "Juniorenturnier"; only used in the text when the user said it. */
  topic?: 'turnier' | 'junioren';
}

export interface FirmTip {
  name: string;
  reason: string;
  /** The request the agent writes when the user taps "Anfrage entwerfen". */
  target: Target;
}

/** One chat answer of the agent. */
export interface Answer {
  text: string;
  lines?: string[];
  link?: { to: string; label: string };
  /** A draft the agent offers to write; "Andere Firma" moves to the next target. */
  proposal?: { targets: Target[]; at: number };
  firms?: FirmTip[];
}

export interface Ctx {
  me: Seeker;
  sponsors: Sponsor[];
  /** Partnerships of the club. */
  mine: Partnership[];
  hidden: string[];
  drafts: Draft[];
}

export const FALLBACK =
  'Das kann ich in diesem Prototyp noch nicht. Ich kann: Anfragen und Nachfragen entwerfen, Dankesbeiträge und Berichte schreiben, passende Firmen vorschlagen und Fragen zu Ihren Partnerschaften beantworten.';

function sharedInterests(me: Seeker, sp: Sponsor): string[] {
  return [me.discipline, ...me.themes].filter((t) => sp.interests.includes(t));
}

/** Days since the request went out, from the partnership's timeline. */
function daysSinceSent(p: Partnership): number {
  const sent = [...p.timeline].reverse().find((x) => /Anfrage gesendet/.test(x.text));
  return Math.max(0, -daysFromToday((sent ?? { at: p.updatedAt }).at));
}

const sponsorOf = (ctx: Ctx, id: string) => ctx.sponsors.find((s) => s.id === id)!;
const contacted = (ctx: Ctx) => new Set(ctx.mine.map((p) => p.sponsorId));
const isOpenDraft = (d: Draft) => d.status === 'neu' || d.status === 'bearbeitet';

/** Firms the club has not contacted yet, best match first. */
function openMatches(ctx: Ctx, youth: boolean) {
  const done = contacted(ctx);
  return matchesForSeeker(ctx.me, ctx.sponsors).filter(
    (m) => !done.has(m.sponsorId) && !ctx.hidden.includes(m.sponsorId) && (!youth || sponsorOf(ctx, m.sponsorId).interests.includes('Nachwuchs')),
  );
}

/** Why a firm fits, from its profile: shared interests (or the region) and the criteria met. */
function fit(ctx: Ctx, sp: Sponsor): { why: string; tip: string; score: number } {
  const shared = listJoin(sharedInterests(ctx.me, sp).slice(0, 2));
  const score = matchOf(ctx.me, sp).score;
  return shared
    ? { why: `${shared} fördert`, tip: `Fördert ${shared}`, score }
    : { why: `in der Region ${sp.region} ist`, tip: `In der Region ${sp.region}`, score };
}

/** The question the agent asks before it writes. */
export function proposalText(t: Target, ctx: Ctx): string {
  const sp = sponsorOf(ctx, t.sponsorId);
  const p = t.partnershipId ? ctx.mine.find((x) => x.id === t.partnershipId) : undefined;
  if (t.kind === 'anfrage') {
    const about = t.topic === 'turnier' ? ' für Ihr Juniorenturnier' : t.topic === 'junioren' ? ' für Ihre Junioren' : '';
    const f = fit(ctx, sp);
    return `Soll ich eine Anfrage${about} an ${sp.name} entwerfen? Passt, weil die Firma ${f.why} (${f.score} von 4 Kriterien erfüllt).`;
  }
  if (t.kind === 'update' && p) {
    const days = daysSinceSent(p);
    return `Soll ich bei ${sp.contact.name} von ${sp.name} nachfragen? Ihre Anfrage «${p.title}» ist seit ${plural(days, 'Tag', 'Tagen')} ohne Antwort.`;
  }
  if (t.kind === 'dank') {
    const done = p?.deliverables.filter((d) => d.done).length ?? 0;
    const what = t.post ? `einen Dankesbeitrag für Instagram über ${sp.name}` : `einen Dankesbrief an ${sp.contact.name} von ${sp.name}`;
    return `Soll ich ${what} entwerfen?${p ? ` Grundlage: Partnerschaft «${p.title}»${done ? `, ${plural(done, 'Gegenleistung', 'Gegenleistungen')} erbracht` : ''}.` : ''}`;
  }
  if (t.kind === 'bericht' && p) {
    const done = p.deliverables.filter((d) => d.done).length;
    return `Soll ich einen Bericht für ${sp.name} entwerfen? Grundlage: Partnerschaft «${p.title}», ${done} von ${p.deliverables.length} Gegenleistungen erledigt.`;
  }
  if (t.kind === 'verlaengerung' && p) {
    const ended = daysFromToday(p.end) < 0;
    return `Soll ich ${sp.name} eine Weiterführung vorschlagen? «${p.title}» ${ended ? 'ist am' : 'läuft am'} ${dateLong(p.end)} ${ended ? 'ausgelaufen' : 'aus'}.`;
  }
  return `Soll ich einen Entwurf (${KIND_LABEL[t.kind]}) an ${sp.name} vorbereiten?`;
}

/** Money and requests of the club, computed from its partnerships. Never estimates. */
function facts(ctx: Ctx): Answer {
  const agreed = ctx.mine.filter((p) => p.stage === 'aktiv' || p.stage === 'vereinbart');
  const asked = ctx.mine.filter((p) => p.stage === 'angefragt');
  const talks = ctx.mine.filter((p) => p.stage === 'gespraech');
  const sum = (ps: Partnership[]) => ps.reduce((n, p) => n + p.valueChf, 0);
  const money = agreed.filter((p) => p.support === 'Geld');
  const kind = agreed.filter((p) => p.support !== 'Geld');
  const lines: string[] = [];
  lines.push(
    agreed.length
      ? `Zugesagt: ${chf(sum(agreed))} aus ${plural(agreed.length, 'Partnerschaft', 'Partnerschaften')}, davon ${chf(sum(money))} als Geld und ${chf(sum(kind))} als Material oder Dienstleistung.`
      : 'Zugesagt: noch nichts.',
  );
  lines.push(
    asked.length
      ? `Angefragt: ${plural(asked.length, 'Anfrage', 'Anfragen')} über ${chf(sum(asked))}, noch ohne Antwort (${asked
          .map((p) => `${sponsorOf(ctx, p.sponsorId).name}, seit ${plural(daysSinceSent(p), 'Tag', 'Tagen')}`)
          .join('; ')}).`
      : 'Angefragt: keine offene Anfrage.',
  );
  if (talks.length) lines.push(`Im Gespräch: ${plural(talks.length, 'Partnerschaft', 'Partnerschaften')} über ${chf(sum(talks))}.`);
  return {
    text: 'Das steht in Ihren Partnerschaften für diese Saison:',
    lines,
    link: { to: '/partnerschaften', label: 'Zu den Partnerschaften' },
  };
}

function youthTips(ctx: Ctx, topic: Target['topic']): Answer {
  const ms = openMatches(ctx, true).slice(0, 3);
  if (!ms.length) return { text: 'Ich habe gerade keine Firma gefunden, die Nachwuchs fördert und noch nicht von Ihnen angefragt wurde.' };
  return {
    text: `Diese ${ms.length === 1 ? 'Firma fördert' : `${ms.length} Firmen fördern`} Nachwuchs und ${ms.length === 1 ? 'wurde' : 'wurden'} noch nicht angefragt:`,
    firms: ms.map((m) => {
      const sp = sponsorOf(ctx, m.sponsorId);
      const f = fit(ctx, sp);
      return { name: sp.name, reason: `${f.tip}, ${f.score} von 4 Kriterien erfüllt.`, target: { kind: 'anfrage', sponsorId: sp.id, topic } };
    }),
  };
}

/** Partnerships a draft of this kind can be about, filtered to the named firm. */
function candidates(kind: DraftKind, ctx: Ctx, named?: Sponsor): Partnership[] {
  const stages: Partnership['stage'][] =
    kind === 'dank'
      ? ['aktiv', 'vereinbart', 'abgeschlossen']
      : kind === 'bericht'
        ? ['aktiv', 'vereinbart']
        : kind === 'update'
          ? ['angefragt', 'gespraech']
          : ['abgeschlossen', 'aktiv'];
  return ctx.mine
    .filter((p) => stages.includes(p.stage) && (!named || p.sponsorId === named.id))
    .sort((a, b) => stages.indexOf(a.stage) - stages.indexOf(b.stage));
}

function openDraftFor(t: Target, ctx: Ctx): Draft | undefined {
  return ctx.drafts.find((d) => isOpenDraft(d) && d.kind === t.kind && d.sponsorId === t.sponsorId);
}

function propose(targets: Target[], ctx: Ctx, named: boolean): Answer {
  // Skip targets that already have an open draft of the same kind, except the firm the user named (first)
  const fresh = targets.filter((t, i) => (named && i === 0) || !openDraftFor(t, ctx));
  const list = fresh.length ? fresh : targets;
  const existing = openDraftFor(list[0], ctx);
  return {
    text: `${existing ? 'Dafür liegt schon ein Entwurf bereit. ' : ''}${proposalText(list[0], ctx)}`,
    proposal: { targets: list, at: 0 },
    link: existing ? { to: `/ki-manager/${existing.id}`, label: 'Vorhandenen Entwurf öffnen' } : undefined,
  };
}

/** The agent's answer to a free-text message. Creates nothing; drafts only follow a confirmed proposal. */
export function answer(text: string, ctx: Ctx): Answer {
  const t = text.toLowerCase().trim();
  const named = findSponsor(text, ctx.sponsors);
  const kind = kindFromText(text);
  const verb = /schreib|entw[ie]rf|verfass|vorbereit|formulier|aufsetz|brief|mail|nachricht|beitrag|post/.test(t);
  const question = /\?$/.test(t) || /^(wie|was|wo|welche|wer|wann|haben|sind|gibt|hat|wieviel)\b/.test(t);

  // (b) Questions about money, the season or open requests: facts, never a draft
  const money = /geld|\bchf\b|franken|budget|zugesagt|einnahmen|wie ?viel|summe|total/.test(t);
  const requests = /anfrag/.test(t) && /offen|laufen|stand|wie viele|welche|unbeantwortet|ausstehend|antwort/.test(t);
  const season = question && /saison|partnerschaft/.test(t);
  if (!verb && (money || requests || season)) return facts(ctx);

  // (c) Find sponsors for juniors
  const youth = /junior|nachwuchs|jugend/.test(t);
  const topic: Target['topic'] = /turnier/.test(t) ? 'turnier' : youth ? 'junioren' : undefined;
  if (youth && !named && (kind === null || kind === 'anfrage')) return youthTips(ctx, topic);

  // (a) A draft: needs a kind (or a writing verb plus a firm)
  if (kind || (verb && named)) {
    let k: DraftKind = kind ?? 'anfrage';
    const done = contacted(ctx);
    if (!kind && named) {
      const p = ctx.mine.find((x) => x.sponsorId === named.id && x.stage !== 'abgesagt');
      k = !p ? 'anfrage' : p.stage === 'angefragt' || p.stage === 'gespraech' ? 'update' : p.stage === 'abgeschlossen' ? 'verlaengerung' : 'dank';
    }
    const post = k === 'dank' && /instagram|beitrag|post/.test(t);

    if (k === 'anfrage') {
      if (named) {
        const running = ctx.mine.find((p) => p.sponsorId === named.id && (p.stage === 'angefragt' || p.stage === 'gespraech'));
        if (running) {
          return {
            text: `An ${named.name} ist schon eine Anfrage unterwegs. ${proposalText({ kind: 'update', sponsorId: named.id, partnershipId: running.id }, ctx)}`,
            proposal: { targets: [{ kind: 'update', sponsorId: named.id, partnershipId: running.id }], at: 0 },
          };
        }
        if (done.has(named.id)) {
          const p = ctx.mine.find((x) => x.sponsorId === named.id)!;
          return {
            text: `Mit ${named.name} gibt es schon die Partnerschaft «${p.title}». Möchten Sie eine Nachfrage, einen Dank oder einen Bericht?`,
            link: { to: `/partnerschaften/${p.id}`, label: 'Partnerschaft ansehen' },
          };
        }
        // "Andere Firma" then moves on to the best open matches
        const more = openMatches(ctx, youth)
          .filter((m) => m.sponsorId !== named.id)
          .slice(0, 4)
          .map((m) => ({ kind: 'anfrage' as const, sponsorId: m.sponsorId, topic }));
        return propose([{ kind: 'anfrage', sponsorId: named.id, topic }, ...more], ctx, true);
      }
      const ms = openMatches(ctx, youth).slice(0, 5);
      if (!ms.length) return { text: 'Ich habe gerade keine passende Firma gefunden, die Sie noch nicht angefragt haben. Nennen Sie mir eine Firma?' };
      return propose(
        ms.map((m) => ({ kind: 'anfrage' as const, sponsorId: m.sponsorId, topic })),
        ctx,
        false,
      );
    }

    const ps = candidates(k, ctx, named);
    if (!ps.length) {
      if (named && k === 'dank') return propose([{ kind: 'dank', sponsorId: named.id, post }], ctx, true);
      const who = named ? ` mit ${named.name}` : '';
      const need =
        k === 'update'
          ? `Ich finde keine offene Anfrage${who}.`
          : k === 'bericht'
            ? `Ich finde keine laufende Partnerschaft${who}, über die ich berichten könnte.`
            : `Ich finde keine Partnerschaft${who}, die ausläuft.`;
      if (named && !done.has(named.id)) {
        return {
          text: `${need} ${proposalText({ kind: 'anfrage', sponsorId: named.id }, ctx)}`,
          proposal: { targets: [{ kind: 'anfrage', sponsorId: named.id }], at: 0 },
        };
      }
      return { text: need, link: { to: '/partnerschaften', label: 'Zu den Partnerschaften' } };
    }
    // A named firm comes first; "Andere Firma" moves on to the other partnerships that fit
    const rest = named ? candidates(k, ctx).filter((p) => p.sponsorId !== named.id) : [];
    return propose(
      [...ps, ...rest].map((p) => ({ kind: k, sponsorId: p.sponsorId, partnershipId: p.id, post })),
      ctx,
      !!named,
    );
  }

  // (d) Everything else: say so honestly
  return { text: FALLBACK };
}

// ---------- Writing the draft once the user said "Entwerfen" ----------

export interface Composed {
  draft: Omit<Draft, 'id' | 'createdAt' | 'status'>;
  /** The assistant's chat reply. */
  reply: string;
}

export function compose(target: Target, ctx: Ctx): Composed {
  const { me } = ctx;
  const { kind } = target;
  const sp = sponsorOf(ctx, target.sponsorId);
  const p = target.partnershipId ? ctx.mine.find((x) => x.id === target.partnershipId) : undefined;
  const sal = salutation(sp.contact.name);
  const shared = sharedInterests(me, sp);

  if (kind === 'anfrage') {
    const affordable = me.packages
      .filter((x) => x.taken < x.slots)
      .filter((x) => (sp.offers.includes('Geld') ? true : /Material|Service/i.test(x.name)))
      .sort((a, b) => b.priceChf - a.priceChf);
    const pkg = affordable.find((x) => x.priceChf <= sp.budget.max && x.priceChf >= sp.budget.min) ?? affordable[affordable.length - 1] ?? me.packages[0];
    const firstAbout = me.about.split(/(?<=\.)\s/)[0];
    const reasonLine = shared.length
      ? `Sie fördern ${listJoin(shared.slice(0, 2))}. Darum schreibe ich Ihnen.`
      : `Wir sind wie Sie in der Region ${sp.region} zu Hause. Darum schreibe ich Ihnen.`;
    const topicLine =
      target.topic === 'turnier'
        ? 'Für unser Juniorenturnier suchen wir Partner aus der Region, die den Nachwuchs sichtbar unterstützen möchten.'
        : target.topic === 'junioren'
          ? 'Für unsere Juniorinnen und Junioren suchen wir Partner aus der Region, die den Nachwuchs sichtbar unterstützen möchten.'
          : '';
    const body = [
      `Guten Tag ${sal}`,
      `Wir sind der ${me.name} aus ${me.town}, ein ${firstAbout} ${reasonLine}`,
      topicLine,
      `Wäre unser Paket «${pkg.name}» etwas für Sie? ${pkg.summary} Der Rahmen liegt bei ${chf(pkg.priceChf)} pro Jahr, gerne passen wir es an Ihre Möglichkeiten an.`,
      `Im Gegenzug bieten wir:\n${pkg.includes.map((i) => `– ${i}`).join('\n')}`,
      'Gerne erzählen wir Ihnen mehr bei einem kurzen Treffen.',
      signOff(me),
    ]
      .filter(Boolean)
      .join('\n\n');
    const score = matchOf(me, sp).score;
    const subj = target.topic === 'turnier' ? 'Partner für unser Juniorenturnier' : target.topic === 'junioren' ? 'Partner für unseren Nachwuchs' : pkg.name;
    return {
      draft: {
        kind,
        sponsorId: sp.id,
        subject: target.topic ? `Anfrage: ${subj}` : `Anfrage: ${pkg.name} beim ${me.name}`,
        body,
        reason: `Sie haben mich darum gebeten. ${sp.name} erfüllt ${score} von 4 Kriterien.`,
        sources: [`Profil ${sp.name}`, `Ihr Paket «${pkg.name}»`, 'Ihre Angaben im Vereinsprofil'],
      },
      reply: `Ich habe eine Anfrage an ${sp.contact.name} von ${sp.name} vorbereitet: «${subj}». Sie sehen sie vor dem Versand.`,
    };
  }

  const title = p?.title ?? 'unsere Zusammenarbeit';
  const done = p?.deliverables.filter((d) => d.done) ?? [];
  const open = p?.deliverables.filter((d) => !d.done).sort((a, b) => a.due.localeCompare(b.due)) ?? [];
  const sources = p ? [`Partnerschaft «${p.title}»`, 'Erfasste Gegenleistungen'] : [`Profil ${sp.name}`];

  if (kind === 'dank' && target.post) {
    const tag = (x: string) => `#${x.replace(/[^\p{L}\p{N}]/gu, '')}`;
    const body = [
      p ? `Danke, ${sp.name}: Sie unterstützen uns als «${p.title}».` : `Danke, ${sp.name}, für Ihre Unterstützung.`,
      done.length ? `Schon umgesetzt: ${listJoin(done.map((d) => d.text))}.` : '',
      [tag(me.name), tag(me.town), tag(me.discipline)].join(' '),
    ]
      .filter(Boolean)
      .join('\n\n');
    return {
      draft: {
        kind,
        sponsorId: sp.id,
        partnershipId: p?.id,
        subject: `Instagram-Beitrag: Danke an ${sp.name}`,
        body,
        reason: 'Sie haben mich darum gebeten. Ich habe nur erfasste Leistungen erwähnt.',
        sources,
      },
      reply: `Ich habe einen Dankesbeitrag für Instagram über ${sp.name} vorbereitet. Wählen Sie noch ein Foto, dann können Sie ihn veröffentlichen.`,
    };
  }

  if (kind === 'dank') {
    const body = [
      `Guten Tag ${sal}`,
      p
        ? `Im Namen des ganzen Vereins möchte ich mich bei Ihnen bedanken. Ihre Unterstützung als «${p.title}» kommt direkt bei unseren Teams an.`
        : `Im Namen des ganzen Vereins möchte ich mich für Ihr Interesse an unserem Verein bedanken.`,
      done.length ? `Bereits umgesetzt: ${listJoin(done.map((d) => d.text))}.` : '',
      open[0] ? `Als Nächstes steht an: ${open[0].text}, bis ${dateLong(open[0].due)}.` : '',
      signOff(me),
    ]
      .filter(Boolean)
      .join('\n\n');
    return {
      draft: {
        kind,
        sponsorId: sp.id,
        partnershipId: p?.id,
        subject: `Danke für Ihre Unterstützung`,
        body,
        reason: 'Sie haben mich darum gebeten. Ich habe nur erfasste Leistungen erwähnt.',
        sources,
      },
      reply: `Ich habe einen Dankesbrief an ${sp.contact.name} von ${sp.name} vorbereitet. Sie sehen ihn vor dem Versand.`,
    };
  }

  if (kind === 'bericht') {
    const lines = [
      ...done.map((d) => `– ${d.text}: erledigt${d.proof ? ` (${d.proof.label})` : ''}`),
      ...open.map((d) => `– ${d.text}: geplant bis ${dateLong(d.due)}`),
    ];
    const body = [
      `Guten Tag ${sal}`,
      `Hier ein kurzer Zwischenstand zu unserer Partnerschaft «${title}»:`,
      lines.length ? lines.join('\n') : '– Noch keine Gegenleistungen erfasst.',
      'Wenn etwas fehlt oder Sie Fragen haben, melden Sie sich gerne.',
      signOff(me),
    ].join('\n\n');
    return {
      draft: {
        kind,
        sponsorId: sp.id,
        partnershipId: p?.id,
        subject: `Saisonbericht: ${title}`,
        body,
        reason: 'Sie haben mich darum gebeten. Reichweitenzahlen fehlen in den Belegen, darum lasse ich sie weg.',
        sources,
      },
      reply: `Ich habe einen Bericht für ${sp.name} vorbereitet, nur aus erfassten Leistungen. Zahlen zur Reichweite habe ich weggelassen, weil keine erfasst sind.`,
    };
  }

  if (kind === 'update') {
    const days = p ? daysSinceSent(p) : 0;
    const body = [
      `Guten Tag ${sal}`,
      `${days > 1 ? `Vor ${days} Tagen` : 'Vor kurzem'} haben wir Ihnen unsere Anfrage für «${title}» geschickt. Ich wollte kurz nachfragen, ob Sie Zeit hatten, sie anzuschauen.`,
      'Falls Fragen offen sind, beantworte ich sie gerne in einem kurzen Gespräch.',
      signOff(me),
    ].join('\n\n');
    return {
      draft: {
        kind,
        sponsorId: sp.id,
        partnershipId: p?.id,
        subject: `Nachfrage: ${title}`,
        body,
        reason: p ? `Sie haben mich darum gebeten. Die Anfrage ist seit ${plural(days, 'Tag', 'Tagen')} ohne Antwort.` : 'Sie haben mich darum gebeten.',
        sources: p ? [`Anfrage «${p.title}»`] : sources,
      },
      reply: `Ich habe eine freundliche Nachfrage an ${sp.contact.name} vorbereitet. Sie sehen sie vor dem Versand.`,
    };
  }

  // verlaengerung
  const ended = p ? daysFromToday(p.end) < 0 : false;
  const body = [
    `Guten Tag ${sal}`,
    p
      ? `Unsere Partnerschaft «${p.title}» ${ended ? 'ist am' : 'läuft am'} ${dateLong(p.end)} ${ended ? 'ausgelaufen' : 'aus'}. Danke für die gute Zusammenarbeit.`
      : 'Danke für die gute Zusammenarbeit.',
    'Wir würden gerne weitermachen. Passt Ihnen ein kurzer Anruf in den nächsten Wochen?',
    signOff(me),
  ].join('\n\n');
  return {
    draft: { kind, sponsorId: sp.id, partnershipId: p?.id, subject: `Weiterführung: ${title}`, body, reason: 'Sie haben mich darum gebeten.', sources },
    reply: `Ich habe einen Vorschlag zur Weiterführung an ${sp.name} vorbereitet. Beträge habe ich keine genannt, die legen Sie fest.`,
  };
}
