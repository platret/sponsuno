// Data model of the Sponsuno app prototype. Everything in src/data is fictional sample data ("Beispieldaten"):
// no real clubs, people, companies or figures. Supabase replaces this layer later; keep the shapes close to tables.

export type Region =
  | 'Winterthur'
  | 'Zürich'
  | 'Zürcher Oberland'
  | 'Zürcher Unterland'
  | 'Weinland'
  | 'Thurgau'
  | 'Schaffhausen'
  | 'St. Gallen';

/** The four kinds of support Sponsuno brokers. */
export type SupportKind = 'Geld' | 'Material' | 'Dienstleistung' | 'Infrastruktur';

/** Who is looking for support. */
export type SeekerKind = 'verein' | 'athlet' | 'kultur';

export type Role = 'seeker' | 'sponsor';

/** Square avatar tint, from the D1 drawing palette (see styles/tokens.css → --tint-*). */
export type Tint = 'ink' | 'amber' | 'sky' | 'oat';

export interface Range {
  min: number;
  max: number;
}

/** A sponsoring package a club or athlete offers ("Leistungspaket"). */
export interface Package {
  id: string;
  name: string;
  /** Yearly price in CHF (or value in kind). */
  priceChf: number;
  summary: string;
  includes: string[];
  /** How many of this package exist and how many are taken. */
  slots: number;
  taken: number;
}

/** Athlete, sports club or culture club looking for sponsors. */
export interface Seeker {
  id: string;
  kind: SeekerKind;
  name: string;
  /** Two letters for the avatar tile. */
  initials: string;
  tint: Tint;
  /** e.g. "Volleyball", "Langstrecken-Mountainbike", "Blasmusik". */
  discipline: string;
  region: Region;
  town: string;
  /** One line under the name, e.g. "Verein · 240 Mitglieder". */
  tagline: string;
  about: string;
  needs: SupportKind[];
  /** Yearly support sought, CHF. */
  budget: Range;
  /** Industries the seeker would like to work with. */
  preferredIndustries: string[];
  /** Broader themes a sponsor can care about, e.g. "Nachwuchs", "Frauensport", "Teamsport". */
  themes: string[];
  /** Plain facts, e.g. { label: 'Zuschauer pro Heimspiel', value: '180' }. */
  reach: { label: string; value: string }[];
  /** Who the audience is, one sentence. */
  audience: string;
  packages: Package[];
  /** Fictional contact person. */
  contact: { name: string; role: string };
  /** 0–100, how complete the profile is. */
  completeness: number;
  /** ISO date the profile was last updated. */
  updatedAt: string;
}

/** Company that sponsors. */
export interface Sponsor {
  id: string;
  name: string;
  initials: string;
  tint: Tint;
  industry: string;
  region: Region;
  town: string;
  employees: string;
  about: string;
  offers: SupportKind[];
  /** Budget for one partnership, CHF per year. */
  budget: Range;
  /** Total sponsoring budget per year, CHF. */
  yearlyBudget: number;
  /** What the sponsor wants out of it. */
  goals: string[];
  /** Disciplines or fields the sponsor cares about. */
  interests: string[];
  /** Which kinds of seekers the sponsor supports. */
  supports: SeekerKind[];
  contact: { name: string; role: string };
  /** e.g. "antwortet meist innert 3 Tagen". */
  responseTime: string;
  /** Number of partnerships the sponsor runs on Sponsuno. */
  activeCount: number;
  /** Set when the firm marked itself as currently looking ("Offen für Anfragen"). */
  open: boolean;
}

export type CriterionKey = 'region' | 'support' | 'interest' | 'budget';
export type CriterionState = 'match' | 'partial' | 'miss';

export interface Criterion {
  key: CriterionKey;
  label: string;
  state: CriterionState;
  detail: string;
}

export interface Match {
  seekerId: string;
  sponsorId: string;
  criteria: Criterion[];
  /** Criteria fully met, 0–4. */
  score: number;
  /** For sorting: full = 1, partial = 0.5. */
  sortValue: number;
}

/** Pipeline stages of a partnership, in order. "abgesagt" sits outside the board. */
export type Stage = 'entwurf' | 'angefragt' | 'gespraech' | 'vereinbart' | 'aktiv' | 'abgeschlossen' | 'abgesagt';

export interface Deliverable {
  id: string;
  /** What the seeker gives back ("Gegenleistung"). */
  text: string;
  /** ISO date */
  due: string;
  done: boolean;
  /** Proof attached when done, e.g. a photo of the banner. */
  proof?: { kind: 'foto' | 'link' | 'datei'; label: string };
}

export type Party = Role | 'ki' | 'system';

export interface TimelineItem {
  id: string;
  /** ISO date-time */
  at: string;
  by: Party;
  kind: 'nachricht' | 'status' | 'leistung' | 'notiz' | 'ki';
  text: string;
}

export interface Partnership {
  id: string;
  seekerId: string;
  sponsorId: string;
  stage: Stage;
  /** Package name or a short title, e.g. "Trikotpartner Saison 2027". */
  title: string;
  support: SupportKind;
  valueChf: number;
  /** ISO dates of the agreed term. */
  start: string;
  end: string;
  /** One short line: what happens next. */
  nextStep: string;
  deliverables: Deliverable[];
  timeline: TimelineItem[];
  /** ISO date-time of the last change, for sorting. */
  updatedAt: string;
}

export type DraftKind = 'anfrage' | 'update' | 'dank' | 'verlaengerung' | 'bericht';
export type DraftStatus = 'neu' | 'bearbeitet' | 'gesendet' | 'verworfen';

/** A text the KI-Manager prepared. Nothing leaves without the user's tap. */
export interface Draft {
  id: string;
  kind: DraftKind;
  sponsorId: string;
  partnershipId?: string;
  subject: string;
  body: string;
  /** Why the KI-Manager suggests this now, one sentence. */
  reason: string;
  /** Facts the draft relies on, shown as sources. */
  sources: string[];
  status: DraftStatus;
  /** ISO date-time */
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  /** ISO date */
  due: string;
  kind: 'leistung' | 'antwort' | 'profil' | 'termin' | 'entwurf';
  /** App path to open. */
  to: string;
  done: boolean;
  role: Role;
}

export interface Appointment {
  id: string;
  /** ISO date-time */
  at: string;
  title: string;
  place: string;
  partnershipId?: string;
  role: Role;
  /** A proposed talk that the other side has not confirmed yet. */
  tentative?: boolean;
}

export interface Notification {
  id: string;
  at: string;
  text: string;
  to: string;
  read: boolean;
  role: Role;
}

export type Autonomy = 'vorschlagen' | 'entwerfen' | 'erledigen';

export interface AppState {
  /** null until the visitor picks a side on the start screen. */
  role: Role | null;
  /** The signed-in club and firm (fixed personas). */
  seekerId: string;
  sponsorId: string;
  seekers: Seeker[];
  sponsors: Sponsor[];
  partnerships: Partnership[];
  drafts: Draft[];
  tasks: Task[];
  appointments: Appointment[];
  notifications: Notification[];
  /** Sponsors the club saved / hid on "Sponsoren finden". */
  saved: string[];
  hidden: string[];
  /** Seekers the firm saved on "Entdecken". */
  sponsorSaved: string[];
  autonomy: Autonomy;
}
