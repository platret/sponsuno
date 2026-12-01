// "Anfrage vorbereiten": two steps, then a draft lands in the KI-Manager. Nothing is sent from here.
// Mobbin: Rox (AI draft shown as a document beside its sources), Upwork proposal flow (pick a package, then review).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, PenLine } from 'lucide-react';
import { Dialog, KiMark, useToast } from './ui';
import { chf, chfRange } from '../lib/format';
import { matchOf } from '../lib/match';
import { navigate } from '../lib/router';
import { nowIso, uid, useStore } from '../lib/store';
import type { Draft, Package, Partnership, Seeker, Sponsor, SupportKind } from '../data/types';
import '../styles/find.css';

// ---------- Helpers shared by "Sponsoren finden" and the sponsor page ----------

/** Stages after which a new request makes sense again. */
const CLOSED = new Set(['abgeschlossen', 'abgesagt']);

/** The club's latest partnership with a firm, and whether it is still running. */
export function latestPartnership(partnerships: Partnership[], seekerId: string, sponsorId: string) {
  const p = partnerships
    .filter((x) => x.seekerId === seekerId && x.sponsorId === sponsorId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  return p ? { p, open: !CLOSED.has(p.stage) } : null;
}

/** How the club stands with a firm: new, former partner, in contact, or declined. */
export type RelationKind = 'neu' | 'frueher' | 'kontakt' | 'abgesagt';

export function relationOf(partnerships: Partnership[], drafts: Draft[], seekerId: string, sponsorId: string) {
  const rel = latestPartnership(partnerships, seekerId, sponsorId);
  const kind: RelationKind = !rel ? 'neu' : rel.open ? 'kontakt' : rel.p.stage === 'abgeschlossen' ? 'frueher' : 'abgesagt';
  // A renewal the KI-Manager already drafted and nobody sent or discarded yet
  const renewal =
    kind === 'frueher'
      ? drafts.find((d) => d.sponsorId === sponsorId && d.kind === 'verlaengerung' && d.status !== 'gesendet' && d.status !== 'verworfen')
      : undefined;
  return { rel, kind, renewal };
}

/** Packages inside the firm's budget per partnership (still available ones first). */
export function fittingPackages(me: Seeker, sp: Sponsor): Package[] {
  return me.packages.filter((k) => k.priceChf >= sp.budget.min && k.priceChf <= sp.budget.max).sort((a, b) => b.priceChf - a.priceChf);
}

export const isFull = (k: Package) => k.taken >= k.slots;

// ---------- The letter (local template; the real KI-Manager replaces this) ----------
// It should read like a thoughtful volunteer wrote it: facts from the club profile woven into sentences, no field
// values in quotes, nothing invented. Every sentence below only uses what the two profiles say.

const SUPPORT_WITH: Record<SupportKind, string> = {
  Geld: 'mit einem Geldbetrag',
  Material: 'mit Material',
  Dienstleistung: 'mit Dienstleistungen',
  Infrastruktur: 'mit Infrastruktur',
};

const REGION_IN: Record<string, string> = {
  'Zürcher Oberland': 'im Zürcher Oberland',
  'Zürcher Unterland': 'im Zürcher Unterland',
  Weinland: 'im Weinland',
  Thurgau: 'im Thurgau',
};
const inRegion = (r: string) => REGION_IN[r] ?? `in ${r}`;

/** Splits prose into sentences; "1. Liga" stays whole (no split after a digit). */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[^\d][.!?])\s+(?=[A-ZÄÖÜ])/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function listDe(xs: string[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} und ${xs[xs.length - 1]}`;
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** "Dr. Nadia Hess" → "Nadia Hess": the salutation uses the full name without a title. */
export function salutationName(name: string): string {
  return name.replace(/^(Dr\.|Prof\.)\s*/, '').trim();
}

/** Facts the letter may use, read from the club profile. Missing ones stay undefined. */
function clubFacts(me: Seeker) {
  const reach = (label: RegExp) => me.reach.find((r) => label.test(r.label))?.value;
  const parts = me.tagline.split(' · ');
  const teams = parts.find((x) => /^\d+ Teams?$/.test(x));
  const audienceParts = me.audience.split(/,\s*/).map((x) => x.replace(/\.$/, ''));
  const home = me.audience.match(/Familien (aus|in|im) ([^,.]+)/);
  const women = sentences(me.about).find((x) => /Damen|Frauen/.test(x));
  return {
    type: /(verein|club|klub|team)$/i.test(parts[0] ?? '') ? parts[0] : undefined,
    counts: parts
      .slice(1)
      .filter((x) => /^\d/.test(x))
      .map((x) => x.replace(/Mitglieder$/, 'Mitgliedern').replace(/Sänger$/, 'Sängern')),
    members: reach(/^Mitglieder$/),
    teams: teams?.replace(/ Teams?$/, ''),
    homeGames: reach(/^Heimspiele/),
    spectators: reach(/^Zuschauer/),
    instagram: reach(/^Instagram$/),
    youth: me.about.match(/davon (\w+) im Nachwuchs/)?.[1],
    volunteers: me.about.match(/(rund \d+) Ehrenamtlichen/)?.[1],
    hall: me.about.match(/in der (Halle [A-ZÄÖÜ][\wäöü-]+)/)?.[1],
    women: women?.replace(/^Die /, 'Unsere '),
    homePlace: home ? `${home[1] === 'aus' ? 'in' : home[1]} ${home[2]}` : undefined,
    youngPeople: audienceParts.find((x) => /^Jugendliche/.test(x)),
    staffTraining: me.packages.some((k) => k.includes.some((i) => /Mitarbeitenden/.test(i))),
  };
}
type Facts = ReturnType<typeof clubFacts>;

/** What the firm cares about, as a verb phrase after "weil Sie …". */
function interestPhrase(t: string, me: Seeker): string {
  if (t === me.discipline) return `${t} unterstützen`;
  switch (t) {
    case 'Nachwuchs':
      return 'sich für den Nachwuchs einsetzen';
    case 'Frauensport':
      return 'Frauensport fördern';
    case 'Teamsport':
      return 'den Teamsport unterstützen';
    case 'Breitensport':
      return 'den Breitensport unterstützen';
    case 'Kultur':
      return 'die Kultur fördern';
    default:
      return `${t} fördern`;
  }
}

/** A sentence that backs a shared interest with a fact from the profile. */
function interestFact(t: string, f: Facts): string | undefined {
  if (t === 'Nachwuchs' && f.youth && f.teams) return `${cap(f.youth)} unserer ${f.teams} Teams sind Nachwuchsteams.`;
  if (t === 'Frauensport' && f.women) return f.women;
  return undefined;
}

/** One natural sentence per firm goal, tied to the club's facts. Goals without a fitting fact are skipped. */
function goalSentence(goal: string, me: Seeker, sp: Sponsor, f: Facts, used: Set<string>): string | undefined {
  const where = sp.region === me.region ? ', also genau dort, wo Sie Kundschaft suchen' : `, nicht weit von ${sp.town}`;
  const people = f.members ? `Unsere ${f.members} Mitglieder und ihre Familien` : 'Unsere Mitglieder und ihre Familien';
  const audienceLine = `${people} wohnen ${f.homePlace ?? `in ${me.town} und Umgebung`}${where}.`;
  const crowd =
    f.homeGames && f.spectators
      ? `Zu unseren ${f.homeGames} Heimspielen pro Saison kommen jeweils ${f.spectators} Zuschauerinnen und Zuschauer${f.hall ? ` in die ${f.hall}` : ''}.`
      : f.instagram
        ? `Auf Instagram folgen uns ${f.instagram.replace(/ Follower$/, ' Personen')}.`
        : undefined;
  switch (goal) {
    case 'Neue Kundschaft':
    case 'Neue Kundschaft im Quartier':
    case 'Kundschaft bei Familien':
    case 'Familien als Kundschaft':
      return audienceLine;
    case 'Junge Kundschaft':
      return f.youngPeople ? `Zu uns gehören viele ${f.youngPeople} und ihre Eltern.` : audienceLine;
    case 'Lernende gewinnen':
      return me.themes.includes('Nachwuchs')
        ? 'Viele unserer Juniorinnen und Junioren stehen kurz vor der Berufswahl. Bei uns lernen sie Ihren Betrieb früh kennen.'
        : undefined;
    case 'Mitarbeitende einbinden':
    case 'Arbeitgeber-Marke stärken':
      return f.staffTraining
        ? 'Gerne laden wir Ihre Mitarbeitenden zu einem gemeinsamen Training ein.'
        : f.homeGames
          ? 'Gerne laden wir Ihre Mitarbeitenden an eines unserer Heimspiele ein.'
          : 'Gerne laden wir Ihre Mitarbeitenden an einen unserer Anlässe ein.';
    case 'Bekanntheit in der Region':
    case 'Bekanntheit im Oberland':
    case 'Regionale Marke stärken':
    case 'Präsenz an Anlässen':
    case 'Präsenz bei Sportlerinnen und Sportlern':
      return crowd;
    case 'Verankerung in der Region':
    case 'Verankerung im Dorf':
    case 'Verankerung in der Stadt':
    case 'Vertrauen in der Region':
    case 'Gesellschaftliches Engagement zeigen':
      return f.volunteers
        ? `Unser Verein wird von ${f.volunteers} Ehrenamtlichen getragen. Ihr Beitrag kommt direkt bei den Menschen in ${me.town} an.`
        : `Ihr Beitrag kommt direkt bei den Menschen in ${me.town} an.`;
    case 'Vereine als Kundschaft':
      return f.teams ? `Mit ${f.teams} Teams wissen wir aus eigener Erfahrung, was Vereine brauchen.` : undefined;
    case 'Sportlerinnen und Sportler als Kundschaft':
    case 'Neue Mitglieder':
      return f.members ? `Bei uns treiben ${f.members} Mitglieder regelmässig Sport${f.teams ? `, verteilt auf ${f.teams} Teams` : ''}.` : undefined;
    case 'Frauen in Technik und Sport fördern':
      if (!f.women || !me.themes.includes('Nachwuchs')) return undefined;
      return used.has(f.women)
        ? 'Die Spielerinnen sind Vorbilder für die Mädchen in unserem Nachwuchs.'
        : `${f.women.replace(/\.$/, '')}, ein Vorbild für die Mädchen in unserem Nachwuchs.`;
    case 'Fachwissen zeigen':
    case 'Gesundheit fördern':
      return 'Gerne geben wir Ihnen Gelegenheit, Ihr Fachwissen bei uns weiterzugeben, zum Beispiel in einem Training oder an einem Elternabend.';
    case 'Testfahrten und Rückmeldungen':
      return 'Und wenn Sie Rückmeldungen zu Ihren Produkten suchen: Bei uns finden Sie viele, die gerne testen und ehrlich sagen, was sie denken.';
    default:
      return undefined;
  }
}

interface Choice {
  pkg: Package | null;
  amount: number;
  support: SupportKind;
  note: string;
}

export function writeRequest(me: Seeker, sp: Sponsor, c: Choice): { subject: string; body: string; gives: string[] } {
  const m = matchOf(me, sp);
  const f = clubFacts(me);
  const value = c.pkg ? c.pkg.priceChf : c.amount;
  const gives = c.pkg ? c.pkg.includes : [...me.packages].sort((a, b) => a.priceChf - b.priceChf)[0]?.includes ?? [];
  // Each fact appears once, even when two goals point to it.
  const used = new Set<string>();
  const once = (x: string | undefined) => {
    if (!x || used.has(x)) return undefined;
    used.add(x);
    return x;
  };

  // 1. Who writes
  const intro: string[] = [];
  if (me.kind === 'athlet') {
    intro.push(`Mein Name ist ${me.name}, ich lebe in ${me.town} und bin im ${me.discipline} unterwegs.`);
  } else {
    intro.push(`Mein Name ist ${me.contact.name}, ich kümmere mich beim ${me.name} um das Sponsoring.`);
    if (f.type) intro.push(`Wir sind ein ${f.type} aus ${me.town}${f.counts.length ? ` mit ${listDe(f.counts)}` : ''}.`);
  }

  // 2. Why this firm: region and shared interests, a fact that backs them, then one or two of the firm's goals
  const region = m.criteria.find((x) => x.key === 'region')?.state;
  const rank = (t: string) => (t === 'Nachwuchs' ? 0 : t === 'Frauensport' ? 1 : t === me.discipline ? 2 : 3);
  const shared = [...(sp.interests.includes(me.discipline) ? [me.discipline] : []), ...me.themes.filter((t) => sp.interests.includes(t))]
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 2);
  const because: string[] = [];
  if (region === 'match') because.push(`wie wir ${inRegion(sp.region)} zu Hause sind`);
  else if (region === 'partial') because.push(`in ${sp.town} nicht weit von uns zu Hause sind`);
  because.push(...shared.map((t) => interestPhrase(t, me)));
  const why: string[] = [];
  if (because.length) why.push(`Ich schreibe Ihnen, weil Sie ${listDe(because)}.`);
  const backing = shared.map((t) => interestFact(t, f)).find(Boolean);
  if (backing) why.push(once(backing)!);
  why.push(
    ...sp.goals
      .map((g) => once(goalSentence(g, me, sp, f, used)))
      .filter((x): x is string => !!x)
      .slice(0, 2),
  );
  // Without a better fact, the women's team sentence still belongs in the introduction.
  if (f.women && !used.has(f.women) && me.kind !== 'athlet') intro.push(f.women);

  // 3. The ask
  const withWhat = SUPPORT_WITH[c.support];
  const ask = c.pkg
    ? `Konkret möchten wir Ihnen unser Paket ${c.pkg.name} vorschlagen. Es hat einen Wert von ${chf(value)} pro Jahr${
        c.support === 'Geld' ? '.' : `, den Sie gerne ganz oder teilweise ${withWhat} leisten können.`
      }`
    : c.support === 'Geld'
      ? `Konkret fragen wir Sie an, ob Sie uns mit ${chf(value)} pro Jahr unterstützen könnten.`
      : `Konkret fragen wir Sie an, ob Sie uns ${withWhat} im Wert von etwa ${chf(value)} pro Jahr unterstützen könnten.`;

  const giveLines = gives.map((g) => `– ${g}${/Instagram/.test(g) && f.instagram ? ` (${f.instagram})` : ''}`);
  const visit =
    f.homeGames && f.hall
      ? `Haben Sie Lust, uns an einem Heimspiel in der ${f.hall} zu besuchen? Gerne erzählen wir Ihnen dort oder bei einem Kaffee mehr.`
      : 'Gerne erzählen wir Ihnen bei einem kurzen Treffen mehr.';

  const body = [
    `Guten Tag ${salutationName(sp.contact.name)}`,
    intro.join(' '),
    why.join(' '),
    ...(c.note.trim() ? [c.note.trim()] : []),
    ask,
    `${c.pkg ? 'Im Gegenzug bieten wir Ihnen:' : 'Als Gegenleistung könnten wir Ihnen zum Beispiel Folgendes bieten, gerne passen wir es an Ihre Wünsche an:'}\n${giveLines.join('\n')}`,
    visit,
    `Freundliche Grüsse\n${me.contact.name}\n${me.contact.role}, ${me.name}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const subject = `Anfrage: ${c.pkg ? c.pkg.name : `Unterstützung ${withWhat}`} · ${me.name}`;
  return { subject, body, gives };
}

// ---------- Dialog ----------

/** packageId for "Eigener Vorschlag". */
export const CUSTOM_PACKAGE = '__eigener';
const CUSTOM = CUSTOM_PACKAGE;

/**
 * Opens on a firm, optionally with a package preselected. With `partnershipId` the draft is linked to that existing
 * partnership (for example an Entwurf without a letter yet) instead of creating a second one.
 */
export function RequestDialog({
  sponsorId,
  packageId,
  partnershipId,
  onClose,
}: {
  sponsorId: string;
  packageId?: string;
  partnershipId?: string;
  onClose: () => void;
}) {
  const { state, me, sponsor, dispatch } = useStore();
  const toast = useToast();
  const sp = sponsor(sponsorId);

  // Dialog re-runs its focus effect when onClose changes; keep one stable callback.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const close = useCallback(() => closeRef.current(), []);

  const fits = useMemo(() => (sp ? fittingPackages(me, sp) : []), [me, sp]);
  const offers = sp?.offers ?? [];
  const defaultSupport: SupportKind = offers.find((o) => me.needs.includes(o)) ?? offers[0] ?? 'Geld';
  // Suggest a package in the lower half of the firm's budget: an easy yes beats an ambitious no.
  const open = fits.filter((k) => !isFull(k));
  const mid = sp ? (sp.budget.min + sp.budget.max) / 2 : 0;
  const defaultPkg = packageId ?? open.find((k) => k.priceChf <= mid)?.id ?? open[open.length - 1]?.id ?? CUSTOM;

  const [step, setStep] = useState<1 | 2>(1);
  const [pkgId, setPkgId] = useState<string>(defaultPkg);
  const [amount, setAmount] = useState<string>(sp ? String(Math.round((sp.budget.min + sp.budget.max) / 2 / 500) * 500) : '1000');
  const [support, setSupport] = useState<SupportKind>(defaultSupport);
  const [note, setNote] = useState('');
  const [writing, setWriting] = useState(false);

  useEffect(() => {
    if (step !== 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setWriting(false);
      return;
    }
    setWriting(true);
    const t = window.setTimeout(() => setWriting(false), 900);
    return () => window.clearTimeout(t);
  }, [step]);

  if (!sp) return null;

  const pkg = me.packages.find((k) => k.id === pkgId) ?? null;
  const overBudget = (k: Package) => k.priceChf > sp.budget.max;
  // Fitting packages first, then smaller ones, then those above the firm's budget; booked-out ones last.
  const order = (k: Package) => (isFull(k) ? 3 : fits.includes(k) ? 0 : overBudget(k) ? 2 : 1);
  const pkgs = [...me.packages].sort((a, b) => order(a) - order(b) || b.priceChf - a.priceChf);
  const existing = partnershipId ? state.partnerships.find((x) => x.id === partnershipId && x.sponsorId === sponsorId) : undefined;
  const amountNum = Math.max(0, Math.round(Number(amount.replace(/[’'\s]/g, '')) || 0));
  const customInvalid = !pkg && amountNum < 100;
  const letter = writeRequest(me, sp, { pkg, amount: amountNum, support, note });
  const m = matchOf(me, sp);
  const met = m.criteria.filter((c) => c.state === 'match').map((c) => c.label);

  function save() {
    if (!sp) return;
    const value = pkg ? pkg.priceChf : amountNum;
    const pId = existing?.id ?? uid('p');
    const draftId = uid('k');
    const at = nowIso();
    const partnership: Partnership = {
      id: pId,
      seekerId: me.id,
      sponsorId: sp.id,
      stage: 'entwurf',
      title: pkg ? pkg.name : `Unterstützung mit ${support}`,
      support,
      valueChf: value,
      start: '2027-01-01',
      end: '2027-12-31',
      nextStep: 'Entwurf prüfen und senden',
      deliverables: letter.gives.map((text) => ({ id: uid('d'), text, due: '2027-01-31', done: false })),
      timeline: [{ id: uid('t'), at, by: 'ki', kind: 'ki', text: 'Anfrage entworfen' }],
      updatedAt: at,
    };
    const draft: Draft = {
      id: draftId,
      kind: 'anfrage',
      sponsorId: sp.id,
      partnershipId: pId,
      subject: letter.subject,
      body: letter.body,
      reason: `${met.length ? `${sp.name} passt bei ${listDe(met)}. ` : ''}Ich habe die Anfrage aus Ihrem Paket und dem Firmenprofil geschrieben.`,
      sources: [`Profil ${sp.name}`, pkg ? `Ihr Paket «${pkg.name}»` : `Ihr Vorschlag: ${chf(value)}`],
      status: 'neu',
      createdAt: at,
    };
    if (!existing) dispatch({ type: 'createPartnership', partnership });
    dispatch({ type: 'addDraft', draft });
    close();
    navigate(`/ki-manager/${draftId}`);
    toast('Entwurf gespeichert. Nichts wurde gesendet.');
  }

  const footer =
    step === 1 ? (
      <>
        <button type="button" className="btn btn-quiet find-req-sec" onClick={close}>
          Abbrechen
        </button>
        <button type="button" className="btn btn-primary find-req-cta" disabled={customInvalid} onClick={() => setStep(2)}>
          <PenLine /> Entwurf schreiben lassen
        </button>
      </>
    ) : (
      <>
        <button type="button" className="btn btn-quiet find-req-back" onClick={() => setStep(1)}>
          <ArrowLeft /> Zurück
        </button>
        <button type="button" className="btn btn-primary find-req-cta" disabled={writing} onClick={save}>
          Entwurf speichern und prüfen
        </button>
      </>
    );

  return (
    <Dialog
      wide
      title={`Anfrage an ${sp.name}`}
      description={step === 1 ? 'Schritt 1 von 2 · Was möchten Sie anfragen?' : 'Schritt 2 von 2 · Entwurf prüfen'}
      onClose={close}
      footer={footer}
    >
      <ol className="find-req-steps" aria-label="Fortschritt">
        <li aria-current={step === 1 ? 'step' : undefined} data-done={step > 1}>
          Paket und Art der Hilfe
        </li>
        <li aria-current={step === 2 ? 'step' : undefined}>Entwurf</li>
      </ol>

      {step === 1 ? (
        <>
          <fieldset className="find-req-set">
            <legend className="find-req-legend">
              Paket <span className="muted">· Budget der Firma {chfRange(sp.budget)} pro Partnerschaft</span>
            </legend>
            <div className="find-req-pkgs">
              {pkgs.map((k) => {
                const full = isFull(k);
                const fit = fits.includes(k);
                const over = overBudget(k);
                return (
                  <label key={k.id} className="find-req-pkg" data-checked={pkgId === k.id} data-disabled={full}>
                    <input type="radio" name="pkg" value={k.id} checked={pkgId === k.id} disabled={full} onChange={() => setPkgId(k.id)} />
                    <span className="find-req-pkg-main">
                      <span className="find-req-pkg-top">
                        <span className="find-req-pkg-name">{k.name}</span>
                        <span className="num find-req-pkg-price">{chf(k.priceChf)}</span>
                      </span>
                      <span className="find-req-pkg-sum">{k.summary}</span>
                      <span className="find-req-pkg-meta">
                        {full ? (
                          <span className="tag">Ausgebucht</span>
                        ) : fit ? (
                          <span className="tag tag-ok">Im Budget der Firma</span>
                        ) : over ? (
                          <span className="tag tag-warn">Über dem Budget der Firma</span>
                        ) : null}
                        <span className="find-req-pkg-slots muted">
                          {k.slots - k.taken} von {k.slots} frei
                        </span>
                      </span>
                    </span>
                  </label>
                );
              })}
              <label className="find-req-pkg" data-checked={pkgId === CUSTOM}>
                <input type="radio" name="pkg" value={CUSTOM} checked={pkgId === CUSTOM} onChange={() => setPkgId(CUSTOM)} />
                <span className="find-req-pkg-main">
                  <span className="find-req-pkg-top">
                    <span className="find-req-pkg-name">Eigener Vorschlag</span>
                  </span>
                  <span className="find-req-pkg-sum">Sie nennen einen Betrag, die Gegenleistungen stimmen Sie danach ab.</span>
                </span>
              </label>
            </div>
            {pkg && overBudget(pkg) && (
              <p className="find-req-over" role="status">
                {chf(pkg.priceChf)} liegt über dem, was {sp.name} meist vergibt ({chfRange(sp.budget)}). Ein kleineres Paket hat bessere Chancen.
              </p>
            )}
            {pkgId === CUSTOM && (
              <label className="field find-req-amount">
                <span>Betrag pro Jahr</span>
                <span className="find-req-chf">
                  <span aria-hidden="true">CHF</span>
                  <input
                    className="input num"
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    aria-describedby="find-req-amount-hint"
                    aria-invalid={customInvalid}
                  />
                </span>
                <span id="find-req-amount-hint" className="field-hint">
                  {customInvalid ? 'Bitte mindestens CHF 100 eingeben.' : `Die Firma vergibt meist ${chfRange(sp.budget)}.`}
                </span>
              </label>
            )}
          </fieldset>

          <fieldset className="find-req-set">
            <legend className="find-req-legend">
              Art der Hilfe <span className="muted">· was {sp.name} anbietet</span>
            </legend>
            <div className="chips" role="radiogroup" aria-label="Art der Hilfe">
              {offers.map((o) => (
                <button key={o} type="button" role="radio" aria-checked={support === o} className="chip" data-active={support === o} onClick={() => setSupport(o)}>
                  {o}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="field">
            <span>
              Persönliche Notiz <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
            </span>
            <textarea
              className="textarea find-req-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Zum Beispiel: Zwei Ihrer Lernenden spielen bei uns in der U18."
            />
            <span className="field-hint">Ich baue die Notiz in den Entwurf ein.</span>
          </label>
        </>
      ) : writing ? (
        <div className="find-req-writing" role="status">
          <KiMark>Der KI-Manager schreibt einen Entwurf</KiMark>
          <p className="muted small">Ich nutze Ihr Profil, das Profil von {sp.name} und Ihre Auswahl.</p>
          <div className="find-req-skel" aria-hidden="true">
            <i style={{ width: '38%' }} />
            <i style={{ width: '92%' }} />
            <i style={{ width: '84%' }} />
            <i style={{ width: '70%' }} />
            <i style={{ width: '88%' }} />
            <i style={{ width: '46%' }} />
          </div>
        </div>
      ) : (
        <div className="find-req-preview">
          <div className="find-req-ki">
            <KiMark>KI-Manager</KiMark>
            <p className="small">
              Ich habe einen Entwurf vorbereitet. Prüfen Sie ihn in Ruhe. Ich sende nichts ohne Ihre Freigabe.
            </p>
          </div>
          <article className="find-req-letter" aria-label="Entwurf der Anfrage">
            <div className="find-req-letter-head">
              <span className="label">Betreff</span>
              <p className="strong">{letter.subject}</p>
              <p className="xs muted">
                An {sp.contact.name}, {sp.contact.role} · {sp.name}
              </p>
            </div>
            <div className="find-req-letter-body">{letter.body}</div>
          </article>
          <div className="find-req-sources">
            <span className="label">Grundlage</span>
            <ul className="tags">
              <li className="tag tag-soft">Profil {sp.name}</li>
              <li className="tag tag-soft">{pkg ? `Ihr Paket «${pkg.name}»` : `Ihr Vorschlag: ${chf(amountNum)}`}</li>
              <li className="tag tag-soft">Ihre Reichweite im Profil</li>
            </ul>
          </div>
        </div>
      )}
    </Dialog>
  );
}
