// All visible copy of the landing page lives here. Rules for writing it are in AGENTS.md (Swiss spelling,
// formal "Sie", nothing presented as decided or working that the team has not decided or built).

import { pageMeta } from './pages';

// Main navigation: one list for the landing page header (Header, MobileMenu) and the static pages (PageHeader).
// Since 2026-11-25 (owner: "just the main page for now") only landing page sections, in page order: siteHref() in
// lib/links.ts keeps them plain anchors on the landing page and makes them /#… on the legal and notice pages.
export const nav: FooterLink[] = [
  { href: '#ablauf', label: 'So funktioniert es' },
  { href: 'preise/', label: 'Preise' },
  { href: '#team', label: 'Über uns' },
  { href: '#fragen', label: 'Fragen' },
];

/** Screen-reader note after a link that opens in a new tab (lib/links.ts → NEW_TAB) */
export const newTabHint = ' (öffnet in neuem Tab)';

export const cta = {
  waitlist: 'Auf die Warteliste',
  waitlistShort: 'Warteliste',
};

// Parked (not built, AGENTS.md → "Parked (not built)"): the clickable product preview (demo/, src/demo/) and the page
// for companies. These links are used only by parked pages (guides, /fuer-firmen/, /ki-manager/); never link them from
// a published page (check-dist fails on a link to a file that is not in dist/).
// The preview itself says "Beispieldaten" in its banner, so links to it carry no extra note.
export const demo = {
  href: 'demo/',
  link: 'Produktvorschau ansehen',
};

// The sponsor's side of the demo and the page for companies (parked, see above).
export const cockpitLink: FooterLink = { href: 'demo/#/sponsor', label: 'Sponsor-Cockpit ansehen' };
export const firmsLink: FooterLink = { href: pageMeta('fuer-firmen').path, label: 'Sponsuno für Firmen' };

export type Role = 'athlete' | 'sportverein' | 'kulturverein' | 'sponsor';

/** The two landing pages: firms, or athletes and clubs. The role chosen in the opening decides (Hero.tsx, lib/side.ts). */
export type Side = 'sponsor' | 'seeker';
/** The three answers of the opening question; a culture club picks its own role in the waitlist */
export type Entry = Exclude<Role, 'kulturverein'>;

// Opening and role question (Hero.tsx): the owner's prototype of 2026-12-20, copied as it is
export const hero = {
  // The landing page's one launch signal (AGENTS.md, copy rules): confident, no date.
  badge: 'Bald verfügbar in der Deutschschweiz',
  titleStart: 'Gemeinsam',
  titleAccent: 'Siege',
  titleEnd: 'feiern.',
  // Before the choice
  lead: 'Sponsuno bringt Firmen mit Sportlerinnen, Sportlern und Vereinen aus ihrer Region zusammen.',
  question: 'Wie möchten Sie Sponsuno nutzen?',
  choices: [
    { role: 'sponsor', label: 'Als Firma sponsern' },
    { role: 'athlete', label: 'Als Sportlerin oder Sportler starten' },
    { role: 'sportverein', label: 'Als Verein Sponsoren finden' },
  ] satisfies { role: Entry; label: string }[],
  // Under the question, for everyone who does not know Sponsuno yet or does not want to choose (2026-12-20): both
  // sides in one text
  how: {
    title: 'So funktioniert es',
    items: [
      { title: 'Beide Seiten stellen sich vor', text: 'Firmen geben an, wo und womit sie unterstützen möchten. Sportlerinnen, Sportler und Vereine zeigen, was sie vorhaben und was sie dafür brauchen.' },
      { title: 'Sponsuno schlägt vor, wer zusammenpasst', text: 'Dafür vergleicht Sponsuno Region, Budget, Branche und Art der Unterstützung: Geld, Material oder Dienstleistungen.' },
      { title: 'Sie vereinbaren die Partnerschaft', text: 'Sie lernen sich kennen und halten gemeinsam fest, was jede Seite gibt und was sie dafür bekommt.' },
    ],
  },
  links: [
    { href: 'impressum/', label: 'Impressum' },
    { href: 'datenschutz/', label: 'Datenschutz' },
    { href: 'impressum/#urheberrecht', label: 'Symbolbilder und Bildnachweise' },
  ],
  // After it
  leads: {
    sponsor: 'Finden Sie Sportlerinnen, Sportler und Vereine in Ihrer Region, die zu Ihrer Firma und Ihrem Budget passen.',
    seeker: 'Finden Sie Firmen aus Ihrer Region, die Sie oder Ihren Verein mit Geld, Material oder Dienstleistungen unterstützen.',
  } satisfies Record<Side, string>,
  example: 'Beispiel ansehen',
  down: 'Weiter nach unten',
  // Header and menu: back to the question
  switchTo: { sponsor: 'Ich suche Sponsoren', seeker: 'Ich möchte sponsern' } satisfies Record<Side, string>,
};

// Fictional example for the match card on the story stage ("Ein Match" step). Keep the label whenever this changes:
// it is the card's one "Beispieldaten" label. The photo is a stock photo (Pexels, see photoCredits), not the person
// described; the label covers it, the credit is in the Impressum.
export const match = {
  label: 'Beispieldaten',
  athlete: {
    role: 'Sucht Unterstützung',
    name: 'Langstrecken-Mountainbikerin',
    meta: 'Zürcher Oberland',
    need: 'Material und Reisekosten',
  },
  sponsor: { role: 'Möchte sponsern', mark: 'V', name: 'Velogeschäft', meta: 'Zürcher Oberland', need: 'Material und Saisonbeitrag' },
  criteria: ['Region', 'Unterstützung', 'Branche', 'Budget'],
  result: 'Passt in 4 von 4 Kriterien',
};

// Not rendered since 2026-12-09 (option 5; HeroBoard.tsx is gone). The hero's match board (HeroBoard.tsx, «Anpfiff», 2026-12-07): the planned product running by itself on fictional
// example data, from the sponsor's side (the page speaks to firms since 2026-12-02): a regional firm, five projects
// from its region, settling on the one that fits in all four criteria. One "Beispieldaten" label on the board (copy
// rule 6); the screen-reader text says it is an example. Criteria order is always Region, Unterstützung, Branche,
// Budget; each state is 'yes' (fits), 'part' (partly) or 'no'. The first project is the match the board settles on.
export type Fit = 'yes' | 'part' | 'no';
export const heroBoard = {
  label: 'Beispieldaten',
  a11y: 'Vorschau mit Beispieldaten: Sponsuno prüft für ein Velogeschäft aus dem Zürcher Oberland fünf Projekte aus der Region nach Region, Unterstützung, Branche und Budget und schlägt eine Langstrecken-Mountainbikerin vor, die in allen vier Kriterien passt.',
  tabs: ['Vorschläge', 'Anfragen', 'Profil'],
  profile: {
    title: 'Ihr Engagement',
    mark: 'V',
    name: 'Velogeschäft',
    meta: 'Wetzikon, Zürcher Oberland',
    rows: [
      { k: 'Region', v: 'Zürcher Oberland' },
      { k: 'Unterstützung', v: 'Material und Saisonbeitrag' },
      { k: 'Interesse', v: 'Velo, Ausdauersport, Jugend' },
    ],
  },
  list: { title: 'Projekte im Zürcher Oberland', checking: 'prüft …', checked: (n: number) => `${n} geprüft` },
  criteria: match.criteria,
  firms: [
    { mark: 'L', name: match.athlete.name, place: 'Hinwil', branch: 'Velo, Ausdauer', support: 'Material', budget: 'Saisonbeitrag', fit: ['yes', 'yes', 'yes', 'yes'] as Fit[] },
    { mark: 'U', name: 'Unihockeyverein', place: 'Uster', branch: 'Jugend, Teamsport', support: 'Trikots', budget: 'Saisonbeitrag', fit: ['yes', 'part', 'yes', 'yes'] as Fit[] },
    { mark: 'T', name: 'Turnverein', place: 'Rüti ZH', branch: 'Breitensport', support: 'Turnfest', budget: 'Teilbeitrag', fit: ['yes', 'part', 'part', 'yes'] as Fit[] },
    { mark: 'M', name: 'Musikgesellschaft', place: 'Pfäffikon ZH', branch: 'Kultur', support: 'Instrumente', budget: 'Saisonbeitrag', fit: ['yes', 'no', 'no', 'yes'] as Fit[] },
    { mark: 'T', name: 'Theaterverein', place: 'Bauma', branch: 'Kultur', support: 'Bühnentechnik', budget: 'Jahresbeitrag', fit: ['yes', 'no', 'no', 'part'] as Fit[] },
  ],
  card: {
    label: 'Match-Vorschlag',
    result: (n: number) => `Passt in ${n} von 4 Kriterien`,
    action: 'Kontakt aufnehmen',
  },
  score: (n: number) => `${n}/4`,
};

// Not rendered since 2026-12-09 (option 5). The closing scene of the waitlist (WaitlistMatch.tsx, 2026-12-07): the hero board's match card returns beside the
// form and follows the chosen role, each with a fictional pair from a real region (same pairs as story.pairs). One
// "Beispieldaten" label; the card is decorative (aria-hidden) apart from that label being part of it.
export const waitlistMatch = {
  label: 'Beispieldaten',
  kicker: 'Match-Vorschlag',
  result: 'Passt in 4 von 4 Kriterien',
  roles: {
    athlete: { mark: 'V', name: 'Velogeschäft', place: 'Wetzikon', values: ['Zürcher Oberland', 'Material', 'Velo und Sport', 'Saisonbeitrag'] },
    sportverein: { mark: 'G', name: 'Garage', place: 'Lyss', values: ['Seeland', 'Trikots', 'Mobilität', 'Saisonbeitrag'] },
    kulturverein: { mark: 'S', name: 'Schreinerei', place: 'Langnau i. E.', values: ['Emmental', 'Bühnenbau', 'Handwerk', 'Jahresbeitrag'] },
    sponsor: { mark: 'T', name: 'Theaterverein', place: 'Andelfingen', values: ['Zürcher Weinland', 'Programmheft', 'Kultur', 'Kleinbetrag'] },
  } satisfies Record<Role, { mark: string; name: string; place: string; values: string[] }>,
};

export const proof = {
  // D1 redesign: one large statement (after «Erfolge, die man teilt.» since option 2) (the handbook's own sentence, page 01, with culture named, copy
  // rule 7); the accent is one word in Bernstein dunkel.
  statementStart: 'Sie entscheiden, was zu Ihrer Firma ',
  statementAccent: 'passt',
  statementEnd: ': nach Region, Budget, Branche und Art der Unterstützung.',
  items: [
    'Für Sport und Kultur in der Deutschschweiz',
    'Unterstützung mit Geld, Material oder Dienstleistungen',
    'Start ohne Abo',
  ],
};

// Not rendered since 2026-12-07 (replaced by impact). «Für wen» (Audience.tsx, redrawn 2026-11-25: drawings instead of stock photos, Mobbin references Mural and Maze):
// four cards, each with a drawing (audienceArt.tsx), the group, one sentence and a link that preselects the waitlist
// role. Culture clubs keep their own card (copy rule 7).
export const audience = {
  title: 'Für wen Sponsuno gemacht ist',
  intro: 'Für alle, die in ihrer Region Sponsoren finden oder selbst sponsern möchten, im Sport wie in der Kultur.',
  items: [
    {
      role: 'athlete' as Role,
      label: 'Sportlerinnen und Sportler',
      text: 'Sie trainieren neben Ausbildung oder Beruf und suchen Unterstützung für Material, Startgelder oder Reisen.',
      cta: 'Als Sportlerin oder Sportler eintragen',
    },
    {
      role: 'sportverein' as Role,
      label: 'Sportvereine',
      text: 'Ehrenamtliche Vorstände, die Partner für Trikots, Trainingslager oder Turniere suchen.',
      cta: 'Als Sportverein eintragen',
    },
    {
      role: 'kulturverein' as Role,
      label: 'Kulturvereine',
      text: 'Musikgesellschaften, Chöre und Theatervereine, die Instrumente, Kostüme oder Aufführungen finanzieren müssen.',
      cta: 'Als Kulturverein eintragen',
    },
    {
      role: 'sponsor' as Role,
      label: 'Firmen aus der Region',
      text: 'Gewerbe und KMU, die sich vor Ort engagieren möchten: mit Geld, Material oder Dienstleistungen.',
      cta: 'Als Firma eintragen',
    },
  ],
};

export const impact = {
  label: 'Engagement vor Ort',
  title: 'Erfolge, die man teilt.',
  intro: 'Der erste Start, ein Turnier vor heimischem Publikum oder der Applaus nach dem Konzert: Mit Ihrem Engagement helfen Sie mit, dass solche Momente möglich werden.',
  items: [
    { title: 'Ein Start, der lange vorbereitet wurde', text: 'Mit Ausrüstung, Startgeldern oder Reisekosten unterstützen Sie Sportlerinnen und Sportler.', alt: 'Eine Person läuft auf einem grünen Bergweg.' },
    { title: 'Ein Ziel für das ganze Team', text: 'Mit Material oder einem Beitrag zum Trainingslager stärken Sie einen Sportverein in Ihrer Nähe.', alt: 'Drei Menschen paddeln gemeinsam auf ruhigem Wasser.' },
    { title: 'Ein Auftritt für die ganze Gemeinde', text: 'Mit Instrumenten, Technik oder einem Beitrag zur Aufführung fördern Sie Kultur vor Ort.', alt: 'Eine Gruppe in Tracht spielt Posaune.' },
  ],
};

export const sponsorDecisions = {
  label: 'Vor dem Sponsoring',
  title: 'Was passt zu Ihrer Firma?',
  intro: 'Ob Sie zum ersten Mal sponsern oder Ihr Engagement ausbauen: Drei Fragen helfen bei der Wahl.',
  items: [
    { title: 'Wo möchten Sie sich engagieren?', text: 'Unterstützen Sie Menschen und Vereine dort, wo auch Ihre Firma verwurzelt ist.' },
    { title: 'Was können Sie beitragen?', text: 'Ein Saisonbeitrag, passende Ausrüstung oder eine Dienstleistung: Legen Sie fest, welche Unterstützung für Ihre Firma sinnvoll ist.' },
    { title: 'Was möchten Sie gemeinsam erreichen?', text: 'Vereinbaren Sie ein konkretes Ziel und passende Gegenleistungen, bevor Sie zusagen. So wissen beide Seiten, woran sie sind.' },
  ],
};

// Option 2 (2026-12-07, after Construct's `furnace` feature trio): each of the three questions gets a small example
// screen above it (Problem.tsx). Fictional and generic; the section carries one «Beispieldaten» label for all three.
export const decisionScreens = {
  label: 'Beispieldaten',
  region: { field: 'Zürcher Oberland', places: [['Wetzikon', 'Unihockey'], ['Hinwil', 'Mountainbike'], ['Rüti ZH', 'Musikgesellschaft']] },
  support: [['Saisonbeitrag', true], ['Ausrüstung', true], ['Dienstleistung', false]] as [string, boolean][],
  goal: ['Gemeinsames Ziel', 'Gegenleistungen', 'Zusage'],
};

export const problem = {
  title: 'Heute kostet Sponsoring vor allem Zeit und Kontakte.',
  intro: 'Das haben uns vier Sportlerinnen und Sportler und ein Tennistrainer im Herbst 2026 erzählt. Drei Punkte kamen mehrfach zur Sprache.',
  items: [
    {
      title: 'Ohne Kontakte kein Zugang',
      text: 'Wer niemanden kennt, weiss nicht, welche Firma Interesse hat und wer dort zuständig ist. Bei mehreren Befragten kamen die Sponsoren vor allem aus dem Bekanntenkreis.',
    },
    {
      title: 'Der Aufwand läuft neben Training und Ehrenamt',
      text: 'Dossiers schreiben, Anfragen verschicken, Absagen einstecken und Partner betreuen. All das passiert in der freien Zeit.',
    },
    {
      title: 'Was beide Seiten erwarten, bleibt offen',
      text: 'Gegenleistungen sind oft nicht klar vereinbart. Später bleibt unklar, ob sich die Partnerschaft für beide gelohnt hat.',
    },
  ],
};

// Scroll story right under the hero (Story.tsx). It replaces the old Problem section: problem.title is the
// story's H2, problem.intro and the three points are its first steps, word for word. The solution steps reuse
// single sentences from howItWorks and aiManager, never the full step lists (those stay in #ablauf and on the parked
// /ki-manager/).
// Everything on the stage is a fictional example: generic names, real regions, no companies, no amounts.
export type StoryState = 'heute' | 'kontakte' | 'aufwand' | 'erwartungen' | 'linie' | 'sortiert' | 'match' | 'danach';

export const story = {
  // Labels before the step headings (design-system .label)
  labels: { heute: 'Heute', solution: 'Mit Sponsuno', planned: 'Mit Sponsuno' },
  // Which finding (problem.items, in order) belongs to which stage state
  findingStates: ['kontakte', 'aufwand', 'erwartungen'] as StoryState[],
  steps: [
    {
      state: 'linie' as StoryState,
      title: 'Beide Seiten an einem Ort',
      text: 'Sportlerinnen, Sportler und Vereine zeigen, was sie brauchen und was sie als Gegenleistung bieten. Firmen zeigen, wie sie unterstützen möchten: mit Geld, Material oder Dienstleistungen.',
    },
    {
      state: 'sortiert' as StoryState,
      title: 'Vorschläge statt kalter Anfragen',
      text: 'Sponsuno schlägt Firmen vor, die nach Region, Budget, Branche und Art der Unterstützung zu Ihnen passen. Firmen sehen umgekehrt Sportlerinnen, Sportler und Vereine aus ihrer Region.',
    },
    {
      state: 'match' as StoryState,
      title: 'Ein Match, bei dem beide wissen, warum',
      text: 'Bevor jemand schreibt, sehen beide Seiten, worin sie zusammenpassen. Gegenleistungen werden vor Beginn festgehalten.',
    },
  ],
  after: {
    state: 'danach' as StoryState,
    title: 'Und danach: der KI-Manager',
    text: 'Der KI-Manager bereitet Anfragen vor und erinnert an vereinbarte Gegenleistungen. Sie prüfen jeden Entwurf selbst.',
  },
  // Text alternative for the decorative graphic (given once, in the hero)
  artAlt: 'Grafik: Anfragen, Unterlagen, offene Fragen und Rückrufe laufen über feine Linien in einem Punkt zusammen. Daraus entsteht die Liste «Passende Partner»: Paare aus einer Sportlerin, einem Verein oder einem Kulturverein und einer Firma aus derselben Region, jeweils mit der Übereinstimmung in den vier Kriterien.',
  // Hero start frame: the inputs (paper kinds, top to bottom; phones show the ones marked phone) and the product
  // window they feed, titled like the list in the product preview (/demo/ "Passende Partner").
  heroInputs: [
    { kind: 'nachfassen', icon: 'mail', phone: true },
    { kind: 'praesentation', icon: 'pdf', phone: true },
    { kind: 'fragen', icon: 'ask', phone: false },
    { kind: 'rueckruf', icon: 'call', phone: true },
  ] as const,
  heroWindow: { title: 'Passende Partner', tab: 'Vorschläge' },
  // One discreet label per picture (the hero start frame uses `solution`); the match card has its own (match.label)
  captions: {
    heute: 'Beispieldaten',
    solution: 'Beispieldaten',
    planned: 'Beispieldaten',
  },
  columns: { seeker: 'Sucht Unterstützung', sponsor: 'Möchte sponsern' },
  // Labels of the input tiles. Short labels only. The hero start frame uses its own set (nachfassen,
  // praesentation, fragen, rueckruf, see heroInputs); the story stage's "heute" picture the rest, which
  // illustrate the three findings, so the two pictures never show the same inputs at once.
  papers: {
    dossier: 'Sponsoring\u00ADdossier.pdf',
    absage: 'Danke für Ihre Anfrage. Leider …',
    antwort: 'Noch keine Antwort',
    zustaendig: 'Wer ist dort zuständig?',
    training: 'Nach dem Training schreiben',
    gegenleistung: 'Gegenleistung: ?',
    gelohnt: 'Hat es sich gelohnt?',
    nachfassen: 'Re: Sponsoringanfrage',
    praesentation: 'Vereins\u00ADmappe.pdf',
    fragen: 'Wen könnten wir fragen?',
    rueckruf: 'Rückruf: offen',
  },
  // Fictional pairs (seeker + company from the same region). The first is the match card's example.
  pairs: [
    { seeker: { mark: 'L', name: 'Mountainbikerin' }, firm: { mark: 'V', name: 'Velogeschäft' }, region: 'Zürcher Oberland', score: 4 },
    { seeker: { mark: 'M', name: 'Musikgesellschaft' }, firm: { mark: 'S', name: 'Schreinerei' }, region: 'Emmental', score: 4 },
    { seeker: { mark: 'U', name: 'Unihockeyverein' }, firm: { mark: 'G', name: 'Garage' }, region: 'Seeland', score: 3 },
    { seeker: { mark: 'T', name: 'Theaterverein' }, firm: { mark: 'D', name: 'Druckerei' }, region: 'Zürcher Weinland', score: 4 },
    { seeker: { mark: 'C', name: 'Chor' }, firm: { mark: 'B', name: 'Bäckerei' }, region: 'Toggenburg', score: 4 },
  ],
  // Short score on the pair cards and the hero window rows; the match card uses match.result.
  // A 3 marks the last criterion (Budget) as partly matching, as in the demo.
  scoreShort: (n: number) => `${n} von 4`,
};

// «So funktioniert Sponsuno.» (Features.tsx): four steps to open, each with a drawing (featuresArt.tsx). The drawings show no
// example data, so the section carries no "Beispieldaten" label (copy rule 6).
export const features = {
  title: 'So funktioniert Sponsuno.',
  // Shown on /warteliste/bestaetigt/ only
  intro: 'Vom ersten Interesse bis zur Zusammenarbeit behalten Sie den Überblick.',
  items: [
    { title: 'Ihr Engagement festlegen', text: 'Geben Sie an, in welcher Region und mit welchem Budget Sie sponsern möchten. Auch Material und Dienstleistungen sind möglich.' },
    { title: 'Passende Projekte entdecken', text: 'Sponsuno schlägt Ihnen Sportlerinnen, Sportler und Vereine vor, die zu Ihren Angaben passen, und zeigt Ihnen, warum.' },
    { title: 'Ziele und Gegenleistungen klären', text: 'Nehmen Sie Kontakt auf und halten Sie fest, was beide Seiten beitragen und gemeinsam erreichen möchten.' },
    { title: 'Die Partnerschaft begleiten', text: 'Der KI-Manager bereitet Nachrichten vor und erinnert an Abmachungen. Sie entscheiden, was verschickt wird.' },
  ],
};

// Gegenleistungen from the company's side (Returns.tsx, #gegenleistungen, since 2026-12-12): the answer to a sponsor's
// first question. Examples of what clubs and athletes can offer, from the guides "Sponsoren finden" and
// "Kultursponsoring"; never a promised result, reach or number (copy rules 2 and 3). Culture is named in every item that
// has a venue (copy rule 7). The parked /fuer-firmen/ reads the same text (forFirms.offer), so change it here only.
// `text` continues the title as in a list line («Titel: text»); the landing page cards capitalise its first letter in
// CSS (returns.css), so both read from one string.
export const returns = {
  label: 'Gegenleistungen',
  title: 'Was Ihre Firma zurückbekommt.',
  intro: 'Sponsoring ist ein Austausch: Sie unterstützen, und der Verein, die Sportlerin oder der Sportler bietet Ihnen dafür etwas, das für Ihre Firma einen Wert hat.',
  examplesLead: 'Zum Beispiel:',
  items: [
    { icon: 'visibility', title: 'Sichtbarkeit vor Ort', text: 'Ihr Logo auf Trikot, Startnummer, Velo oder Vereinsbus, auf Banden und Bannern' },
    { icon: 'print', title: 'Programmheft und Plakate', text: 'eine Anzeige oder ein Dank im Match- oder Konzertprogramm' },
    { icon: 'events', title: 'Präsenz an Anlässen', text: 'eine Erwähnung bei Heimspielen, Turnieren, Konzerten oder Aufführungen, ein Stand oder Prospekte vor Ort' },
    { icon: 'appearance', title: 'Ein Auftritt für Ihre Firma', text: 'ein Referat oder ein Training am Firmenanlass, ein Ständchen am Firmenjubiläum, Musik am Kundenanlass' },
    { icon: 'online', title: 'Online', text: 'Ihr Logo und ein Link auf der Website, Beiträge auf Social Media oder im Newsletter' },
    { icon: 'access', title: 'Zugang', text: 'Tickets oder reservierte Plätze für Ihre Kundinnen, Kunden und Mitarbeitenden' },
  ] as const,
  after: 'Auf Sponsuno zeigen Vereine, Sportlerinnen und Sportler in ihrem Profil, welche Gegenleistungen sie bieten. So sehen Sie schon vor dem ersten Gespräch, was möglich ist. Was Sie am Ende erhalten, vereinbaren Sie gemeinsam und halten es vor Beginn fest.',
};

// ---------- The landing page for athletes and clubs: the same sections with their own words ----------

export const seekerImpact: typeof impact = {
  label: 'Für Sport und Kultur',
  title: 'Für wen Sponsuno gemacht ist.',
  intro: 'Für alle, die in ihrer Region Sponsoren finden möchten, im Sport wie in der Kultur.',
  items: audience.items.slice(0, 3).map((item, i) => ({ title: item.label, text: item.text, alt: impact.items[i].alt })),
};

export const seekerProof: typeof proof = {
  statementStart: 'Sie sehen, welche Firma zu Ihnen ',
  statementAccent: 'passt',
  statementEnd: proof.statementEnd,
  items: proof.items,
};

export const seekerDecisions: typeof sponsorDecisions = {
  label: 'Vor der Anfrage',
  title: 'Was braucht Ihr Projekt?',
  intro: 'Drei Angaben helfen passenden Firmen, Sie zu finden.',
  items: [
    { title: 'Wo sind Sie zu Hause?', text: 'Suchen Sie Unterstützung dort, wo Sie trainieren, spielen oder auftreten.' },
    { title: 'Was brauchen Sie?', text: 'Geld, Material oder eine Dienstleistung: Sagen Sie konkret, wofür Sie Unterstützung suchen.' },
    { title: 'Was bieten Sie an?', text: 'Wählen Sie Gegenleistungen, die Sie zuverlässig leisten können. So wissen beide Seiten, woran sie sind.' },
  ],
};

/** The example follows the answer in the opening: an athlete or a club */
export const seekerScreens: Record<'athlete' | 'sportverein', typeof decisionScreens> = {
  athlete: {
    label: 'Beispieldaten',
    region: { field: 'Zürcher Oberland', places: [['Wetzikon', 'Sportgeschäft'], ['Hinwil', 'Velogeschäft'], ['Rüti ZH', 'Physiotherapie']] },
    support: [['Ausrüstung', true], ['Startgelder', true], ['Reisekosten', false]],
    goal: ['Logo auf der Startnummer', 'Training mit der Firma', 'Beitrag auf Social Media'],
  },
  sportverein: {
    label: 'Beispieldaten',
    region: { field: 'Zürcher Oberland', places: [['Wetzikon', 'Schreinerei'], ['Hinwil', 'Druckerei'], ['Rüti ZH', 'Garage']] },
    support: [['Saisonbeitrag', true], ['Material', true], ['Dienstleistung', false]],
    goal: ['Logo auf Trikot oder Plakat', 'Platz im Programmheft', 'Einladung zum Anlass'],
  },
};

export const seekerSteps: typeof features.items = [
  { title: 'Ihr Projekt vorstellen', text: 'Beschreiben Sie, was Sie vorhaben und wofür Sie Unterstützung suchen. Das können Startgelder, Ausrüstung oder die Technik für ein Konzert sein.' },
  { title: 'In der Region gefunden werden', text: 'Sponsuno schlägt Ihr Profil Firmen vor, deren Region, Budget und Angebot zu Ihrem Projekt passen.' },
  { title: 'Gegenleistungen vereinbaren', text: 'Besprechen Sie mit der Firma, was Sie anbieten können. Halten Sie gemeinsam fest, wer bis wann was übernimmt.' },
  features.items[3],
];

export const seekerReturns = {
  label: returns.label,
  title: 'Was Sie Sponsoren anbieten können.',
  intro: 'Zeigen Sie schon im Profil, was Sie anbieten können. Sie entscheiden gemeinsam mit der Firma, welche Gegenleistungen zu Ihrem Projekt passen.',
  examplesLead: returns.examplesLead,
  items: [
    { icon: 'visibility', title: 'Logo vor Ort', text: 'Platz für das Firmenlogo auf Ihrem Trikot, Ihrem Vereinsbus oder einer Bande' },
    { icon: 'print', title: 'Programm und Plakate', text: 'Eine Anzeige im Programmheft oder das Firmenlogo auf dem Konzertplakat' },
    { icon: 'events', title: 'Präsenz an Anlässen', text: 'Ein Stand am Turnier oder ein persönlicher Dank vor dem Konzert' },
    { icon: 'appearance', title: 'Firmenanlass', text: 'Ein gemeinsames Training für das Team oder ein Auftritt am Firmenjubiläum' },
    { icon: 'online', title: 'Online', text: 'Ein Beitrag über die Partnerschaft im Newsletter oder auf Social Media' },
    { icon: 'access', title: 'Einladungen', text: 'Reservierte Plätze für Mitarbeitende und Gäste der Firma' },
  ] as const,
  after: null,
};

// The team's price model (December 2026, owner's direction 2026-12-20), CHF per month: the one place for the amounts.
// Open, so never state them: who pays the commission, whether the rate covers the whole sum or only the part in its
// range, an own price for clubs, how material and contracts over several years count (AGENTS.md → copy rule 4).
export const PRICE = {
  matching: { firm: 29, athlete: 9 },
  manager: { firm: 49, athlete: 15 },
  both: { firm: 69, athlete: 19 },
};
const clubsOpen = 'Die Preise für Vereine geben wir vor dem Start bekannt.';

/** Link of the cost answers to the price page */
export const cost = {
  link: { href: 'preise/', label: 'Alle Preise ansehen' },
};

/** /preise/ (PricesPage.tsx). Read only there, never from the landing page (AGENTS.md → bundle rule). */
export const prices = {
  title: 'Was Sponsuno kostet.',
  intro: 'Einsteigen können Sie ohne Abo. Ein Abo brauchen Sie für die besten Treffer und für den KI-Manager. Kommt eine Partnerschaft zustande, fällt eine Provision an.',
  // The page's one launch signal
  note: 'Sponsuno startet bald in der Deutschschweiz. Bis dahin können sich die Preise noch ändern.',
  plans: {
    title: 'Abos pro Monat',
    plan: 'Abo',
    sides: ['Firmen', 'Sportlerinnen und Sportler'],
    items: [
      { name: 'Ohne Abo', text: 'Sie sehen die Treffer 6 bis 10.', amounts: [0, 0], both: false },
      { name: 'Matching-Abo', text: 'Sie sehen auch Ihre fünf besten Treffer.', amounts: [PRICE.matching.firm, PRICE.matching.athlete], both: false },
      { name: 'KI-Manager', text: 'Er hilft bei Anfragen, bei Verträgen und während der Partnerschaft.', amounts: [PRICE.manager.firm, PRICE.manager.athlete], both: false },
      { name: 'Premium', text: 'Matching-Abo und KI-Manager zusammen, günstiger als einzeln.', amounts: [PRICE.both.firm, PRICE.both.athlete], both: true },
    ],
    notes: ['Ein Jahresabo kostet rund zwei Monatspreise weniger.', clubsOpen],
  },
  hits: {
    title: 'Die besten fünf gibt es mit Abo.',
    text: 'Sponsuno ordnet Vorschläge danach, wie gut sie zu Ihnen passen. Das gilt für Firmen genauso wie für alle, die Sponsoren suchen.',
    legend: 'Ansicht wählen',
    without: 'Ohne Abo',
    with: 'Mit Matching-Abo',
    sample: 'Beispieldaten',
    items: ['Unihockeyverein', 'Musikgesellschaft', 'Mountainbikerin', 'Ruderclub', 'Chor', 'Turnverein', 'Theaterverein', 'Hürdenläufer', 'Handballclub', 'Jugendorchester'],
    locked: 'Die Treffer 1 bis 5 sehen Sie mit dem Matching-Abo.',
  },
  commission: {
    title: 'Provision, wenn eine Partnerschaft zustande kommt.',
    text: 'Je höher der Vertrag, desto kleiner der Satz.',
    steps: [
      { rate: 10, range: 'bis CHF 2’000', note: 'mindestens CHF 50' },
      { rate: 8, range: 'CHF 2’000 bis 10’000', note: '' },
      { rate: 6, range: 'CHF 10’000 bis 50’000', note: '' },
      { rate: 5, range: 'über CHF 50’000', note: '' },
    ],
    openTitle: 'Das geben wir vor dem Start bekannt',
    open: [
      'Welche Seite die Provision trägt.',
      'Ob der Satz für den ganzen Betrag gilt oder stufenweise.',
      'Wie Material, Dienstleistungen und mehrjährige Verträge zählen.',
    ],
  },
  end: {
    title: 'Auf die Warteliste',
    links: [
      { role: 'sponsor' as Role, label: 'Als Firma' },
      { role: 'athlete' as Role, label: 'Als Sportlerin oder Sportler' },
      { role: 'sportverein' as Role, label: 'Als Verein' },
    ],
  },
};

export type Track = 'seeker' | 'sponsor';

// Site link hrefs (footer, FAQ): '#id' = section of the landing page, 'path/' = page relative to the site root
// (resolved with the base path by siteHref() in lib/links.ts, so they work from every page).
export type FooterLink = { href: string; label: string };

/** The four guide pages (/sponsoren-finden/ …; parked, linked only from the parked pages). */
// Paths come from src/pages.ts, so a changed path updates canonicals, the sitemap and every internal link together.
export const guideLinks: FooterLink[] = [
  { href: pageMeta('sponsoren-finden').path, label: 'Sponsoren finden' },
  { href: pageMeta('sponsoring-anfrage').path, label: 'Sponsoring-Anfrage' },
  { href: pageMeta('sponsoring-dossier').path, label: 'Sponsoring-Dossier' },
  { href: pageMeta('kultursponsoring').path, label: 'Kultursponsoring' },
];

export const howItWorks = {
  title: 'So funktioniert Sponsuno',
  intro: 'Ein Ablauf für beide Seiten: vom ersten Profil bis zur Bilanz nach der Saison.',
  switchLabel: 'Ablauf anzeigen für',
  stepLabel: 'Schritt',
  tracks: {
    seeker: {
      label: 'Sportlerinnen, Sportler und Vereine',
      steps: [
        { title: 'Profil anlegen', text: 'Region, Sportart oder Sparte, was Sie brauchen und was Sie als Gegenleistung bieten. Vorlagen helfen beim Ausfüllen.' },
        { title: 'Passende Firmen sehen', text: 'Sponsuno schlägt Firmen vor, die nach Region, Budget, Branche und Art der Unterstützung zu Ihnen passen.' },
        { title: 'Anfrage senden', text: 'Der KI-Manager entwirft die Anfrage aus Ihrem Profil. Sie prüfen und entscheiden, was rausgeht.' },
        { title: 'Vereinbaren und betreuen', text: 'Gegenleistungen und Termine sind festgehalten. Am Ende schauen beide Seiten gemeinsam zurück.' },
      ],
    },
    sponsor: {
      label: 'Firmen',
      steps: [
        { title: 'Firmenprofil anlegen', text: 'Region, Budget, Ziele und welche Unterstützung Sie geben möchten: Geld, Material oder Dienstleistungen.' },
        { title: 'Vorschläge erhalten', text: 'Sie sehen Sportlerinnen, Sportler und Vereine aus Ihrer Region, die zu Ihrer Firma passen.' },
        { title: 'Anfragen prüfen', text: 'Sie schlagen ein Gespräch vor oder sagen ab. Ohne Dossierstapel und ohne kalte Anfragen.' },
        { title: 'Vereinbaren und Wirkung prüfen', text: 'Gegenleistungen werden vor Beginn festgehalten. Nach der Saison ziehen Sie gemeinsam Bilanz.' },
      ],
    },
  },
};

export const aiManager = {
  title: 'Ein KI-Manager für alles, was neben Training und Vereinsarbeit liegen bleibt.',
  intro: 'Nach der Vermittlung fängt die Arbeit erst an. Der KI-Sponsoringmanager nimmt Ihnen Schreibarbeit ab und behält den Überblick. Entwürfe gehen erst raus, wenn Sie sie geprüft haben.',
  draft: {
    app: 'Ihr KI-Sponsoringmanager',
    label: 'Entwurf: Anfrage an ein Sportgeschäft',
    text: 'Guten Tag. Ich fahre Langstreckenrennen im Mountainbike und trainiere im Zürcher Oberland. Für die Saison 2027 suche ich einen Materialpartner aus der Region …',
    status: 'Wartet auf Ihre Prüfung',
    primary: 'Prüfen',
    secondary: 'Später',
  },
  reminder: {
    title: 'An Termine erinnern',
    label: 'In sechs Wochen',
    text: 'Der Vertrag mit dem Velogeschäft endet. Gespräch zur Verlängerung vorschlagen?',
  },
  deliverables: {
    title: 'Gegenleistungen im Blick',
    items: [
      { text: 'Logo auf dem Trikot', done: true, note: 'Erledigt' },
      { text: 'Drei Beiträge auf Instagram', done: false, note: '2 von 3' },
      { text: 'Besuch am Firmenanlass', done: false, note: 'Offen' },
    ],
  },
  caption: 'Beispieldaten',
  demoLink: 'In der Produktvorschau ausprobieren',
};

export const support = {
  title: 'Nicht jede Unterstützung ist Geld.',
  intro: 'Material oder Ausrüstung helfen oft genauso viel. Sponsuno vermittelt Geld- und Sachleistungen, für Partnerschaften, die länger als eine Saison halten.',
  kinds: [
    { icon: 'money', title: 'Geld', text: 'Beiträge an Saison, Reisen, Startgelder oder Vereinsprojekte.' },
    { icon: 'gear', title: 'Material und Ausrüstung', text: 'Velos, Bälle, Trikots oder Instrumente. Denkbar ist auch gebrauchtes, gut erhaltenes Material.' },
    { icon: 'shared', title: 'Geteilte Technik', text: 'Eine Idee, die wir prüfen: Vereine nutzen zum Beispiel Veranstaltungstechnik gemeinsam.' },
  ] as const,
};

export const pricing = {
  title: 'Provision statt Abo',
  // Copy rule 4: only "commission instead of subscription" and "marketing services billed separately" are decided.
  // Everything else is announced before the launch, never guessed.
  intro: 'Kein Abo, keine Grundgebühr. Eine Provision fällt nur an, wenn eine Partnerschaft zustande kommt. Die genauen Konditionen geben wir vor dem Start bekannt.',
  rows: [
    { label: 'Abo oder Grundgebühr', value: 'Keine', state: 'decided' as const },
    { label: 'Vermittlung', value: 'Provision, wenn eine Partnerschaft zustande kommt', state: 'decided' as const },
    { label: 'Höhe der Provision und zahlende Seite', value: 'Geben wir vor dem Start bekannt', state: 'open' as const },
    { label: 'Fotos, Videos und Inhalte für Sponsoren', value: 'Separat buchbar', state: 'decided' as const },
  ],
  note: 'Kleine Sponsoringbeträge berücksichtigen wir dabei ausdrücklich.',
  // Small tag after an open row's value; empty = none (the ring marker already sets the row apart)
  openLabel: '',
};

/** One FAQ row. FAQ answers also feed the FAQPage JSON-LD. */
// `a` is the whole answer as plain text (also the FAQPage JSON-LD). `link` (landing page FAQ only) adds one in-page
// link under the answer, e.g. to a section that goes into more detail; it is not part of the structured data.
export type FaqItem = { q: string; a: string; link?: FooterLink };

export const faq = {
  title: 'Häufige Fragen',
  introBefore: 'Ihre Frage fehlt? Tragen Sie sich auf der ',
  introLink: 'Warteliste',
  introAfter: ' ein, wir melden uns.',
  // Replaces the intro above while the waitlist stores nothing (no VITE_WAITLIST_ENDPOINT, the same switch as
  // waitlist.previewIntro): the address contact.email is the link. Without a contact address no intro is shown.
  previewIntroBefore: 'Ihre Frage fehlt? Schreiben Sie uns an ',
  previewIntroAfter: '.',
  items: [
    {
      q: 'Bleibt nach der Provision genug übrig?',
      a: 'Ein Abo oder eine Grundgebühr gibt es nicht. Höhe der Provision und welche Seite sie trägt, geben wir vor dem Start bekannt. Kleine Sponsoringbeträge berücksichtigen wir dabei ausdrücklich.',
    },
    {
      q: 'Sind die Firmen wirklich interessiert?',
      a: 'Auf Sponsuno finden Sie nur Firmen, die sich selbst anmelden und angeben, was sie suchen und was sie bieten. Die Vorschläge beruhen auf diesen Angaben, nicht auf gekauften Adresslisten.',
    },
    {
      q: 'Muss ich trotzdem alles selbst machen?',
      a: 'Das Gespräch mit dem Sponsor führen Sie selbst. Vorlagen und der KI-Manager übernehmen Schreibarbeit und Erinnerungen und behalten den Überblick.',
    },
    {
      q: 'Lohnt sich der Aufwand für die Gegenleistungen?',
      a: 'Gegenleistungen werden vor Beginn vereinbart. So sehen Sie früh, ob Aufwand und Unterstützung zusammenpassen, und können ablehnen, bevor Sie etwas zusagen.',
    },
    {
      q: 'Für wen ist Sponsuno?',
      a: 'Für Sportlerinnen und Sportler sowie Sport- und Kulturvereine, die Sponsoren finden möchten, und für Firmen, die in ihrer Region sponsern möchten. Sponsuno startet in der Deutschschweiz.',
    },
    {
      q: 'Wie finde ich heute schon Sponsoren?',
      a: 'Bis Sponsuno startet: über Ihr Umfeld, Firmen aus der Region und eine gut vorbereitete Anfrage. In unseren Gesprächen mit Sportlerinnen, Sportlern und einem Trainer haben mehrere Befragte ihre Sponsoren vor allem über den Bekanntenkreis gefunden.',
    },
    {
      q: 'Wann geht es los?',
      a: 'Sponsuno ist im Aufbau und startet voraussichtlich im ersten Quartal 2027 in der Deutschschweiz. Den genauen Termin nennen wir, sobald er feststeht. Wer auf der Warteliste steht, erfährt ihn zuerst.',
    },
  ] satisfies FaqItem[],
};

// The sponsor FAQ on the landing page also supplies its FAQPage structured data.
// Typed as FaqItem[] (not `satisfies`) so HomeFaq can read the optional `link` of every item.
const homeFaqItems: FaqItem[] = [
  { q: 'Welche Projekte kann meine Firma unterstützen?', a: 'Sportlerinnen und Sportler, Sportvereine und Kulturvereine aus der Deutschschweiz. Wählen Sie, wo und in welchem Bereich Sie sich engagieren möchten.' },
  { q: 'Muss Sponsoring immer ein Geldbeitrag sein?', a: 'Nein. Sie können auch Material oder Dienstleistungen anbieten, etwa Sportausrüstung, Druck oder Veranstaltungstechnik.' },
  { q: 'Woran erkenne ich, ob ein Projekt zu uns passt?', a: 'Die Vorschläge berücksichtigen Region, Budget, Branche und Art der Unterstützung. Ziele und Gegenleistungen vereinbaren Sie direkt mit der anderen Seite.' },
  {
    q: 'Was erhalte ich als Gegenleistung?',
    a: 'Das vereinbaren Sie mit dem Verein, der Sportlerin oder dem Sportler, bevor die Partnerschaft beginnt. Möglich sind zum Beispiel Ihr Logo auf Trikot oder Banner, eine Anzeige im Programmheft, ein Auftritt an Ihrem Firmenanlass oder Tickets für Ihre Kundschaft.',
    link: { href: '#gegenleistungen', label: 'Weitere Beispiele für Gegenleistungen' },
  },
  { q: 'Kann ich Anfragen ablehnen?', a: 'Ja. Sie entscheiden selbst, auf welche Anfragen Sie eingehen und mit wem Sie sprechen. Verbindlich ist erst, was Sie mit der anderen Seite vereinbaren.' },
  {
    q: 'Was kostet Sponsuno?',
    a: `Einsteigen können Sie ohne Abo. Für Firmen kostet das Matching-Abo CHF ${PRICE.matching.firm} pro Monat, der KI-Manager CHF ${PRICE.manager.firm} und beides zusammen CHF ${PRICE.both.firm}. Kommt eine Partnerschaft zustande, fällt eine Provision an. Welche Seite sie trägt, geben wir vor dem Start bekannt. Bis dahin können sich die Preise noch ändern.`,
    link: cost.link,
  },
  { q: 'Kann ich mich auch eintragen, wenn ich Sponsoren suche?', a: 'Ja. Wählen Sie auf der Warteliste die passende Rolle für sich oder Ihren Verein.' },
  { q: 'Verpflichtet mich der Eintrag auf der Warteliste zu etwas?', a: 'Nein. Wir verwenden Ihre Adresse nur für Nachrichten zum Start von Sponsuno. Abmelden können Sie sich jederzeit über den Link in unseren E-Mails oder mit einer kurzen Nachricht an uns.' },
  faq.items[6],
];

export const homeFaq = {
  title: faq.title,
  items: homeFaqItems,
};

const sponsorAnswer = (start: string) => homeFaqItems.find((item) => item.q.startsWith(start))!;
export const seekerFaqItems: FaqItem[] = [
  { q: 'Wie finde ich Sponsoren für meinen Verein oder für mich?', a: 'Beschreiben Sie Ihr Vorhaben, Ihre Region und die Unterstützung, die Sie brauchen. So können Firmen mit passenden Interessen auf Ihr Profil aufmerksam werden.' },
  { q: 'Kann ich auch Material oder Dienstleistungen suchen?', a: 'Ja. Sie können zum Beispiel Ausrüstung, den Transport zu einem Wettkampf oder den Druck eines Konzertprogramms anfragen.' },
  {
    q: 'Was kann ich einer Firma anbieten?',
    a: 'Wählen Sie etwas, das Sie zuverlässig leisten können. Das kann ein gemeinsames Training sein, ein Platz im Programmheft oder eine Einladung zum Heimspiel.',
    link: { href: '#gegenleistungen', label: 'Weitere Beispiele für Gegenleistungen' },
  },
  sponsorAnswer('Kann ich Anfragen ablehnen'),
  {
    q: 'Was kostet Sponsuno?',
    a: `Einsteigen können Sie ohne Abo. Für Sportlerinnen und Sportler kostet das Matching-Abo CHF ${PRICE.matching.athlete} pro Monat, der KI-Manager CHF ${PRICE.manager.athlete} und beides zusammen CHF ${PRICE.both.athlete}. ${clubsOpen} Kommt eine Partnerschaft zustande, fällt eine Provision an. Welche Seite sie trägt, ist noch offen. Bis zum Start können sich die Preise noch ändern.`,
    link: cost.link,
  },
  sponsorAnswer('Verpflichtet'),
  faq.items[6],
];

// Founders section (id="team"), on /ueber-uns/, and the team row on the landing page (TeamStrip). Team decision
// (2026-11-03): full names allowed here. Since 2026-11-25 (owner's call) no individual roles: the four are shown as
// the founding team, in this order. Nothing else personal (no ages, schools, home addresses, private e-mails); the
// only profile link allowed is each person's own LinkedIn page, added when they send it.
// Since 2026-11-25 (owner's call) no photos: every card shows the initials. To add a real, consented photo later: put a square JPEG
// (240 x 240 px, under 40 KB) in src/assets/photos/, add it to PHOTOS in scripts/photos.mjs (sameName) and run
// `npm run photos` for its AVIF, import both at the top of this file and set `photo` on the person.
export type TeamMember = {
  name: string;
  photo?: { src: string; avif: string; alt: string };
  /** The person's own LinkedIn profile (https://www.linkedin.com/in/…), only once they sent it */
  linkedin?: string;
};

const teamMembers: TeamMember[] = [
  { name: 'Aurel Eugster', linkedin: 'https://www.linkedin.com/in/aurel-eugster-004569399/' },
  { name: 'Alex Platret', linkedin: 'https://www.linkedin.com/in/platret/' },
  { name: 'Maurice Strässle', linkedin: 'https://www.linkedin.com/in/maurice-str%C3%A4ssle-926a61391/' },
  { name: 'Dozie Ilunga', linkedin: 'https://www.linkedin.com/in/chukwudozie-ilunga-370268433/' },
];

export const team = {
  title: 'Wer hinter Sponsuno steht',
  intro: 'Wir sind ein Team aus vier Personen und bauen Sponsuno aus Gesprächen mit Sportlerinnen, Sportlern und einem Trainer auf.',
  members: teamMembers,
  // Landing page row (TeamStrip)
  stripLabel: 'Gründungsteam',
  linkedinLabel: (name: string) => `${name} auf LinkedIn${newTabHint}`,
};

// "Stand des Projekts" block at the end of the team section. Sources and rules: AGENTS.md -> Project status.
// Every step must stay true and dated: move a step to done only once it has happened, and update this list
// when the waitlist goes live. Never "gefördert durch" or "Partner": the programme is a course, not an endorsement.
export type StatusStep = {
  /** Date or position in the sequence, e.g. "Herbst 2026" or "Als Nächstes" */
  when: string;
  text: string;
  done: boolean;
};

export const projectStatus = {
  title: 'Stand des Projekts',
  intro: [
    'Sponsuno ist ein Projekt im Programm ',
    { href: 'https://youngpreneurs.org/zuerich/', label: 'Youngpreneurs Zürich' },
    ' 2026/27.',
  ] satisfies LegalText,
  follow: (url: string) => ['Neues aus dem Projekt teilen wir auf ', { href: url, label: 'LinkedIn' }, '.'] satisfies LegalText,
  doneLabel: 'Erledigt',
  plannedLabel: 'Geplant',
  steps: [
    { when: 'Herbst 2026', text: 'Gespräche mit vier Sportlerinnen und Sportlern und einem Tennistrainer.', done: true },
    { when: 'November 2026', text: 'Die Website ist online, und die Warteliste ist offen.', done: true },
    { when: 'Als Nächstes', text: 'Gespräche mit Firmen und Kulturvereinen in der Region Winterthur.', done: false },
    { when: 'Später', text: 'Der Start der Plattform. Den Termin nennen wir, sobald er feststeht.', done: false },
  ] satisfies StatusStep[],
};

export const waitlist = {
  // Toggle of the moving ground at the panel's lower edge (WCAG 2.2.2)
  pauseLabel: 'Animation anhalten',
  // For both sides (owner, 2026-12-12: «it should be for both»): the title speaks to everyone, the intro follows the
  // role chosen below (sponsor preselected)
  title: 'Von Anfang an dabei.',
  intros: {
    sponsor: 'Sponsuno ist im Aufbau und startet voraussichtlich im ersten Quartal 2027. Tragen Sie Ihre Firma ein, dann melden wir uns zum Start.',
    athlete: 'Sponsuno ist im Aufbau und startet voraussichtlich im ersten Quartal 2027. Tragen Sie sich ein, dann melden wir uns zum Start.',
    sportverein: 'Sponsuno ist im Aufbau und startet voraussichtlich im ersten Quartal 2027. Tragen Sie Ihren Verein ein, dann melden wir uns zum Start.',
    kulturverein: 'Sponsuno ist im Aufbau und startet voraussichtlich im ersten Quartal 2027. Tragen Sie Ihren Kulturverein ein, dann melden wir uns zum Start.',
  } satisfies Record<Role, string>,
  // Replaces intro while the form stores nothing (no VITE_WAITLIST_ENDPOINT); without a contact address no intro is shown
  previewIntro: 'Sponsuno ist im Aufbau und startet voraussichtlich im ersten Quartal 2027. Schreiben Sie uns, dann melden wir uns zum Start.',
  legend: 'Ich bin',
  roles: [
    { value: 'sponsor', label: 'Firma oder Sponsor' },
    { value: 'athlete', label: 'Sportlerin oder Sportler' },
    { value: 'sportverein', label: 'Sportverein' },
    { value: 'kulturverein', label: 'Kulturverein' },
  ] satisfies { value: Role; label: string }[],
  emailLabel: 'E-Mail-Adresse',
  placeholder: 'name@beispiel.ch',
  submit: 'Auf die Warteliste',
  hint: 'Sie erhalten eine E-Mail, mit der Sie die Anmeldung bestätigen. Wir verwenden Ihre Adresse nur für Nachrichten zum Start von Sponsuno.',
  invalid: 'Bitte geben Sie eine gültige E-Mail-Adresse ein, zum Beispiel name@beispiel.ch.',
  failed: 'Die Anmeldung hat nicht geklappt. Bitte versuchen Sie es in ein paar Minuten nochmals.',
  // Double opt-in (Brevo, worker/waitlist.ts): the address counts only after the click in the confirmation e-mail
  // (emails/src/doi-bestaetigung.html), which leads to /warteliste/bestaetigt/ (waitlistConfirmed below)
  success: 'Fast geschafft: Bitte bestätigen Sie Ihre Anmeldung in der E-Mail, die wir Ihnen gerade geschickt haben.',
  // Label of the hidden honeypot field (aria-hidden, never seen by people): bots that fill it are dropped by the Worker
  honeypotLabel: 'Website',
  // Shown while no VITE_WAITLIST_ENDPOINT is configured: nothing is stored, so visitors are offered an
  // e-mail to contact.email instead (subject and body prefilled with the chosen role).
  previewNote: 'Die Anmeldung läuft vorerst per E-Mail, das Formular speichert nichts.',
  previewMailLead: 'Schreiben Sie uns an',
  previewSuccess: 'Fast geschafft: Die Anmeldung läuft vorerst per E-Mail. Ihre Adresse haben wir nicht gespeichert.',
  previewMailIntro: 'Senden Sie uns die vorbereitete E-Mail, dann melden wir uns zum Start.',
  previewMailButton: 'E-Mail schreiben',
  mailSubject: (roleLabel: string) => `Warteliste: ${roleLabel}`,
  // Optional lines the sender fills in or deletes in their own e-mail (at most three; no form fields, nothing is
  // sent by the site). The Datenschutzerklärung ("Warteliste") describes them; keep both in step.
  mailBody: (role: Role, roleLabel: string) => [
    'Guten Tag',
    '',
    'Bitte informieren Sie mich, sobald Sponsuno startet.',
    `Ich bin: ${roleLabel}`,
    '',
    'Freiwillige Angaben:',
    ...(role === 'sponsor'
      ? ['Firma und Branche:', 'Region:']
      : ['Region oder Gemeinde:', 'Sportart oder Sparte:']),
    'Für ein kurzes Gespräch offen: ja / nein',
    '',
    'Freundliche Grüsse',
  ].join('\r\n'),
};

export const footer = {
  sub: 'Regionales Sponsoring für Firmen, Sport- und Kulturvereine, Sportlerinnen und Sportler.',
  photoNote: 'Fotos: Symbolbilder, Bildnachweise',
  columns: [
    {
      // One column since 2026-11-25 (Plattform had only two links left after Kosten moved out)
      title: 'Sponsuno',
      links: [
        { href: '#ablauf', label: 'So funktioniert es' },
        { href: 'preise/', label: 'Preise' },
        { href: '#team', label: 'Über uns' },
        { href: '#fragen', label: 'Fragen' },
        { href: '#warteliste', label: 'Warteliste' },
        { href: '#top', label: 'Nach oben' },
      ],
    },
    {
      title: 'Rechtliches',
      links: [
        { href: 'impressum/', label: 'Impressum' },
        { href: 'datenschutz/', label: 'Datenschutz' },
      ],
    },
  ] satisfies { title: string; links: FooterLink[] }[],
  // Last column, built in Footer.tsx from contact (defined further down): the e-mail address as a visible
  // mailto link and the town of the postal address. Not shown while both are missing.
  contactTitle: 'Kontakt',
  copyright: '© 2026 Team Sponsuno',
};

export const stickyCta = {
  text: 'Sponsoring aus der Region.', // for both sides, like the waitlist title
  button: 'Auf die Warteliste',
};

export const menu = {
  open: 'Menü öffnen',
  close: 'Menü schliessen',
  label: 'Menü',
};

// ---------- Topic pages reached from the header: /kosten/, /fragen/, /ueber-uns/ (parked: /fuer-firmen/, /ki-manager/) ----------
// Rendered by src/components/InfoPage.tsx, prerendered, shipped without JavaScript. Title and description in src/pages.ts.
// Kosten (with "Nicht nur Geld"), Fragen and Über uns (and the parked KI-Manager) show the former landing page sections
// (pricing, support, faq, team, projectStatus, aiManager); the parked Für Firmen is built from the sponsor copy below.
export type InfoPageId = 'fuer-firmen' | 'ki-manager' | 'kosten' | 'fragen' | 'ueber-uns';

/** Closing block of every topic page: back to the waitlist on the landing page */
export const infoPage = {
  endTitle: waitlist.title,
  // The topic pages' launch signal (AGENTS.md, copy rules: one per page)
  endText: 'Sponsuno startet bald in der Deutschschweiz. Tragen Sie sich ein, dann melden wir uns zum Start.',
  // Replaces endText while the waitlist stores nothing (no VITE_WAITLIST_ENDPOINT, the same switch as
  // waitlist.previewIntro and the FAQ intro); without a contact address the line is left out.
  previewEndText: 'Sponsuno startet bald in der Deutschschweiz. Schreiben Sie uns, dann melden wir uns zum Start.',
  endButton: cta.waitlist,
  /** Extra line in the closing block, per page */
  more: {
    kosten: [
      'Was andere zu Provision und Kosten fragen, finden Sie unter ',
      { href: pageMeta('fragen').path, label: 'Fragen und Antworten' },
      '.',
    ],
  } as Partial<Record<InfoPageId, LegalText>>,
};

// ---------- Legal pages: Impressum (/impressum/) and Datenschutzerklärung (/datenschutz/) ----------
// Rendered by src/components/LegalPage.tsx and prerendered at build time. Rules:
// - Never invent contact data. Unknown fields stay null and render as pending (legal.pending).
//   The contact data is legally required as soon as the pages are public (DSG Art. 19 Abs. 2 lit. a,
//   DSGVO Art. 13 Abs. 1 lit. a): fill it in before deploying. The build warns while a field is null.
//   No @sponsuno addresses until a domain exists (AGENTS.md, copy rule 8).
// - No statement about a commercial-register entry, either way.
// - Team decision (2026-11-03): the four founders appear with full names here and in the founders section.
//   Nothing else personal about them (no ages, schools, home addresses, private e-mails, social handles).
// - Update `legal.updated` and the Datenschutz text before the waitlist endpoint is switched on.

/** A link inside legal text. `href` is either absolute (https://…) or a page path relative to the site root ('kosten/'). */
export type LegalLink = { label: string; href: string };
/** Plain text, or text with inline links. */
export type LegalText = string | (string | LegalLink)[];

export type LegalBlock =
  | { type: 'p'; text: LegalText }
  | { type: 'list'; items: LegalText[] }
  | { type: 'h3'; text: string }
  /** The four responsible persons */
  | { type: 'persons' }
  /** Postal address and e-mail from contact (null fields show the pending note) */
  | { type: 'contact' }
  /** Image credits: photoCredits plus the AI-generated images */
  | { type: 'credits' };

export type LegalSection = { id: string; title: string; blocks: LegalBlock[] };

export type LegalPageContent = {
  title: string;
  intro: LegalText;
  sections: LegalSection[];
};

/** A stock or commissioned photo used on the site. Filled in by whoever adds a photo; listed in the Impressum. */
export type PhotoCredit = {
  /** What the photo shows and where it is used, e.g. 'Unihockey-Training, Abschnitt "Nicht nur Geld"' */
  subject: string;
  photographer: string;
  /** Platform or archive, e.g. 'Unsplash' */
  source: string;
  /** Page of the photo at the source */
  sourceUrl: string;
  /** Licence name, e.g. 'Unsplash-Lizenz' */
  licence: string;
  licenceUrl?: string;
};

/** Every third-party photo on the site, in page order. Listed in the Impressum. Originals stay outside the repo. */
export const photoCredits: PhotoCredit[] = [
  { subject: 'Fussballmannschaft feiert ein Tor, Symbolbild', photographer: 'Franco Monsalvo', source: 'Pexels', sourceUrl: 'https://www.pexels.com/photo/soccer-team-celebration-during-match-31543214/', licence: 'Pexels-Lizenz', licenceUrl: 'https://www.pexels.com/de-de/lizenz/' },
  { subject: 'Traillauf auf einem Bergweg, Symbolbild', photographer: 'Alin Serban', source: 'Pexels', sourceUrl: 'https://www.pexels.com/photo/trail-runner-in-green-mountain-landscape-30932860/', licence: 'Pexels-Lizenz', licenceUrl: 'https://www.pexels.com/de-de/lizenz/' },
  { subject: 'Gemeinsam paddeln, Symbolbild', photographer: 'Adrian Jozefowicz', source: 'Pexels', sourceUrl: 'https://www.pexels.com/photo/three-people-on-brown-canoe-sailing-on-calm-water-1046231/', licence: 'Pexels-Lizenz', licenceUrl: 'https://www.pexels.com/de-de/lizenz/' },
  { subject: 'Blasmusik in Tracht, Symbolbild', photographer: 'Bastian Riccardi', source: 'Pexels', sourceUrl: 'https://www.pexels.com/photo/traditional-bavarian-musicians-playing-trombones-34013753/', licence: 'Pexels-Lizenz', licenceUrl: 'https://www.pexels.com/de-de/lizenz/' },
];

/**
 * Contact data: shown on the legal pages (legal.contact) and used by the footer, the waitlist's e-mail route, the FAQ
 * intro, the closing lines of the topic pages, /fuer-firmen/ and the 404 page. Unknown until the team decides: never
 * fill in a guess. Its own export (not only legal.contact), so the landing page bundle does not pull in the legal texts.
 */
export const contact = {
  postalAddress: ['Klosterstrasse 34', '8406 Winterthur', 'Schweiz'] as string[] | null,
  email: 'hello@sponsuno.ch' as string | null,
  /** Official company page (team, 2026-11-16): footer Kontakt column, "Stand des Projekts" and sameAs in the JSON-LD */
  linkedin: 'https://www.linkedin.com/company/sponsuno/' as string | null,
};

export const legal = {
  updated: 'Stand: Dezember 2026',
  skipLink: 'Zum Inhalt springen',
  homeLabel: 'Sponsuno, zur Startseite',
  tocLabel: 'Auf dieser Seite',
  pending: 'fehlt noch, wird in Kürze ergänzt.',
  project: 'Sponsuno',
  projectNote: 'Projekt in Entwicklung',
  persons: ['Aurel Eugster', 'Alex Platret', 'Maurice Strässle', 'Dozie Ilunga'],
  contact,
  contactLabels: { postalAddress: 'Postadresse', email: 'E-Mail' },
  credits: {
    teamWork: 'Texte, Gestaltung, Logo und Corporate Design: Team Sponsuno.',
    photosLabel: 'Fotos',
    photosNone: 'Derzeit verwendet diese Website keine Fotos von Dritten.',
    photoBy: 'Foto',
    aiLabel: 'KI-generierte Bilder',
    // AI-generated images on the published site; none since the product preview is parked. When it comes back, list its
    // persona portrait again: 'Porträt der Mountainbikerin in der Produktvorschau (Profil und Sponsor-Cockpit):
    // KI-generiert, Symbolbild ohne reale Person.' (the block is left out while the list is empty)
    aiImages: [] as string[],
    fonts: 'Schriften: Unbounded und DM Sans, unter der SIL Open Font License 1.1, ausgeliefert von dieser Website.',
  },

  impressum: {
    title: 'Impressum',
    intro: 'Angaben zum Projekt Sponsuno und zu dieser Website.',
    sections: [
      {
        id: 'betreiber',
        title: 'Betreiber',
        blocks: [
          { type: 'p', text: 'Diese Website gehört zum Projekt Sponsuno. Sponsuno ist ein Projekt in Entwicklung und wird von einem Team aus vier Personen getragen.' },
        ],
      },
      {
        id: 'verantwortlich',
        title: 'Verantwortliche Personen',
        blocks: [
          { type: 'p', text: 'Für den Inhalt dieser Website verantwortlich:' },
          { type: 'persons' },
        ],
      },
      {
        id: 'kontakt',
        title: 'Kontakt',
        blocks: [
          { type: 'contact' },
        ],
      },
      {
        id: 'hinweis',
        title: 'Hinweis zum Inhalt',
        blocks: [
          // Legally relevant (no misleading claims): the site describes the product before its launch. Keep this
          // section factual even though the rest of the site uses product voice (AGENTS.md, copy rules).
          { type: 'p', text: 'Sponsuno ist noch nicht gestartet. Vermittlung, KI-Sponsoringmanager und Zahlungen sind bis zum Start nicht verfügbar. Angaben zu Funktionen, Kosten und Abläufen geben den aktuellen Planungsstand wieder und können sich ändern. Die Fotos auf der Startseite sind Symbolbilder und zeigen keine Beteiligten von Sponsuno.' },
        ],
      },
      {
        id: 'haftung',
        title: 'Haftungsausschluss',
        blocks: [
          { type: 'h3', text: 'Inhalte' },
          { type: 'p', text: 'Wir erstellen die Inhalte dieser Website mit Sorgfalt. Für ihre Richtigkeit, Vollständigkeit und Aktualität übernehmen wir jedoch keine Gewähr. Haftungsansprüche wegen Schäden, die aus dem Zugriff auf diese Website, ihrer Nutzung oder aus technischen Störungen entstehen, sind ausgeschlossen, soweit das Gesetz dies zulässt.' },
          { type: 'h3', text: 'Links' },
          { type: 'p', text: 'Diese Website enthält Links zu Websites Dritter. Auf deren Inhalte haben wir keinen Einfluss; dafür ist allein der jeweilige Anbieter verantwortlich. Beim Setzen der Links waren keine rechtswidrigen Inhalte erkennbar. Erfahren wir von einem Rechtsverstoss, entfernen wir den betreffenden Link.' },
        ],
      },
      {
        id: 'urheberrecht',
        title: 'Urheberrecht und Bildnachweise',
        blocks: [
          { type: 'p', text: 'Texte, Gestaltung, Logo und Bilder dieser Website sind urheberrechtlich geschützt. Ohne vorherige schriftliche Zustimmung der Rechteinhaber dürfen sie nicht kopiert, verändert oder weiterverwendet werden, soweit das Gesetz es nicht ausdrücklich erlaubt.' },
          { type: 'credits' },
        ],
      },
    ],
  } satisfies LegalPageContent,

  datenschutz: {
    // Soft hyphen (\u00AD): the long word breaks cleanly in the H1 on phones.
    // Dates use no-break spaces (\u00A0) so "15." never ends a line on its own.
    title: 'Datenschutz\u00ADerklärung',
    intro: 'Hier erfahren Sie, welche Personendaten beim Besuch dieser Website und des App-Prototyps unter app.sponsuno.ch bearbeitet werden, wozu das geschieht und welche Rechte Sie haben. Die Erklärung richtet sich nach dem Schweizer Datenschutzgesetz (DSG). Für Besucherinnen und Besucher aus der EU und dem EWR enthält sie auch die Angaben nach Art. 13 der Datenschutz-Grundverordnung (DSGVO).',
    sections: [
      {
        id: 'kurz',
        title: 'Kurz zusammengefasst',
        blocks: [
          {
            type: 'list',
            items: [
              'Diese Website setzt keine Cookies. Für eine Besuchsstatistik nutzen wir Umami, ebenfalls ohne Cookies. Die Statistikdaten liegen in der EU; Umami selbst ist ein US-Unternehmen.',
              'Es sind keine Inhalte Dritter eingebettet. Schriften und Bilder kommen vom selben Server wie die Website.',
              'Beim Aufruf bearbeitet unser Hoster Cloudflare technische Zugriffsdaten, darunter Ihre IP-Adresse.',
              'Wenn Sie sich auf die Warteliste eintragen, speichert unser E-Mail-Dienstleister Brevo Ihre Adresse und Ihre Auswahl, erst nachdem Sie die Anmeldung per E-Mail bestätigt haben.',
              'Wenn Sie uns eine E-Mail schreiben, liegt sie bei unserem E-Mail-Anbieter Infomaniak in der Schweiz.',
              'Der App-Prototyp unter app.sponsuno.ch arbeitet mit Beispieldaten, braucht kein Konto und sendet nichts an uns. Was Sie dort ausprobieren, speichert nur Ihr Browser.',
            ],
          },
        ],
      },
      {
        id: 'verantwortlich',
        title: 'Verantwortlich',
        blocks: [
          { type: 'p', text: 'Verantwortlich für die Bearbeitung von Personendaten auf dieser Website ist das Team des Projekts Sponsuno:' },
          { type: 'persons' },
          { type: 'contact' },
          { type: 'p', text: 'Über diese Kontaktangaben erreichen Sie uns für alle Fragen zum Datenschutz und um Ihre Rechte auszuüben.' },
        ],
      },
      {
        id: 'hosting',
        title: 'Hosting bei Cloudflare',
        blocks: [
          { type: 'p', text: 'Diese Website wird über Cloudflare Workers bereitgestellt, einen Dienst der Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA. Bei jedem Aufruf einer Seite bearbeitet Cloudflare technische Zugriffsdaten, insbesondere:' },
          {
            type: 'list',
            items: [
              'IP-Adresse des aufrufenden Geräts',
              'Datum und Uhrzeit des Zugriffs',
              'aufgerufene Seite oder Datei',
              'Browser und Betriebssystem (User-Agent)',
              'die zuvor besuchte Seite (Referrer), sofern Ihr Browser sie übermittelt',
            ],
          },
          { type: 'p', text: 'Zweck: Ohne diese Daten kann die Website nicht ausgeliefert werden. Sie dienen ausserdem dem sicheren Betrieb und der Abwehr von Angriffen und Missbrauch.' },
          { type: 'p', text: ['Cloudflare bearbeitet diese Daten in unserem Auftrag. Für Daten, die Cloudflare zum Schutz seines Netzwerks verwendet, ist Cloudflare nach eigenen Angaben selbst verantwortlich (', { label: 'Datenschutzerklärung von Cloudflare', href: 'https://www.cloudflare.com/privacypolicy/' }, '). Mit Cloudflare besteht eine Vereinbarung zur Auftragsbearbeitung (', { label: 'Cloudflare Data Processing Addendum', href: 'https://www.cloudflare.com/cloudflare-customer-dpa/' }, ').'] },
          { type: 'p', text: 'Wenn Sie sich auf die Warteliste eintragen, gehen Ihre E-Mail-Adresse und Ihre Auswahl über Cloudflare an unseren E-Mail-Dienstleister Brevo (siehe «Warteliste»). Dabei wird nichts protokolliert.' },
          { type: 'p', text: 'Wir haben bei Cloudflare keine Protokollierung einzelner Zugriffe eingerichtet und werten diese Zugriffsdaten nicht aus. In unserem Cloudflare-Konto sehen wir zusammengefasste Zugriffsstatistiken und, falls eine Sicherheitsfunktion eingreift, eine Stichprobe dieser Ereignisse der letzten 31\u00A0Tage. Wie lange Cloudflare die Daten darüber hinaus aufbewahrt, legt Cloudflare fest; eine konkrete Frist nennt Cloudflare nicht.' },
          { type: 'p', text: 'Rechtsgrundlage für Besucherinnen und Besucher aus der EU und dem EWR: unser berechtigtes Interesse an einer sicheren und funktionsfähigen Website (Art. 6 Abs. 1 lit. f DSGVO).' },
        ],
      },
      {
        id: 'usa',
        title: 'Übermittlung in die USA',
        blocks: [
          { type: 'p', text: ['Cloudflare bearbeitet die Zugriffsdaten auch in den USA. Cloudflare, Inc. ist nach dem Swiss-U.S. Data Privacy Framework, dem EU-U.S. Data Privacy Framework und dessen Erweiterung für das Vereinigte Königreich zertifiziert. Den aktuellen Stand können Sie in der ', { label: 'offiziellen Liste des Data Privacy Framework', href: 'https://www.dataprivacyframework.gov/participant/5666' }, ' prüfen.'] },
          { type: 'p', text: ['Der Bundesrat anerkennt seit dem 15.\u00A0September\u00A02024 für US-Unternehmen mit dieser Zertifizierung ein angemessenes Datenschutzniveau (', { label: 'Medienmitteilung des Bundesrates vom 14.\u00A0August\u00A02024', href: 'https://www.admin.ch/gov/de/start/dokumentation/medienmitteilungen/bundesrat.msg-id-102054.html' }, '). Für Übermittlungen aus der EU und dem EWR gilt der Angemessenheitsbeschluss der EU-Kommission zum EU-U.S. Data Privacy Framework (Art. 45 DSGVO). Sollte die Zertifizierung entfallen, stützt sich Cloudflare nach eigenen Angaben auf die Standardvertragsklauseln der EU-Kommission.'] },
          { type: 'p', text: 'Zur Übermittlung in die USA bei der Besuchsstatistik siehe «Besuchsstatistik mit Umami».' },
        ],
      },
      {
        id: 'cookies',
        title: 'Keine Cookies, keine Einbettungen',
        blocks: [
          { type: 'p', text: 'Diese Website setzt keine Cookies und verwendet keine Werbedienste. Funktionen von Cloudflare, die Cookies setzen (etwa Bot Fight Mode oder Challenges), haben wir nicht aktiviert. Es sind keine Inhalte Dritter eingebettet, etwa Videos, Karten oder Social-Media-Schaltflächen. Schriften und Bilder werden vom selben Server ausgeliefert wie die Website; an Google werden keine Daten übermittelt. Einzige Ausnahme vom eigenen Server ist das Skript für die Besuchsstatistik (siehe «Besuchsstatistik mit Umami»).' },
        ],
      },
      {
        id: 'statistik',
        title: 'Besuchsstatistik mit Umami',
        blocks: [
          { type: 'p', text: 'Um zu verstehen, wie die Website genutzt wird, und sie zu verbessern, verwenden wir Umami Cloud der Umami Software, Inc., 28 Geary St, Suite 650 #243, San Francisco, CA, USA. Umami setzt keine Cookies und erstellt keine Profile über mehrere Websites hinweg.' },
          { type: 'p', text: 'Beim Aufruf einer Seite lädt Ihr Browser ein Skript von Umami. Dabei werden folgende Angaben an Umami übermittelt:' },
          {
            type: 'list',
            items: [
              'die aufgerufene Seite und die zuvor besuchte Seite (Referrer)',
              'Browser, Betriebssystem, Gerätetyp, Bildschirmgrösse und Sprache',
              'Land, Region und Stadt, aus der IP-Adresse abgeleitet',
              'auf der Startseite: welche Schaltflächen und Links Sie anklicken, welche Fragen Sie öffnen, wie weit Sie scrollen und wie lange die Seite geöffnet ist',
              'das Absenden des Wartelisten-Formulars mit der gewählten Rolle (ohne E-Mail-Adresse)',
            ],
          },
          { type: 'p', text: 'Ihre IP-Adresse speichert Umami nach eigenen Angaben nicht in den Statistikdaten. Sie wird nur kurz verarbeitet, um die Anfrage auszuliefern, den ungefähren Standort zu bestimmen und eine Kennung zu bilden, mit der Besuche gezählt und einander zugeordnet werden. In Betriebs- und Sicherheitsprotokollen von Umami und seinen Dienstleistern kann sie vorkommen. Wir sehen keine Namen oder Adressen, sondern nur, welche Seiten und Elemente während eines Besuchs genutzt wurden. Die Statistikdaten werden sechs Monate aufbewahrt.' },
          { type: 'p', text: ['Umami bearbeitet die Daten in unserem Auftrag (', { label: 'Datenschutzvereinbarung von Umami', href: 'https://umami.is/dpa' }, '). Für unser Konto haben wir die Datenregion EU gewählt: Die Statistikdaten werden in der EU gespeichert. Umami selbst und mehrere seiner Dienstleister, etwa für die Auslieferung des Skripts, sitzen jedoch in den USA (', { label: 'Liste der Unterauftragsverarbeiter', href: 'https://umami.is/subprocessors' }, '), sodass Daten auch dorthin gelangen können. Dafür stützt sich Umami auf die Standardvertragsklauseln der EU-Kommission, die Teil der Datenschutzvereinbarung sind.'] },
          { type: 'p', text: 'Sie können die Erfassung verhindern, indem Sie Skripte von umami.is in Ihrem Browser blockieren, etwa mit einem Inhaltsblocker. Ausserdem können Sie der Bearbeitung jederzeit widersprechen (siehe «Ihre Rechte»).' },
          { type: 'p', text: 'Rechtsgrundlage für Besucherinnen und Besucher aus der EU und dem EWR: unser berechtigtes Interesse, die Nutzung der Website auszuwerten und sie zu verbessern (Art. 6 Abs. 1 lit. f DSGVO).' },
        ],
      },
      {
        id: 'warteliste',
        title: 'Warteliste',
        blocks: [
          { type: 'p', text: 'Auf der Startseite können Sie sich auf die Warteliste von Sponsuno eintragen. Wir verwenden das Double-Opt-in-Verfahren: Sie stehen erst auf der Warteliste, wenn Sie den Link in unserer Bestätigungs-E-Mail angeklickt haben.' },
          { type: 'h3', text: 'Welche Daten wir bearbeiten' },
          {
            type: 'list',
            items: [
              'Ihre E-Mail-Adresse',
              'Ihre Auswahl im Formular («Sportlerin oder Sportler», «Sportverein», «Kulturverein» oder «Firma oder Sponsor»)',
              'wann Sie sich angemeldet und wann Sie die Anmeldung bestätigt haben; Brevo hält das als Nachweis Ihrer Einwilligung fest',
            ],
          },
          { type: 'h3', text: 'Wozu' },
          { type: 'p', text: 'Wir schreiben Ihnen zum Start von Sponsuno. Ihre Auswahl hilft uns, Ihnen die passende Nachricht zu schicken. Für anderes verwenden wir Ihre Adresse nicht, und wir geben sie nicht weiter, ausser an die hier genannten Dienstleister, die sie in unserem Auftrag bearbeiten.' },
          { type: 'h3', text: 'Wie die Anmeldung abläuft' },
          {
            type: 'list',
            items: [
              'Sie senden das Formular ab. Ihre E-Mail-Adresse und Ihre Auswahl gehen an unsere Website bei Cloudflare (siehe «Hosting bei Cloudflare») und von dort an unseren E-Mail-Dienstleister Brevo. Die Website speichert dabei nichts und protokolliert keine E-Mail-Adressen.',
              'Brevo schickt Ihnen eine E-Mail mit einem Bestätigungslink.',
              'Erst wenn Sie den Link anklicken, nimmt Brevo Ihre Adresse in die Warteliste auf. Ohne Klick kommen Sie nicht auf die Liste.',
              'Nach der Bestätigung schicken wir Ihnen eine kurze Willkommens-E-Mail.',
            ],
          },
          { type: 'p', text: 'Zum Schutz vor Missbrauch zählt unsere Website, wie oft von derselben IP-Adresse und für dieselbe E-Mail-Adresse Anmeldungen eingehen, und begrenzt die Zahl der Bestätigungs-E-Mails pro Tag. Die E-Mail-Adresse wird dafür nur in unkenntlicher Form (als Prüfsumme) verwendet. Diese Zähler liegen bei Cloudflare: Die Zähler pro Minute verfallen nach etwa einer Minute, die Tageszähler werden am folgenden Tag gelöscht. Wir sehen sie nicht und werten sie nicht aus.' },
          { type: 'h3', text: 'E-Mail-Dienstleister Brevo' },
          { type: 'p', text: ['Die Warteliste und der Versand der E-Mails laufen über Brevo. Unser Vertragspartner ist die Brevo GmbH, Köpenicker Str. 126, 10179 Berlin, Deutschland. Brevo bearbeitet Ihre Daten in unserem Auftrag; die Vereinbarung zur Auftragsbearbeitung ist Teil der ', { label: 'Nutzungsbedingungen von Brevo', href: 'https://www.brevo.com/legal/termsofuse/' }, ' (Anhang 3, dort auch die Liste der Unterauftragsverarbeiter). Brevo speichert die Daten nach eigenen Angaben auf Servern in Frankreich und Belgien. Für einzelne Dienstleister ausserhalb der EU, etwa Cloudflare in den USA, stützt sich Brevo nach eigenen Angaben auf das EU-U.S. Data Privacy Framework und die Standardvertragsklauseln der EU-Kommission.'] },
          { type: 'h3', text: 'Wie lange' },
          { type: 'p', text: 'Wir speichern Ihre Adresse, bis Sie sich abmelden. Endet das Projekt Sponsuno, löschen wir die Warteliste.' },
          { type: 'h3', text: 'Abmelden' },
          { type: 'p', text: 'Jede E-Mail, die wir Ihnen nach der Bestätigung schicken, enthält einen Link zum Abmelden. Sie können sich auch jederzeit mit einer kurzen E-Mail an hello@sponsuno.ch abmelden; dann löschen wir Ihre Adresse.' },
          { type: 'p', text: 'Rechtsgrundlage für Besucherinnen und Besucher aus der EU und dem EWR: Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die Sie jederzeit mit Wirkung für die Zukunft widerrufen können, zum Beispiel über den Abmeldelink.' },
          { type: 'p', text: 'Wenn Sie sich lieber per E-Mail melden, finden Sie unsere Adresse unter dem Formular. Dafür gilt der Abschnitt «Kontakt per E-Mail».' },
        ],
      },
      {
        id: 'e-mail',
        title: 'Kontakt per E-Mail',
        blocks: [
          { type: 'p', text: 'Wenn Sie uns eine E-Mail schreiben, bearbeiten wir Ihre E-Mail-Adresse, Ihren Namen, falls Sie ihn angeben, und den Inhalt Ihrer Nachricht. Wir verwenden diese Angaben nur, um Ihre Nachricht zu beantworten, und, wenn Sie uns darum bitten, um Sie über den Start von Sponsuno zu informieren.' },
          { type: 'p', text: 'Unser E-Mail-Postfach wird von Infomaniak Network SA, Genf, Schweiz, betrieben. Infomaniak bearbeitet die Nachrichten dabei in unserem Auftrag.' },
          { type: 'p', text: 'Wir bewahren Ihre Nachricht so lange auf, wie wir sie für Ihr Anliegen brauchen. Möchten Sie keine Nachricht mehr von uns erhalten, genügt eine kurze E-Mail; dann löschen wir Ihre Adresse.' },
          { type: 'p', text: 'Rechtsgrundlage für Besucherinnen und Besucher aus der EU und dem EWR: unser berechtigtes Interesse, Ihre Nachricht zu beantworten (Art. 6 Abs. 1 lit. f DSGVO), und, wenn Sie über den Start informiert werden möchten, Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die Sie jederzeit widerrufen können.' },
        ],
      },
      {
        // The app prototype (app/, AGENTS.md "What this is" item 7). Keep in step with app/src/lib/store.tsx (the
        // localStorage keys) and app/index.html (no tracker): a new key or a tracker there needs this section changed.
        id: 'app',
        title: 'App-Prototyp',
        blocks: [
          { type: 'p', text: 'Unter app.sponsuno.ch zeigen wir einen klickbaren Prototyp der Sponsuno-Plattform. Er arbeitet nur mit erfundenen Beispieldaten. Es gibt keine Konten und keine Anmeldung. Was Sie im Prototyp tun, wird nicht an Sponsuno übertragen: Er verschickt keine Nachrichten und sendet keine Eingaben an einen Server.' },
          { type: 'p', text: 'Damit sich der Prototyp merkt, was Sie ausprobiert haben, etwa gemerkte Firmen, bearbeitete Entwürfe, Änderungen am Profil oder erledigte Aufgaben, legt er diese Angaben im lokalen Speicher Ihres Browsers (localStorage) ab, unter den Schlüsseln «sponsuno-app-v2», «sponsuno-ki-photos» und «sponsuno-prof-photos». Diese Angaben verlassen Ihr Gerät nicht, und wir sehen sie nicht. Sie bleiben gespeichert, bis Sie sie löschen: im Prototyp mit «Beispieldaten zurücksetzen» oder in Ihrem Browser, indem Sie die gespeicherten Websitedaten von app.sponsuno.ch löschen.' },
          { type: 'p', text: 'Der Prototyp setzt keine Cookies und bindet keine Inhalte Dritter ein. Eine Besuchsstatistik läuft dort nicht; Umami ist im Prototyp nicht eingebunden. Schriften und Bilder kommen vom selben Server wie der Prototyp.' },
          { type: 'p', text: 'Der Prototyp wird wie diese Website über Cloudflare Workers bereitgestellt. Für die technischen Zugriffsdaten gelten die Abschnitte «Hosting bei Cloudflare» und «Übermittlung in die USA»; auch hier haben wir keine Protokollierung einzelner Zugriffe eingerichtet.' },
          { type: 'p', text: 'Rechtsgrundlage für Besucherinnen und Besucher aus der EU und dem EWR: für die Zugriffsdaten wie bei der Website unser berechtigtes Interesse an einem sicheren und funktionsfähigen Angebot (Art. 6 Abs. 1 lit. f DSGVO). Die Angaben im lokalen Speicher erhalten wir nicht.' },
        ],
      },
      {
        id: 'links',
        title: 'Links zu anderen Websites',
        blocks: [
          { type: 'p', text: 'Diese Website enthält Links zu Websites Dritter. Erst wenn Sie einem solchen Link folgen, erhält der jeweilige Anbieter Daten von Ihrem Browser, etwa Ihre IP-Adresse. Für die Datenbearbeitung auf diesen Websites ist der jeweilige Anbieter verantwortlich.' },
        ],
      },
      {
        id: 'rechte',
        title: 'Ihre Rechte',
        blocks: [
          { type: 'p', text: 'Sie haben im Rahmen des anwendbaren Datenschutzrechts insbesondere folgende Rechte:' },
          {
            type: 'list',
            items: [
              'Auskunft darüber, ob und welche Personendaten wir über Sie bearbeiten',
              'Berichtigung unrichtiger Personendaten',
              'Löschung Ihrer Personendaten',
              'Widerspruch gegen die Bearbeitung Ihrer Personendaten',
              'Herausgabe oder Übertragung Ihrer Personendaten in einem gängigen elektronischen Format',
            ],
          },
          { type: 'p', text: 'Besucherinnen und Besucher aus der EU und dem EWR haben zudem das Recht auf Einschränkung der Bearbeitung. Da wir selbst keine Zugriffsdaten erhalten, können wir zu den Zugriffsdaten bei Cloudflare keine Auskunft geben; dafür ist Cloudflare zuständig.' },
          { type: 'h3', text: 'Beschwerde bei einer Aufsichtsbehörde' },
          { type: 'p', text: ['In der Schweiz ist der Eidgenössische Datenschutz- und Öffentlichkeitsbeauftragte (EDÖB), Feldeggweg 1, 3003 Bern, zuständig. Wie Sie eine Anzeige einreichen, erklärt der EDÖB auf der Seite ', { label: '«Eine Anzeige beim EDÖB erstatten»', href: 'https://www.edoeb.admin.ch/de/anzeige-einreichen' }, '; dort finden Sie auch die Anzeigeformulare.'] },
          { type: 'p', text: ['Besucherinnen und Besucher aus der EU und dem EWR können sich bei der Datenschutz-Aufsichtsbehörde ihres Wohnsitzlandes beschweren. Eine ', { label: 'Liste der Aufsichtsbehörden', href: 'https://www.edpb.europa.eu/about-edpb/about-edpb/members_en' }, ' führt der Europäische Datenschutzausschuss.'] },
        ],
      },
      {
        id: 'aenderungen',
        title: 'Änderungen',
        blocks: [
          { type: 'p', text: 'Wir passen diese Datenschutzerklärung an, wenn sich die Website oder die Rechtslage ändert. Es gilt die hier veröffentlichte Fassung.' },
        ],
      },
    ],
  } satisfies LegalPageContent,
};

export type LegalPageId = 'impressum' | 'datenschutz';

// ---------- Guide pages (Ratgeber, parked, not built): /sponsoren-finden/, /sponsoring-anfrage/, /sponsoring-dossier/, /kultursponsoring/ ----------
// Rendered by src/components/GuidePage.tsx, prerendered at build time, shipped without JavaScript.
// Title and meta description of each page live in src/pages.ts. Rules on top of AGENTS.md (copy rules 1–9):
// - General, practical advice written by the team. No numbers, amounts, success rates, CHF figures, named
//   companies, their sponsoring programmes or deadlines, quotes, or claims about competitors.
// - Interview findings only as "mehrere Befragte", and only the three points already on the landing page
//   (sponsors came mostly from people they knew; the work runs alongside training and volunteering; what each
//   side expects is often not agreed). The interviews were with athletes and a trainer: never attribute
//   findings to culture clubs or companies.
// - Tax: one neutral sentence and a link to the ESTV, no advice.
// - Every guide ends with "So hilft Ihnen Sponsuno": the guide's one launch signal ("Sponsuno startet bald"), then product
//   voice, and a `cta` block (AGENTS.md, copy rules).

export type GuideId = 'sponsoren-finden' | 'sponsoring-anfrage' | 'sponsoring-dossier' | 'kultursponsoring';

/**
 * H1 of each guide (guides[id].title). On their own, so a link can name a guide without pulling all guide text into
 * the landing page bundle.
 */
export const guideTitles: Record<GuideId, string> = {
  'sponsoren-finden': 'Sponsoren finden in der Region',
  'sponsoring-anfrage': 'Sponsoring-Anfrage schreiben',
  'sponsoring-dossier': 'Sponsoring-Dossier erstellen',
  kultursponsoring: 'Sponsoren für Kulturvereine finden',
};

export type GuideBlock =
  | { type: 'p'; text: LegalText }
  | { type: 'list'; items: LegalText[] }
  /** Numbered list for steps that build on each other */
  | { type: 'steps'; items: LegalText[] }
  | { type: 'h3'; text: string }
  /**
   * A letter or outline to copy and adapt: shown as a bordered, selectable block (no copy button), with a link to
   * the same text as a Word file (built at build time by src/lib/templates.ts, served from /vorlagen/<file>).
   * Placeholders in [eckigen Klammern].
   */
  | { type: 'template'; label: string; text: string; file: `${string}-vorlage.docx` }
  /** Links to the waitlist and the demo (end of every guide) */
  | { type: 'cta' };

export type GuideSection = { id: string; title: string; blocks: GuideBlock[] };

export type GuideContent = {
  /** H1 (the <title> is in src/pages.ts) */
  title: string;
  intro: LegalText;
  sections: GuideSection[];
  /** Guides shown under "Weiterlesen" */
  related: GuideId[];
  /** Role preselected by the waitlist link of the cta block (default: the form's default role) */
  waitlistRole?: Role;
};

/** Labels shared by all guide pages */
export const guidePage = {
  byline: 'Team Sponsuno',
  updated: 'Stand: November 2026',
  relatedTitle: 'Weiterlesen',
  ctaWaitlist: 'Auf die Warteliste',
  ctaDemo: demo.link,
  ctaDemoHref: demo.href,
  /** Download link under each template block */
  templateDownload: 'Als Word-Datei herunterladen',
  templateFileInfo: (kb: number) => `DOCX, ${kb} KB`,
  /** Footer line of the Word files */
  templateFooter: (guideTitle: string) => `Vorlage aus dem Ratgeber «${guideTitle}» auf sponsuno.ch. Vor dem Versand löschen.`,
};

const estvLink: LegalLink = { label: 'Eidgenössischen Steuerverwaltung ESTV', href: 'https://www.estv.admin.ch/' };
const taxNote: LegalText = [
  'Sponsoring und Spenden können steuerlich unterschiedlich behandelt werden, etwa bei der Mehrwertsteuer; allgemeine Informationen finden Sie bei der ',
  estvLink,
  '.',
];
const ablaufLink: LegalLink = { label: 'So funktioniert es', href: '#ablauf' };
const link = (id: GuideId, label: string): LegalLink => ({ label, href: pageMeta(id).path });

export const guides: Record<GuideId, GuideContent> = {
  'sponsoren-finden': {
    title: guideTitles['sponsoren-finden'],
    intro: 'Ob Einzelsportlerin, Turnverein oder Musikgesellschaft: Passende Sponsoren findet man oft eher im eigenen Umfeld und in der Region als über Serienmails. Dieser Ratgeber zeigt Schritt für Schritt, wie Sie Firmen finden, ansprechen und als Partner behalten.',
    sections: [
      {
        id: 'angebot',
        title: 'Was Sie einem Sponsor bieten können',
        blocks: [
          { type: 'p', text: 'Sponsoring ist ein Austausch: Eine Firma unterstützt Sie, und Sie bieten ihr dafür etwas, das für sie einen Wert hat. Bevor Sie die erste Firma ansprechen, lohnt sich deshalb eine ehrliche Liste Ihrer möglichen Gegenleistungen.' },
          {
            type: 'list',
            items: [
              'Sichtbarkeit vor Ort: Logo auf Trikot, Startnummer, Velo oder Vereinsbus, Banden und Banner, eine Anzeige im Match- oder Konzertprogramm',
              'Präsenz an Anlässen: Erwähnung bei Heimspielen, Turnieren, Konzerten oder Aufführungen, ein Stand oder Prospekte vor Ort',
              'Online: Logo und Link auf Ihrer Website, Beiträge auf Social Media oder im Newsletter',
              'Persönliche Einsätze: ein Auftritt, ein Referat oder ein Training an einem Firmenanlass, gemeinsame Aktionen mit den Mitarbeitenden',
              'Zugang: Tickets oder reservierte Plätze für Kundinnen, Kunden und Mitarbeitende',
            ],
          },
          { type: 'p', text: 'Versprechen Sie nur, was Sie zuverlässig liefern können. Eine kleine Gegenleistung, die eingehalten wird, wirkt besser als ein grosses Paket, das im Saisonstress untergeht.' },
        ],
      },
      {
        id: 'wo-suchen',
        title: 'Wo Sie suchen',
        blocks: [
          { type: 'p', text: 'Die naheliegendsten Sponsoren sind oft Firmen, zu denen Sie oder Ihre Mitglieder schon eine Verbindung haben. Auch in unseren Gesprächen mit Sportlerinnen, Sportlern und einem Trainer haben mehrere Befragte ihre Sponsoren vor allem über den Bekanntenkreis gefunden. Beginnen Sie deshalb im eigenen Umfeld und gehen Sie dann Schritt für Schritt weiter:' },
          {
            type: 'list',
            items: [
              'Ihr Umfeld: Familie, Freundeskreis, Arbeitgeber oder Ausbildungsbetrieb',
              'Mitglieder, Eltern und Ehemalige: Wo arbeiten sie, wer führt einen eigenen Betrieb?',
              'Gewerbe und KMU vor Ort: Garage, Bäckerei, Schreinerei, Elektrofirma, Treuhandbüro oder Restaurant',
              'Regionale Banken und Versicherungsagenturen: Schauen Sie auf deren Website nach, ob es Kriterien oder ein Formular für Sponsoringanfragen gibt.',
              'Ihre eigenen Lieferanten: das Sportgeschäft, der Musikalienhandel oder die Druckerei, bei denen Sie ohnehin einkaufen',
              'Gönnerinnen und Gönner: Privatpersonen und Firmen, die mit einem Beitrag unterstützen, ohne eine grosse Gegenleistung zu erwarten',
            ],
          },
          { type: 'p', text: 'Führen Sie von Anfang an eine einfache Liste mit Firma, Ansprechperson, Kontaktweg, Datum der Anfrage und Antwort. So behalten Sie den Überblick, fragen niemanden doppelt an und wissen im nächsten Jahr, wo Sie schon angeklopft haben.' },
        ],
      },
      {
        id: 'auswahl',
        title: 'Die passende Firma auswählen',
        blocks: [
          { type: 'p', text: 'Nicht jede Firma passt zu jedem Verein oder jeder Sportlerin. Prüfen Sie vor der Anfrage vier Punkte:' },
          {
            type: 'list',
            items: [
              'Region: Firmen engagieren sich gern dort, wo ihre Kundschaft und ihre Mitarbeitenden leben. Je näher, desto einfacher lässt sich der Bezug erklären.',
              'Branche: Gibt es einen natürlichen Zusammenhang? Ein Velogeschäft und ein Bikerennen, ein Musikhaus und eine Brassband, eine Bäckerei und das Dorffest.',
              'Grösse: Ein kleiner Betrieb gibt eher Material oder einen kleineren Beitrag. Eine grössere Firma hat vielleicht ein festes Budget und einen eigenen Ablauf für Anfragen.',
              'Art der Unterstützung: Geld ist nicht alles. Material, Ausrüstung, Druckkosten, Transporte oder Dienstleistungen helfen oft genauso viel.',
            ],
          },
          { type: 'p', text: 'Fragen Sie lieber wenige, gut ausgewählte Firmen persönlich an als viele mit derselben Mail. Wer sieht, dass Sie sich mit seiner Firma beschäftigt haben, liest weiter.' },
        ],
      },
      {
        id: 'anfrage-dossier',
        title: 'Anfrage und Dossier',
        blocks: [
          { type: 'p', text: ['Die erste Anfrage ist kurz: wer Sie sind, warum gerade diese Firma, was Sie brauchen, was Sie bieten und wie es weitergeht. Wie das konkret aussieht, zeigt der Ratgeber ', link('sponsoring-anfrage', 'Sponsoring-Anfrage schreiben'), ' mit einem Musterbrief zum Anpassen.'] },
          { type: 'p', text: ['Möchte die Firma mehr wissen oder verlangt ein Formular Unterlagen, brauchen Sie ein Dossier. Was hineingehört und wie Sie Pakete schnüren, steht im Ratgeber ', link('sponsoring-dossier', 'Sponsoring-Dossier erstellen'), '.'] },
          { type: 'p', text: ['Chöre, Musikgesellschaften und Theatervereine haben zusätzliche Wege, etwa Stiftungen und die öffentliche Kulturförderung. Mehr dazu im Ratgeber ', link('kultursponsoring', 'Kultursponsoring'), '.'] },
          { type: 'p', text: 'Am meisten bewirkt ein persönlicher Kontakt: ein Anruf, ein Besuch im Laden oder eine Einführung durch jemanden, der die Firma kennt. Die schriftliche Anfrage folgt dann als Zusammenfassung.' },
        ],
      },
      {
        id: 'nachfassen',
        title: 'Nachfassen und mit Absagen umgehen',
        blocks: [
          { type: 'p', text: 'Keine Antwort heisst nicht automatisch Nein. Anfragen gehen unter, Zuständige sind in den Ferien oder warten auf einen Entscheid. Melden Sie sich nach ein bis zwei Wochen einmal freundlich, am besten telefonisch.' },
          {
            type: 'list',
            items: [
              'Bedanken Sie sich auch für eine Absage. Wer freundlich bleibt, kann im nächsten Jahr wieder anfragen.',
              'Fragen Sie nach dem Grund: Budget schon vergeben, falscher Zeitpunkt, passt nicht zur Firma? Das hilft bei der nächsten Anfrage.',
              'Fragen Sie, wann die Firma ihr Budget für das nächste Jahr plant, und melden Sie sich rechtzeitig davor.',
            ],
          },
          { type: 'p', text: 'Nehmen Sie Absagen nicht persönlich. Oft haben sie mit dem Budget oder dem Zeitpunkt zu tun, nicht mit Ihnen oder Ihrem Verein.' },
        ],
      },
      {
        id: 'pflegen',
        title: 'Die Partnerschaft pflegen',
        blocks: [
          { type: 'p', text: 'Einen Sponsor zu halten ist oft einfacher, als einen neuen zu finden. Mehrere Befragte haben uns erzählt, dass oft nicht klar vereinbart ist, was beide Seiten erwarten. Das lässt sich vermeiden:' },
          {
            type: 'list',
            items: [
              'Halten Sie schriftlich fest, was Sie vereinbart haben: Unterstützung, Gegenleistungen, Dauer und Ansprechpersonen. Eine einfache Vereinbarung genügt.',
              'Liefern Sie die Gegenleistungen und zeigen Sie es: ein Foto vom neuen Trikot, ein Link zum Beitrag, ein Programmheft mit dem Logo.',
              'Laden Sie Ihre Sponsoren ein, an ein Spiel, ein Konzert oder den Saisonabschluss.',
              'Ziehen Sie nach der Saison gemeinsam Bilanz: Was hat funktioniert, was ändern Sie? Danach ist ein guter Moment, über eine Verlängerung zu sprechen.',
            ],
          },
        ],
      },
      {
        id: 'sponsoring-oder-spende',
        title: 'Sponsoring oder Spende?',
        blocks: [
          { type: 'p', text: 'Bei einer Spende erwartet die Firma keine Gegenleistung. Beim Sponsoring erhält sie eine, zum Beispiel Werbung oder einen Auftritt an ihrem Anlass.' },
          { type: 'p', text: taxNote },
        ],
      },
      {
        id: 'sponsuno',
        title: 'So hilft Ihnen Sponsuno',
        blocks: [
          { type: 'p', text: 'Sponsuno startet bald in der Deutschschweiz. Die Plattform zeigt Sportlerinnen, Sportlern sowie Sport- und Kulturvereinen Firmen aus ihrer Region, die nach Region, Branche, Budget und Art der Unterstützung zu ihnen passen. Der KI-Sponsoringmanager hilft beim Schreiben von Anfragen und beim Betreuen der Partnerschaft.' },
          { type: 'p', text: ['Wie das abläuft, lesen Sie unter ', ablaufLink, '. Wer auf der Warteliste steht, erfährt zuerst vom Start.'] },
          { type: 'cta' },
        ],
      },
    ],
    related: ['sponsoring-anfrage', 'sponsoring-dossier', 'kultursponsoring'],
  },

  'sponsoring-anfrage': {
    title: guideTitles['sponsoring-anfrage'],
    intro: 'Eine gute Sponsoring-Anfrage ist kurz, persönlich und zeigt der Firma, was sie davon hat. Hier finden Sie den Aufbau, einen Musterbrief zum Anpassen und die häufigsten Fehler, für Sportlerinnen, Sportler, Sport- und Kulturvereine.',
    sections: [
      {
        id: 'vorbereitung',
        title: 'Vor dem Schreiben',
        blocks: [
          { type: 'p', text: 'Klären Sie vor dem ersten Satz drei Dinge:' },
          {
            type: 'list',
            items: [
              'Wer ist zuständig? In kleinen Betrieben entscheidet meist die Inhaberin oder der Inhaber, in grösseren Firmen oft die Marketing- oder Kommunikationsabteilung. Ein kurzer Anruf beim Empfang klärt das.',
              'Gibt es einen festen Ablauf? Grössere Firmen nehmen Anfragen oft nur über ein Onlineformular an, teils mit Eingabefristen. Suchen Sie auf der Website der Firma nach einer Seite zu Sponsoring oder Engagement.',
              'Was genau brauchen Sie? Geld, Material oder eine Dienstleistung, wofür und ab wann. Je konkreter Ihr Anliegen, desto leichter fällt der Firma die Entscheidung.',
            ],
          },
          { type: 'p', text: 'Gibt es ein Formular, nutzen Sie es. Eine Mail am Formular vorbei landet leicht im falschen Postfach.' },
        ],
      },
      {
        id: 'aufbau',
        title: 'So ist eine gute Anfrage aufgebaut',
        blocks: [
          {
            type: 'steps',
            items: [
              'Betreff: kurz und konkret, zum Beispiel «Sponsoringanfrage: neue Trikots für die Juniorinnen des FC [Ort]».',
              'Wer Sie sind: wenige Sätze zu Ihnen oder Ihrem Verein, mit Sportart oder Sparte und Ort.',
              'Warum diese Firma: der Bezug zur Region, zur Branche oder eine persönliche Verbindung. Dieser Teil zeigt, dass es keine Serienmail ist.',
              'Was Sie brauchen: das konkrete Vorhaben, etwa neue Trikots, Startgelder für die Saison oder Instrumente für die Jugendmusik.',
              'Was Sie bieten: die Gegenleistungen, die zu dieser Firma passen.',
              'Nächster Schritt: ein Vorschlag für ein kurzes Gespräch, und wann Sie sich wieder melden.',
            ],
          },
          { type: 'p', text: 'Die Anfrage selbst passt auf eine Bildschirmseite. Details gehören in ein Dossier im Anhang oder ins Gespräch.' },
        ],
      },
      {
        id: 'musterbrief',
        title: 'Musterbrief',
        blocks: [
          { type: 'p', text: 'Passen Sie den Brief an Ihre Situation an und ersetzen Sie alles in [eckigen Klammern] durch Ihre Angaben. Schreiben Sie ihn nicht einfach ab: Der Absatz, warum Sie gerade diese Firma anfragen, entsteht für jede Firma neu.' },
          {
            type: 'template',
            label: 'Musterbrief für Sportlerinnen, Sportler und Vereine',
            file: 'sponsoring-anfrage-vorlage.docx',
            text: [
              'Betreff: Sponsoringanfrage: [Vorhaben] von [Name oder Verein]',
              '',
              'Sehr geehrte Frau [Name] / Sehr geehrter Herr [Name]',
              '',
              'Mein Name ist [Vorname Name]. Ich [bin Sportlerin oder Sportler in … / bin im Vorstand des Vereins …] in [Ort]. [Ein, zwei Sätze zu Ihnen oder Ihrem Verein: was Sie machen und was Sie vorhaben.]',
              '',
              'Ich schreibe Ihnen, weil [Bezug zur Firma: Sie sind in unserer Gemeinde verwurzelt / wir kaufen seit Jahren bei Ihnen ein / Ihre Produkte passen zu unserem Sport].',
              '',
              'Für [Saison oder Projekt] [suche ich / suchen wir] [Unterstützung: einen Beitrag an … / Material wie … / eine Dienstleistung wie …].',
              '',
              'Als Gegenleistung [biete ich / bieten wir] Ihnen zum Beispiel:',
              '– [Gegenleistung, etwa Ihr Logo auf …]',
              '– [Gegenleistung, etwa eine Erwähnung an …]',
              '– [Gegenleistung, etwa ein Auftritt an Ihrem Firmenanlass]',
              '',
              'Gerne stelle ich Ihnen das Vorhaben in einem kurzen Gespräch vor. Falls ich bis dahin nichts von Ihnen höre, melde ich mich in der Woche vom [Datum] telefonisch bei Ihnen.',
              '',
              'Freundliche Grüsse',
              '[Vorname Name]',
              '[Funktion, Verein]',
              '[Telefon] · [E-Mail]',
            ].join('\n'),
          },
          { type: 'p', text: ['Für Kulturvereine: Ersetzen Sie Sportart und Saison durch Ensemble und Projekt, etwa ein Jahreskonzert, eine Theaterproduktion oder neue Instrumente. Passende Gegenleistungen sind dann zum Beispiel eine Anzeige im Programmheft, ein Dank von der Bühne oder ein Ständchen am Firmenanlass. Mehr dazu im Ratgeber ', link('kultursponsoring', 'Kultursponsoring'), '.'] },
        ],
      },
      {
        id: 'fehler',
        title: 'Häufige Fehler',
        blocks: [
          {
            type: 'list',
            items: [
              'Serienmail an viele Firmen gleichzeitig, womöglich mit allen Adressen sichtbar',
              'Nur bitten, nichts anbieten: Die Firma sieht nicht, was sie davon hat.',
              'Zu lang: Lebenslauf, Vereinsgeschichte und Saisonplan gehören in den Anhang, nicht in die Mail.',
              'Keine Ansprechperson: Eine Anfrage an «Sehr geehrte Damen und Herren» wirkt wie eine Serienmail.',
              'Unklares Vorhaben: Die Firma muss raten, wofür ihre Unterstützung gedacht ist.',
              'Kein nächster Schritt: Niemand weiss, wer sich wann meldet.',
              'Tippfehler oder ein falsch geschriebener Firmenname: Lassen Sie die Anfrage vor dem Senden gegenlesen.',
            ],
          },
        ],
      },
      {
        id: 'nachfassen',
        title: 'Nachfassen',
        blocks: [
          { type: 'p', text: 'Melden Sie sich, wie im Brief angekündigt. Ein kurzer Anruf ist persönlicher als eine zweite Mail und klärt meist schneller, ob die Anfrage angekommen ist und wer entscheidet.' },
          {
            type: 'list',
            items: [
              'Fragen Sie, ob die Anfrage angekommen ist und ob Unterlagen fehlen.',
              'Bieten Sie ein Treffen an, oder laden Sie an ein Training, eine Probe oder einen Anlass ein.',
              'Bei einer Absage: bedanken, nach dem Grund fragen und im Kontakt bleiben.',
            ],
          },
          { type: 'p', text: ['Wie Sie eine Partnerschaft danach pflegen, beschreibt der Ratgeber ', link('sponsoren-finden', 'Sponsoren finden'), '. Wenn die Firma Unterlagen möchte, hilft der Ratgeber ', link('sponsoring-dossier', 'Sponsoring-Dossier erstellen'), '.'] },
        ],
      },
      {
        id: 'sponsuno',
        title: 'So hilft Ihnen Sponsuno',
        blocks: [
          { type: 'p', text: 'Sponsuno startet bald in der Deutschschweiz. Zur Plattform gehört ein KI-Sponsoringmanager: Er schreibt aus Ihrem Profil einen Entwurf für die Anfrage, der auf die jeweilige Firma eingeht. Sie prüfen den Entwurf, ändern ihn und entscheiden selbst, was gesendet wird. Wie das aussieht, zeigt die Produktvorschau.' },
          { type: 'p', text: ['Den ganzen Ablauf finden Sie unter ', ablaufLink, '. Wer auf der Warteliste steht, erfährt zuerst vom Start.'] },
          { type: 'cta' },
        ],
      },
    ],
    related: ['sponsoren-finden', 'sponsoring-dossier', 'kultursponsoring'],
  },

  'sponsoring-dossier': {
    title: guideTitles['sponsoring-dossier'],
    intro: 'Ein Sponsoring-Dossier stellt Sie oder Ihren Verein einer Firma vor und zeigt, was eine Partnerschaft bringt. Hier lesen Sie, wann Sie eines brauchen, was hineingehört und wie Sie Sponsoringpakete zusammenstellen, für Sportlerinnen, Sportler, Sport- und Kulturvereine.',
    sections: [
      {
        id: 'wozu',
        title: 'Wozu ein Dossier, und wann eine kurze Mail reicht',
        blocks: [
          { type: 'p', text: 'Ein Dossier, auch Sponsoringmappe oder Sponsoringkonzept genannt, sammelt alles, was eine Firma für ihren Entscheid braucht. Nützlich ist es, wenn:' },
          {
            type: 'list',
            items: [
              'eine Firma nach dem ersten Kontakt mehr wissen möchte',
              'ein Onlineformular Unterlagen verlangt',
              'Ihre Anfrage intern weitergereicht wird, etwa an die Geschäftsleitung',
              'Sie mehrere Pakete mit unterschiedlichen Gegenleistungen anbieten',
            ],
          },
          { type: 'p', text: ['Für einen kleinen Beitrag oder Material vom Geschäft um die Ecke reicht oft eine kurze, persönliche Anfrage, wie im Ratgeber ', link('sponsoring-anfrage', 'Sponsoring-Anfrage schreiben'), ' beschrieben. Das Dossier kann dann später folgen.'] },
        ],
      },
      {
        id: 'aufbau',
        title: 'Aufbau Seite für Seite',
        blocks: [
          { type: 'p', text: 'Eine klare Reihenfolge hilft. Jede Seite beantwortet eine Frage, die sich die Firma stellt:' },
          {
            type: 'steps',
            items: [
              'Titelseite: Name, Sportart oder Sparte, ein gutes Foto, die Saison oder das Projekt.',
              'Über uns: wer Sie sind, seit wann Sie Ihren Sport betreiben oder es den Verein gibt, wo Sie trainieren, proben oder auftreten, was Sie ausmacht.',
              'Ziele: was Sie in der Saison oder im Jahr vorhaben, und wofür Sie die Unterstützung einsetzen.',
              'Publikum und Reichweite: wer Sie sieht und hört, etwa Zuschauerinnen und Zuschauer, Mitglieder, Follower oder Medienberichte. Nennen Sie nur eigene, echte Zahlen und schreiben Sie dazu, woher sie stammen.',
              'Gegenleistungen: was die Firma von Ihnen bekommt, so konkret wie möglich.',
              'Pakete: wenige Stufen, aus denen die Firma wählen kann (siehe unten).',
              'Kontakt: Ansprechperson mit Telefon und E-Mail, und der nächste Schritt.',
            ],
          },
          { type: 'p', text: 'Halten Sie jede Seite knapp. Eine Firma soll schon beim Durchblättern verstehen, wer Sie sind, was Sie brauchen und was sie dafür bekommt. Ein Foto vom Training, von einer Probe oder einem Auftritt sagt dabei oft mehr als ein langer Text.' },
          { type: 'p', text: 'Die folgende Gliederung fasst diese Seiten zusammen. Ersetzen Sie alles in [eckigen Klammern] durch Ihre Angaben und streichen Sie, was für Sie nicht passt. Wie Sie die Pakete aufbauen, steht im nächsten Abschnitt.' },
          {
            type: 'template',
            label: 'Gliederung für Ihr Dossier',
            file: 'sponsoring-dossier-vorlage.docx',
            text: [
              'Sponsoring-Dossier [Name oder Verein] · [Saison oder Projekt]',
              '',
              '1. Titelseite',
              '[Name] · [Sportart oder Sparte] · [Saison oder Projekt]',
              '[Ein gutes Foto, zum Beispiel vom Training, von einer Probe oder einem Auftritt]',
              '',
              '2. Über uns',
              '[Wer Sie sind, seit wann Sie Ihren Sport betreiben oder es den Verein gibt, wo Sie trainieren, proben oder auftreten, was Sie ausmacht]',
              '',
              '3. Ziele',
              '[Was Sie in der Saison oder im Jahr vorhaben]',
              '[Wofür Sie die Unterstützung einsetzen]',
              '',
              '4. Publikum und Reichweite',
              '[Wer Sie sieht und hört, etwa Zuschauerinnen und Zuschauer, Mitglieder, Follower oder Medienberichte]',
              '[Nur eigene, echte Zahlen, jeweils mit Quelle]',
              '',
              '5. Gegenleistungen',
              '– [Gegenleistung, so konkret wie möglich]',
              '– [Gegenleistung]',
              '– [Gegenleistung]',
              '',
              '6. Pakete',
              'Hauptpartner: [Beitrag oder Sachleistung] – [Gegenleistungen]',
              'Partner: [Beitrag oder Sachleistung] – [Gegenleistungen]',
              'Gönner: [Beitrag oder Sachleistung] – [Gegenleistungen]',
              '',
              '7. Kontakt',
              '[Vorname Name], [Funktion, Verein]',
              '[Telefon] · [E-Mail]',
              'Nächster Schritt: [zum Beispiel ein kurzes Gespräch, und wann Sie sich melden]',
            ].join('\n'),
          },
        ],
      },
      {
        id: 'pakete',
        title: 'Sponsoringpakete schnüren',
        blocks: [
          { type: 'p', text: 'Pakete machen es der Firma leicht, sich zu entscheiden. Eine mögliche Struktur:' },
          {
            type: 'list',
            items: [
              'Hauptpartner: die sichtbarste Präsenz, etwa das Logo auf der Trikotbrust oder im Titel des Jahreskonzerts, dazu Einladungen und ein gemeinsamer Anlass.',
              'Partner: gute Sichtbarkeit, etwa das Logo auf dem Ärmel, eine Bande oder eine Anzeige im Programm, dazu eine Erwähnung online.',
              'Gönner: ein kleinerer Beitrag mit Nennung auf der Website oder einer Gönnertafel, ohne weitere Pflichten.',
            ],
          },
          { type: 'p', text: 'Die Beträge legen Sie selbst fest. Überlegen Sie, was Sie brauchen und was Ihre Gegenleistungen für die Firma wert sind. Fragen Sie im Zweifel bei befreundeten Vereinen nach, wie sie es handhaben. Sachleistungen wie Material oder Transporte lassen sich in jedes Paket einbauen.' },
          { type: 'p', text: 'Lassen Sie Raum für das Gespräch: Ein Paket ist ein Vorschlag, kein Vertrag. Manche Firmen möchten lieber etwas Eigenes zusammenstellen.' },
        ],
      },
      {
        id: 'gestaltung',
        title: 'Gestaltung',
        blocks: [
          {
            type: 'list',
            items: [
              'Kurz halten: lieber wenige, gut gefüllte Seiten als ein langes Heft.',
              'Fotos nur verwenden, wenn Sie die Rechte daran haben und die abgebildeten Personen einverstanden sind, bei Kindern und Jugendlichen auch die Eltern.',
              'Lesbare Schrift, genug Weissraum, Ihr Logo und Ihre Farben.',
              'Als PDF senden, mit einem Dateinamen, der sagt, was drin ist, etwa «Sponsoring-Dossier [Verein] [Saison].pdf».',
              'Auf die Dateigrösse achten: Ein Anhang, der im Postfach hängen bleibt, wird nicht gelesen.',
            ],
          },
        ],
      },
      {
        id: 'checkliste',
        title: 'Checkliste vor dem Versand',
        blocks: [
          {
            type: 'list',
            items: [
              'Ist der Name der Firma richtig geschrieben, und stimmt die Ansprechperson?',
              'Steht auf der ersten Seite, wer Sie sind und worum es geht?',
              'Sind alle Zahlen eigene, überprüfbare Angaben?',
              'Sind die Gegenleistungen konkret, und können Sie sie zuverlässig liefern?',
              'Sind Kontakt und nächster Schritt klar?',
              'Hat jemand das Dossier gegengelesen?',
              'Ist die Begleitmail kurz und persönlich?',
            ],
          },
        ],
      },
      {
        id: 'sponsuno',
        title: 'So hilft Ihnen Sponsuno',
        blocks: [
          { type: 'p', text: 'Sponsuno startet bald in der Deutschschweiz. Ihr Profil auf Sponsuno enthält die wichtigsten Angaben eines Dossiers: wer Sie sind, was Sie brauchen und welche Gegenleistungen Sie bieten. Firmen sehen diese Angaben, wenn Sponsuno Sie ihnen als passend vorschlägt, und Vorlagen helfen beim Ausfüllen.' },
          { type: 'p', text: ['Wie das abläuft, lesen Sie unter ', ablaufLink, '. Wer auf der Warteliste steht, erfährt zuerst vom Start.'] },
          { type: 'cta' },
        ],
      },
    ],
    related: ['sponsoren-finden', 'sponsoring-anfrage', 'kultursponsoring'],
  },

  kultursponsoring: {
    title: guideTitles.kultursponsoring,
    intro: 'Musikgesellschaften, Chöre, Theatervereine und Bands suchen genauso Unterstützung wie Sportvereine: für Instrumente, Kostüme, Proberäume oder Aufführungen. Dieser Ratgeber zeigt, was Kulturvereine Firmen bieten können, wo sie neben Sponsoren Unterstützung finden und wie sie anfragen.',
    sections: [
      {
        id: 'angebot',
        title: 'Was Kulturvereine Firmen bieten können',
        blocks: [
          { type: 'p', text: 'An einem Konzert oder einer Aufführung sitzt das Publikum einen ganzen Abend im Saal und hält das Programm in der Hand. Das bietet Firmen andere Möglichkeiten als der Rand eines Spielfelds:' },
          {
            type: 'list',
            items: [
              'Programmheft und Plakate: Logo, Anzeige oder ein Dank im Programm',
              'Erwähnung bei der Aufführung: ein Dank von der Bühne, ein Banner im Saal',
              'Ein Auftritt für die Firma: ein Ständchen am Firmenjubiläum, Musik am Kundenanlass, eine kurze Szene an der Weihnachtsfeier',
              'Ein Konzert mit Namen: «Jahreskonzert, präsentiert von …» für den Hauptpartner',
              'Tickets und reservierte Plätze für Kundinnen, Kunden und Mitarbeitende',
              'Online: Website, Newsletter und Social Media des Vereins',
            ],
          },
        ],
      },
      {
        id: 'firmen',
        title: 'Welche Firmen passen',
        blocks: [
          {
            type: 'list',
            items: [
              'Lokales Gewerbe mit Verbindung zum Verein: Mitglieder mit eigenem Betrieb, Lieferanten, Nachbarn des Probelokals',
              'Firmen mit Bezug zur Sparte: Musikalienhandel, Instrumentenbau, Ton- und Lichttechnik, Druckerei, Stoff- und Kostümgeschäft',
              'Gastronomie und Hotellerie: das Restaurant, in dem man sich nach der Aufführung trifft, oder das Hotel, das auswärtige Gäste beherbergt',
              'Regionale Banken und Versicherungsagenturen: Schauen Sie auf deren Website nach, ob sie Kultur unterstützen und wie man anfragt.',
            ],
          },
          { type: 'p', text: 'Auch in der Kultur zählt der persönliche Kontakt. Fragen Sie im Verein, wer wen kennt, bevor Sie fremde Firmen anschreiben.' },
        ],
      },
      {
        id: 'foerderung',
        title: 'Sponsoring, Gönner, Stiftungen und öffentliche Förderung',
        blocks: [
          { type: 'p', text: 'Kulturvereine haben mehr Möglichkeiten als Sponsoring allein. Es lohnt sich, die Unterschiede zu kennen:' },
          {
            type: 'list',
            items: [
              'Sponsoring: Eine Firma unterstützt Sie und erhält eine Gegenleistung, etwa Werbung im Programmheft.',
              'Gönnerinnen und Gönner: Privatpersonen oder Firmen geben einen Beitrag, meist ohne Gegenleistung ausser einer Nennung. Ein Gönnerverein oder eine Gönnerliste kann sie längerfristig an Sie binden.',
              'Stiftungen: Viele Stiftungen fördern Kulturprojekte, mit eigenen Kriterien und Eingabefristen. Sie erwarten keine Werbung, aber ein sorgfältiges Gesuch und oft einen Bericht nach dem Projekt sowie eine Nennung als Förderin.',
              'Öffentliche Kulturförderung: Kantone und viele Gemeinden unterstützen Kulturprojekte, teils auch über regionale Stellen oder kantonale Lotteriefonds. Schauen Sie auf der Website Ihres Kantons und Ihrer Gemeinde nach, welche Projekte unterstützt werden und bis wann Gesuche eingereicht werden müssen.',
            ],
          },
          { type: 'p', text: 'Oft lassen sich die Wege kombinieren, etwa wenn ein Projekt teils von der Gemeinde, teils von Sponsoren und Gönnern getragen wird. Prüfen Sie dabei die Bedingungen: Manche Förderstellen haben Vorgaben zu Werbung oder zu Eigenleistungen.' },
          { type: 'p', text: taxNote },
        ],
      },
      {
        id: 'sachleistungen',
        title: 'Instrumente, Kostüme und Technik als Sachleistung',
        blocks: [
          { type: 'p', text: 'Nicht jede Unterstützung muss Geld sein. Für Kulturvereine sind Sachleistungen oft besonders wertvoll:' },
          {
            type: 'list',
            items: [
              'Instrumente, Noten oder Reparaturen vom Musikalienhandel',
              'Stoffe, Kostüme oder Requisiten',
              'Licht-, Ton- und Bühnentechnik, geliehen statt gekauft',
              'Druck von Plakaten, Flyern und Programmheften',
              'Räume für Proben oder Aufführungen, Transporte, Verpflegung',
            ],
          },
          { type: 'p', text: 'Halten Sie auch bei Sachleistungen fest, was vereinbart ist und welche Gegenleistung dazugehört. Für geliehenes Material braucht es zudem eine klare Abmachung zu Versicherung und Rückgabe.' },
        ],
      },
      {
        id: 'anfragen',
        title: 'So fragen Sie an',
        blocks: [
          { type: 'p', text: ['Der Aufbau ist derselbe wie im Sport: wer Sie sind, warum diese Firma, was Sie brauchen, was Sie bieten und wie es weitergeht. Einen Musterbrief mit einem Hinweis für Kulturvereine finden Sie im Ratgeber ', link('sponsoring-anfrage', 'Sponsoring-Anfrage schreiben'), '. Was in die Unterlagen gehört, steht im Ratgeber ', link('sponsoring-dossier', 'Sponsoring-Dossier erstellen'), '.'] },
          {
            type: 'list',
            items: [
              'Laden Sie die Firma an eine Probe oder ein Konzert ein, bevor Sie nach Unterstützung fragen. Wer Ihren Verein erlebt hat, versteht leichter, wofür er sich engagiert.',
              'Planen Sie früh: Programmhefte und Plakate gehen lange vor der Aufführung in Druck. Wer darin erscheinen soll, muss rechtzeitig zusagen.',
              'Nutzen Sie besondere Anlässe: Ein Vereinsjubiläum, eine neue Uniform oder eine grosse Produktion geben einer Anfrage einen klaren Grund.',
            ],
          },
          { type: 'p', text: ['Wo Sie Firmen finden und wie Sie eine Partnerschaft pflegen, beschreibt der Ratgeber ', link('sponsoren-finden', 'Sponsoren finden'), '.'] },
        ],
      },
      {
        id: 'sponsuno',
        title: 'So hilft Ihnen Sponsuno',
        blocks: [
          { type: 'p', text: 'Sponsuno ist nicht nur für den Sport gemacht und startet bald in der Deutschschweiz. Die Plattform hilft auch Musikgesellschaften, Chören, Theatervereinen und anderen Kulturvereinen, Firmen aus ihrer Region zu finden, die zu ihnen passen, und vermittelt neben Geld auch Material und Dienstleistungen.' },
          { type: 'p', text: ['Wie das abläuft, lesen Sie unter ', ablaufLink, '. Wer auf der Warteliste steht, erfährt zuerst vom Start.'] },
          { type: 'cta' },
        ],
      },
    ],
    related: ['sponsoren-finden', 'sponsoring-anfrage', 'sponsoring-dossier'],
    waitlistRole: 'kulturverein',
  },
};

// ---------- /fuer-firmen/ (parked, not built): the page for companies (InfoPage.tsx → FirmsPage, reading column of the guides) ----------
// Built from copy that already exists on the site: the audience tile "Firmen aus der Region", howItWorks.tracks.sponsor,
// support, pricing, the offer lists of the guides "Sponsoren finden" and "Kultursponsoring" and the next step in
// projectStatus (talks with companies, region Winterthur). Product voice with one launch signal (the note); open points
// stay open and are announced before the launch (AGENTS.md, copy rule 4). The talk invitation uses contact.email.
const firmsTalkMail = contact.email;

export const forFirms = {
  title: 'Sponsoring in Ihrer Region: für Firmen und Gewerbe',
  intro: 'Für Gewerbe und KMU, die sich vor Ort engagieren möchten, mit Geld, Material oder Dienstleistungen: Sponsuno zeigt Ihnen Sportlerinnen, Sportler, Sport- und Kulturvereine aus Ihrer Region, die zu Ihrer Firma passen.',
  note: 'Bald verfügbar in der Deutschschweiz.',
  // Prominent box under the note: the sponsor's side of the demo
  cockpit: {
    link: cockpitLink,
    text: 'Vorschläge aus der Region, Anfragen und laufende Partnerschaften auf einen Blick, mit Beispieldaten eines Velogeschäfts.',
  },
  steps: {
    id: 'ablauf',
    title: 'Was Sponsuno für Ihre Firma tut',
    intro: 'Vom Firmenprofil bis zur Bilanz nach der Saison:',
    items: howItWorks.tracks.sponsor.steps,
  },
  support: {
    id: 'unterstuetzung',
    title: 'Wie Sie unterstützen können',
    intro: support.intro,
    items: support.kinds.map((kind) => ({ title: kind.title, text: kind.text })),
  },
  // Gegenleistungen, from the company's side: the lists in the guides "Sponsoren finden" and "Kultursponsoring"
  offer: {
    id: 'gegenleistungen',
    title: 'Was Vereine, Sportlerinnen und Sportler bieten können',
    intro: `${returns.intro} ${returns.examplesLead}`,
    items: returns.items.map((item) => `${item.title}: ${item.text}`),
    after: returns.after,
    more: [
      'Die Beispiele stammen aus unseren Ratgebern ',
      { href: pageMeta('sponsoren-finden').path, label: 'Sponsoren finden' },
      ' und ',
      { href: pageMeta('kultursponsoring').path, label: 'Kultursponsoring' },
      '. Dort empfehlen wir auch, nur zu versprechen, was sich zuverlässig liefern lässt.',
    ] satisfies LegalText,
  },
  // Copy rule 4: only "commission instead of subscription" and "marketing services billed separately" are fixed
  open: {
    id: 'offen',
    title: 'Konditionen',
    decided: 'Kein Abo und keine Grundgebühr: Sponsuno arbeitet mit einer Provision für die Vermittlung. Fotos, Videos und Inhalte für Sponsoren sind separat buchbar.',
    intro: 'Vor dem Start geben wir bekannt:',
    items: [
      `Die Höhe der Provision. ${pricing.note}`,
      'Wann genau die Provision fällig wird und welche Seite sie trägt.',
      'Was für Partnerschaften gilt, die Sie heute schon haben, und für Verlängerungen.',
      'Wie Sachleistungen wie Material oder Dienstleistungen bei der Provision zählen.',
      'Wie Fotos, Videos und Inhalte abgerechnet werden.',
    ],
    more: [
      'Mehr dazu unter ',
      { href: pageMeta('kosten').path, label: 'Kosten' },
      '. Antworten auf häufige Fragen finden Sie unter ',
      { href: pageMeta('fragen').path, label: 'Fragen und Antworten' },
      '.',
    ] satisfies LegalText,
  },
  end: {
    id: 'warteliste',
    title: waitlist.title,
    text: 'Tragen Sie sich als Firma auf der Warteliste ein, dann melden wir uns zum Start.',
    // Replaces text while the waitlist stores nothing (same switch as infoPage.previewEndText)
    previewText: 'Schreiben Sie uns als Firma eine E-Mail, dann melden wir uns zum Start.',
    button: cta.waitlist,
    demoLabel: cockpitLink.label,
    demoHref: cockpitLink.href,
    // Invitation to the next round of talks (projectStatus: "Gespräche mit Firmen … in der Region Winterthur").
    // Only shown while a contact address exists.
    talk: firmsTalkMail
      ? ([
          'Als Nächstes sprechen wir mit Firmen in der Region Winterthur. Möchten Sie uns erzählen, ob und wie Ihre Firma heute sponsert und was Ihnen dabei fehlt? Schreiben Sie uns an ',
          { href: `mailto:${firmsTalkMail}?subject=${encodeURIComponent('Gespräch: Sponsuno für Firmen')}`, label: firmsTalkMail },
          '. Wir melden uns für ein kurzes Gespräch.',
        ] satisfies LegalText)
      : null,
  },
};

// One line per link for the link boxes of the 404 page and /warteliste/bestaetigt/ (and the welcome e-mail): the landing
// page sections #team and #fragen (the topic pages are parked since 2026-11-25)
const fragenText = 'Antworten auf häufige Fragen, von der Provision bis zum Start.';
const ueberUnsText = 'Die vier Personen hinter Sponsuno.';

// ---------- 404 page (dist/404.html, NoticePage.tsx): served by Cloudflare for every unknown URL ----------
// Static, noindex, not in the sitemap. Links are page paths relative to the site root, or '#warteliste' (the landing
// page waitlist); they resolve to absolute URLs, because the page is shown under any address.
const notFoundMail = contact.email;

export const notFound = {
  // Redesigned 2026-11-25 (owner: "cool, funny, clean"): the 0 of «404» is the pitch's centre circle, the ball has
  // rolled out past the second 4 and the linesman's flag is up. One light joke, then plain help.
  label: 'Fehler 404',
  title: 'Abseits.',
  intro: 'Diese Seite gibt es nicht (mehr). Vielleicht hat sich die Adresse geändert, oder sie enthält einen Tippfehler. Kein Grund für eine rote Karte: Von hier geht es zurück ins Spiel.',
  home: 'Zurück zum Anstoss',
  waitlist: 'Auf die Warteliste',
  linksTitle: 'Oder direkt zu',
  links: [
    { href: '#ablauf', label: 'So funktioniert es' },
    { href: '#team', label: 'Über uns' },
    { href: '#fragen', label: 'Fragen' },
  ] satisfies FooterLink[],
  /** Only shown while a contact address exists */
  contact: notFoundMail
    ? ([
        'Sie sind über einen Link auf sponsuno.ch hier gelandet? Schreiben Sie uns an ',
        { href: `mailto:${notFoundMail}`, label: notFoundMail },
        ', dann korrigieren wir ihn.',
      ] satisfies LegalText)
    : null,
};

// ---------- /warteliste/bestaetigt/ (ConfirmedPage via NoticePage.tsx): where Brevo sends people after the click on the
// confirmation link of the double opt-in e-mail (REDIRECT_URL in worker/waitlist.ts). Static, noindex, not in the
// sitemap. In step with the welcome e-mail (emails/src/willkommen.html): same launch signal, same next steps.
const confirmedMail = contact.email;

export const waitlistConfirmed = {
  title: 'Danke, Ihre Anmeldung ist bestätigt',
  intro: 'Sie stehen jetzt auf der Warteliste. Sponsuno startet bald in der Deutschschweiz. Wir schreiben Ihnen zum Start.',
  linksTitle: 'Bis dahin',
  links: [
    { href: '#ablauf', label: 'So funktioniert es', text: features.intro },
    { href: '#team', label: 'Über uns', text: ueberUnsText },
    { href: '#fragen', label: 'Fragen', text: fragenText },
  ] satisfies (FooterLink & { text: string })[],
  /** Only shown while a contact address exists */
  contact: confirmedMail
    ? ([
        'Abmelden können Sie sich jederzeit über den Link in unseren E-Mails oder mit einer kurzen Nachricht an ',
        { href: `mailto:${confirmedMail}`, label: confirmedMail },
        '. Mehr dazu in der ',
        { href: pageMeta('datenschutz').path, label: 'Datenschutzerklärung' },
        '.',
      ] satisfies LegalText)
    : null,
};
