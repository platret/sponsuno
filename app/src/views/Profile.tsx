// Club profile = the dossier firms see. Mobbin: Twenty / Attio (record header with facts, cards per topic,
// edit in place), Gusto / Remote settings forms (one card per topic, "Bearbeiten" → fields → "Speichern"),
// LinkedIn / Airbnb host profile (completeness bar with what is missing, "So sehen andere Ihr Profil").
// Editing model: every topic card has "Bearbeiten" and edits inline with "Speichern" / "Abbrechen".
// Packages are a list of items, so each item opens a dialog (add / edit / remove).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight, Check, Eye, ImagePlus, LogOut, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { Avatar, Dialog, useToast } from '../components/ui';
import { PROFILE_PHOTOS_KEY, useStore } from '../lib/store';
import { navigate } from '../lib/router';
import { chf, chfRange, dateLong, num } from '../lib/format';
import type { Package, Region, Seeker, SupportKind } from '../data/types';
import '../styles/prof.css';

const REGIONS: Region[] = ['Winterthur', 'Zürich', 'Zürcher Oberland', 'Zürcher Unterland', 'Weinland', 'Thurgau', 'Schaffhausen', 'St. Gallen'];
const SUPPORT: SupportKind[] = ['Geld', 'Material', 'Dienstleistung', 'Infrastruktur'];
const KIND_LABEL: Record<Seeker['kind'], string> = { verein: 'Sportverein', athlet: 'Athletin oder Athlet', kultur: 'Kulturverein' };
const ABOUT_MIN = 300;
const PHOTOS_KEY = PROFILE_PHOTOS_KEY;
const isEstimate = (v: string) => /rund|ca\.|etwa|ungefähr|~/i.test(v);
/** Free-text figures like "1850 Follower" get the Swiss thousands mark in display. */
const fmtFigure = (v: string) => v.replace(/\d{4,}/g, (m) => num(Number(m)));
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function readPhotos(): boolean {
  try {
    return localStorage.getItem(PHOTOS_KEY) === '1';
  } catch {
    return false;
  }
}

function writePhotos(on: boolean) {
  try {
    if (on) localStorage.setItem(PHOTOS_KEY, '1');
    else localStorage.removeItem(PHOTOS_KEY);
  } catch {
    /* prototype: fine without storage */
  }
}

type Editing = 'about' | 'needs' | 'audience' | 'facts' | 'contact' | null;
type Open = { kind: 'package'; pkg: Package | null } | { kind: 'preview' } | null;

export function Profile(props: { id?: string }) {
  void props;
  const { state, dispatch, me } = useStore();
  const toast = useToast();
  const [editing, setEditing] = useState<Editing>(null);
  const [focusEstimate, setFocusEstimate] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [photos, setPhotos] = useState(readPhotos);
  const [flash, setFlash] = useState<string | null>(null);

  const save = (patch: Partial<Seeker>, msg = 'Gespeichert') => {
    dispatch({ type: 'updateSeeker', patch });
    toast(msg);
  };
  const edit = (key: Editing, estimate = false) => {
    setFocusEstimate(estimate);
    setEditing(key);
  };
  const done = () => setEditing(null);

  // After a package was saved: the dialog is gone (and has returned focus), so bring the card into view and mark it
  useEffect(() => {
    if (!flash) return;
    const el = document.querySelector<HTMLElement>(`[data-pkg="${flash}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
    const t = window.setTimeout(() => setFlash(null), 1600);
    return () => window.clearTimeout(t);
  }, [flash]);

  const estimated = me.reach.filter((r) => isEstimate(r.value));
  const missing: { key: string; title: string; text: string; action: string; run: () => void }[] = [];
  if (!photos)
    missing.push({
      key: 'photos',
      title: 'Fotos der Halle',
      text: 'Firmen wollen sehen, wo ihr Logo hängt.',
      action: 'Fotos hinzufügen',
      run: () => {
        writePhotos(true);
        setPhotos(true);
        toast('Drei Beispielfotos hinzugefügt (Prototyp)');
      },
    });
  if (estimated.length)
    missing.push({
      key: 'reach',
      title: `${estimated[0].label} bestätigen`,
      text: `«${estimated[0].value}» ist eine Schätzung. Genaue Zahlen wirken glaubwürdiger.`,
      action: 'Bestätigen',
      run: () => edit('facts', true),
    });
  if (me.about.length < ABOUT_MIN)
    missing.push({
      key: 'about',
      title: '«Über uns» ausführlicher',
      text: `${num(me.about.length)} von empfohlenen ${ABOUT_MIN} Zeichen.`,
      action: 'Ergänzen',
      run: () => edit('about'),
    });

  // Completeness follows the checklist: every open item costs 6 points (82 % with three open items)
  const completeness = 100 - 6 * missing.length;
  useEffect(() => {
    if (me.completeness !== completeness) dispatch({ type: 'updateSeeker', patch: { completeness } });
  }, [completeness, me.completeness, dispatch]);

  const industries = [...new Set(state.sponsors.map((s) => s.industry))].sort((a, b) => a.localeCompare(b, 'de'));

  return (
    <div className="page prof">
      <AccountCard
        onReset={() => {
          setEditing(null);
          setOpen(null);
          writePhotos(false);
          setPhotos(false);
          dispatch({ type: 'reset' });
          toast('Beispieldaten zurückgesetzt');
        }}
      />

      <header className="card prof-head">
        <div className="prof-id">
          <Avatar initials={me.initials} tint={me.tint} size="xl" />
          <div className="prof-id-text">
            <p className="label">Vereinsprofil</p>
            <h1>{me.name}</h1>
            <p className="prof-tagline">{me.tagline}</p>
            <p className="xs muted">
              {me.town}, Region {me.region} · aktualisiert am {dateLong(me.updatedAt)}
            </p>
            <button type="button" className="btn btn-dark btn-sm prof-preview-btn" onClick={() => setOpen({ kind: 'preview' })}>
              <Eye /> So sehen Firmen Ihr Profil
            </button>
          </div>
        </div>

        <div className="prof-complete">
          <div className="prof-complete-top">
            <span className="strong">Profil vollständig</span>
            <span className="num strong">{completeness} %</span>
          </div>
          <div className="bar bar-amber" role="progressbar" aria-valuenow={completeness} aria-valuemin={0} aria-valuemax={100} aria-label="Profil vollständig">
            <i style={{ width: `${completeness}%` }} />
          </div>
          {missing.length ? (
            <>
              <p className="label prof-missing-label">Was fehlt</p>
              <ul className="prof-missing">
                {missing.map((m) => (
                  <li key={m.key}>
                    <span className="prof-missing-box" aria-hidden="true" />
                    <span className="prof-missing-text">
                      <span className="strong">{m.title}</span>
                      <span className="muted xs">{m.text}</span>
                    </span>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={m.run}>
                      {m.action}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="small prof-all-done">
              <Check /> Ihr Profil ist vollständig.
            </p>
          )}
        </div>
      </header>

      <div className="grid-2 prof-grid">
        <div className="stack">
          <Section title="Über uns" id="about" editing={editing === 'about'} onEdit={() => edit('about')}>
            {editing === 'about' ? (
              <TextEdit
                label="Über uns"
                value={me.about}
                min={ABOUT_MIN}
                rows={6}
                onCancel={done}
                onSave={(v) => {
                  save({ about: v });
                  done();
                }}
              />
            ) : (
              <p className="prof-text">{me.about}</p>
            )}
            <div className="prof-sub">
              <span className="label">Themen</span>
              <div className="tags">
                {me.themes.map((t) => (
                  <span key={t} className="tag tag-soft">
                    {t}
                  </span>
                ))}
              </div>
            </div>
            {photos && (
              <div className="prof-sub">
                <span className="label">Fotos</span>
                <ul className="prof-photos">
                  {['Halle Oberseen', 'Heimspiel 1. Liga', 'Training U16'].map((c, i) => (
                    <li key={c} data-i={i}>
                      <span className="prof-photo" aria-hidden="true" />
                      <span className="xs">{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>

          <Section
            title="Leistungspakete"
            id="packages"
            action={
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen({ kind: 'package', pkg: null })}>
                <Plus /> Neues Paket
              </button>
            }
            flush
          >
            <ul className="prof-packages">
              {me.packages.map((p) => {
                const free = Math.max(0, p.slots - p.taken);
                return (
                  <li key={p.id} className="prof-pkg" data-pkg={p.id} data-flash={flash === p.id || undefined} tabIndex={-1} aria-label={p.name}>
                    <div className="prof-pkg-top">
                      <h3>{p.name}</h3>
                      <span className="prof-pkg-price num">
                        {chf(p.priceChf)} <span className="muted">/ Jahr</span>
                      </span>
                    </div>
                    {p.summary && <p className="small muted">{p.summary}</p>}
                    {p.includes.length > 0 && (
                      <ul className="prof-includes">
                        {p.includes.map((x) => (
                          <li key={x}>
                            <Check aria-hidden="true" /> {x}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="prof-slots">
                      <div className="prof-slots-top">
                        <span className="xs strong num">
                          {num(free)} von {num(p.slots)} frei
                        </span>
                        {free === 0 && <span className="tag tag-soft">ausgebucht</span>}
                      </div>
                      <div className="bar" aria-hidden="true">
                        <i style={{ width: `${p.slots ? Math.min(100, (p.taken / p.slots) * 100) : 0}%` }} />
                      </div>
                    </div>
                    <button type="button" className="btn btn-quiet btn-sm prof-pkg-edit" onClick={() => setOpen({ kind: 'package', pkg: p })}>
                      <Pencil /> Bearbeiten<span className="sr-only">: {p.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Section>

          <Section title="Was wir suchen" id="needs" editing={editing === 'needs'} onEdit={() => edit('needs')}>
            {editing === 'needs' ? (
              <NeedsEdit
                me={me}
                industries={industries}
                onCancel={done}
                onSave={(patch) => {
                  save(patch);
                  done();
                }}
              />
            ) : (
              <NeedsView me={me} />
            )}
          </Section>

          <Section title="Publikum" id="audience" editing={editing === 'audience'} onEdit={() => edit('audience')}>
            {editing === 'audience' ? (
              <TextEdit
                label="Publikum"
                value={me.audience}
                rows={3}
                hint="Wer kommt an Ihre Spiele, wer folgt Ihnen? Ein Satz genügt."
                onCancel={done}
                onSave={(v) => {
                  save({ audience: v });
                  done();
                }}
              />
            ) : (
              <p className="prof-text">{me.audience}</p>
            )}
          </Section>
        </div>

        <aside className="stack">
          <Section title="Eckdaten" id="facts" editing={editing === 'facts'} onEdit={() => edit('facts')}>
            {editing === 'facts' ? (
              <FactsEdit
                me={me}
                focusEstimate={focusEstimate}
                onCancel={done}
                onSave={(patch) => {
                  save(patch);
                  done();
                }}
              />
            ) : (
              <dl className="facts">
                <div>
                  <dt>Art</dt>
                  <dd>{KIND_LABEL[me.kind]}</dd>
                </div>
                <div>
                  <dt>Sportart</dt>
                  <dd>{me.discipline}</dd>
                </div>
                <div>
                  <dt>Region</dt>
                  <dd>{me.region}</dd>
                </div>
                <div>
                  <dt>Ort</dt>
                  <dd>{me.town}</dd>
                </div>
                {me.reach.map((r) => (
                  <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd className="num">
                      {fmtFigure(r.value)}
                      {isEstimate(r.value) && <span className="tag tag-warn prof-est">geschätzt</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </Section>

          <Section title="Kontakt" id="contact" editing={editing === 'contact'} onEdit={() => edit('contact')}>
            {editing === 'contact' ? (
              <ContactEdit
                me={me}
                onCancel={done}
                onSave={(contact) => {
                  save({ contact });
                  done();
                }}
              />
            ) : (
              <div className="prof-contact">
                <span className="avatar avatar-sm prof-contact-av" data-tint="oat" aria-hidden="true">
                  {me.contact.name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)}
                </span>
                <div>
                  <p className="strong">{me.contact.name}</p>
                  <p className="small muted">{me.contact.role}</p>
                </div>
              </div>
            )}
            <p className="xs muted prof-contact-note">Antworten von Firmen gehen an diese Person. Der KI-Manager unterschreibt Entwürfe mit diesem Namen.</p>
          </Section>
        </aside>
      </div>

      {open?.kind === 'package' && (
        <PackageDialog
          pkg={open.pkg}
          onClose={() => setOpen(null)}
          onSave={(p) => {
            const exists = me.packages.some((x) => x.id === p.id);
            save({ packages: exists ? me.packages.map((x) => (x.id === p.id ? p : x)) : [...me.packages, p] }, exists ? 'Paket gespeichert' : 'Paket hinzugefügt');
            setOpen(null);
            setFlash(p.id);
          }}
          onDelete={(id) => {
            save({ packages: me.packages.filter((x) => x.id !== id) }, 'Paket entfernt');
            setOpen(null);
          }}
        />
      )}
      {open?.kind === 'preview' && <PreviewDialog me={me} photos={photos} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ---------- Account (phones only: the desktop sidebar has these) ----------

function AccountCard({ onReset }: { onReset: () => void }) {
  const { dispatch, me, firm } = useStore();
  return (
    <section className="card prof-account" aria-labelledby="prof-account-name">
      <div className="prof-account-id">
        <Avatar initials={me.initials} tint={me.tint} size="sm" />
        <div className="prof-account-text">
          <p className="strong" id="prof-account-name">
            {me.name}
          </p>
          <p className="small muted">Verein · {me.contact.name}</p>
        </div>
      </div>
      <ul className="prof-account-actions">
        <li>
          <button
            type="button"
            className="prof-account-btn"
            onClick={() => {
              dispatch({ type: 'role', role: 'sponsor' });
              navigate('/firma/uebersicht');
            }}
          >
            <ArrowLeftRight aria-hidden="true" /> Als {firm.name} ansehen
          </button>
        </li>
        <li>
          <button type="button" className="prof-account-btn" onClick={onReset}>
            <RotateCcw aria-hidden="true" /> Beispieldaten zurücksetzen
          </button>
        </li>
        <li>
          <button
            type="button"
            className="prof-account-btn"
            onClick={() => {
              dispatch({ type: 'role', role: null });
              navigate('/');
            }}
          >
            <LogOut aria-hidden="true" /> Abmelden
          </button>
        </li>
      </ul>
    </section>
  );
}

// ---------- Small building blocks ----------

function Section({
  title,
  id,
  action,
  children,
  flush,
  editing,
  onEdit,
}: {
  title: string;
  id: string;
  action?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  editing?: boolean;
  onEdit?: () => void;
}) {
  return (
    <section className="card prof-section" aria-labelledby={`prof-${id}`} id={`prof-sec-${id}`} data-editing={editing || undefined}>
      <div className="card-head">
        <h2 id={`prof-${id}`}>{title}</h2>
        {action}
        {onEdit && !editing && (
          <button type="button" className="btn btn-quiet btn-sm" onClick={onEdit}>
            <Pencil /> Bearbeiten<span className="sr-only">: {title}</span>
          </button>
        )}
        {editing && <span className="xs muted">Wird bearbeitet</span>}
      </div>
      <div className={flush ? 'prof-flush' : 'card-body prof-body'}>{children}</div>
    </section>
  );
}

/** The one inline edit pattern: fields, then "Speichern" / "Abbrechen". Esc cancels. */
function EditForm({
  onSave,
  onCancel,
  canSave,
  children,
  focusSelector,
}: {
  onSave: () => void;
  onCancel: () => void;
  canSave: boolean;
  children: ReactNode;
  focusSelector?: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    const el = (focusSelector && form.querySelector<HTMLElement>(focusSelector)) || form.querySelector<HTMLElement>('input, textarea, select, button');
    el?.focus({ preventScroll: true });
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      try {
        el.setSelectionRange(el.value.length, el.value.length);
      } catch {
        /* number inputs have no selection */
      }
    }
    const behavior = reducedMotion() ? 'auto' : 'smooth';
    if (focusSelector && el) el.scrollIntoView({ block: 'center', behavior });
    else (form.closest('section') ?? form).scrollIntoView({ block: 'nearest', behavior });
  }, []); // only on open
  return (
    <form
      ref={ref}
      className="prof-edit"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave) onSave();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      {children}
      <div className="btn-row prof-edit-actions">
        <button type="submit" className="btn btn-dark btn-sm" disabled={!canSave}>
          Speichern
        </button>
        <button type="button" className="btn btn-quiet btn-sm" onClick={onCancel}>
          Abbrechen
        </button>
      </div>
    </form>
  );
}

function TextEdit({
  label,
  value,
  onSave,
  onCancel,
  min,
  rows = 4,
  hint,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
  onCancel: () => void;
  min?: number;
  rows?: number;
  hint?: string;
}) {
  const [v, setV] = useState(value);
  const trimmed = v.trim();
  return (
    <EditForm canSave={!!trimmed && trimmed !== value} onSave={() => onSave(trimmed)} onCancel={onCancel}>
      <label className="field">
        <span className="sr-only">{label}</span>
        <textarea className="textarea" rows={rows} value={v} onChange={(e) => setV(e.target.value)} />
        {min ? (
          <span className={`field-hint${trimmed.length >= min ? ' prof-hint-ok' : ''}`}>
            {num(trimmed.length)} Zeichen{trimmed.length < min ? `, empfohlen sind mindestens ${min}` : ', gut so'}
          </span>
        ) : (
          hint && <span className="field-hint">{hint}</span>
        )}
      </label>
    </EditForm>
  );
}

function ContactEdit({ me, onSave, onCancel }: { me: Seeker; onSave: (c: Seeker['contact']) => void; onCancel: () => void }) {
  const [name, setName] = useState(me.contact.name);
  const [role, setRole] = useState(me.contact.role);
  const valid = !!name.trim() && !!role.trim();
  const dirty = name.trim() !== me.contact.name || role.trim() !== me.contact.role;
  return (
    <EditForm canSave={valid && dirty} onSave={() => onSave({ name: name.trim(), role: role.trim() })} onCancel={onCancel}>
      <label className="field">
        <span>Name</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </label>
      <label className="field">
        <span>Funktion im Verein</span>
        <input className="input" value={role} onChange={(e) => setRole(e.target.value)} />
      </label>
    </EditForm>
  );
}

function NeedsView({ me }: { me: Seeker }) {
  return (
    <div className="prof-needs">
      <div className="prof-sub">
        <span className="label">Art der Hilfe</span>
        <div className="tags">
          {me.needs.map((n) => (
            <span key={n} className="tag tag-soft">
              {n}
            </span>
          ))}
        </div>
      </div>
      <div className="prof-sub">
        <span className="label">Budget pro Partnerschaft und Jahr</span>
        <p>
          <span className="strong num">{chfRange(me.budget)}</span>
          <span className="small muted"> · auch Material und Dienstleistungen zählen</span>
        </p>
      </div>
      <div className="prof-sub">
        <span className="label">Bevorzugte Branchen</span>
        {me.preferredIndustries.length ? (
          <div className="tags">
            {me.preferredIndustries.map((i) => (
              <span key={i} className="tag tag-soft">
                {i}
              </span>
            ))}
          </div>
        ) : (
          <p className="small muted">Keine Vorliebe, alle Branchen sind willkommen.</p>
        )}
      </div>
    </div>
  );
}

function NeedsEdit({
  me,
  industries,
  onSave,
  onCancel,
}: {
  me: Seeker;
  industries: string[];
  onSave: (p: Partial<Seeker>) => void;
  onCancel: () => void;
}) {
  const [needs, setNeeds] = useState<SupportKind[]>(me.needs);
  const [min, setMin] = useState(String(me.budget.min));
  const [max, setMax] = useState(String(me.budget.max));
  const [prefs, setPrefs] = useState<string[]>(me.preferredIndustries);
  const lo = Number(min);
  const hi = Number(max);
  const budgetError =
    !min.trim() || !max.trim() || !Number.isFinite(lo) || !Number.isFinite(hi) || lo < 0
      ? 'Bitte zwei Beträge in Franken eingeben.'
      : lo > hi
        ? '«Von» ist grösser als «bis».'
        : '';
  const needsError = needs.length ? '' : 'Bitte mindestens eine Art der Hilfe wählen.';
  const free = industries.filter((i) => !prefs.includes(i));
  const dirty =
    needs.join() !== me.needs.join() || lo !== me.budget.min || hi !== me.budget.max || prefs.join() !== me.preferredIndustries.join();

  return (
    <EditForm
      canSave={!budgetError && !needsError && dirty}
      onCancel={onCancel}
      onSave={() => onSave({ needs, budget: { min: lo, max: hi }, preferredIndustries: prefs })}
    >
      <div className="prof-needs">
        <fieldset className="prof-fs" aria-describedby={needsError ? 'prof-needs-err' : undefined}>
          <legend className="prof-legend">Art der Hilfe</legend>
          <div className="chips">
            {SUPPORT.map((k) => {
              const on = needs.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  className="chip"
                  aria-pressed={on}
                  onClick={() => setNeeds(on ? needs.filter((x) => x !== k) : SUPPORT.filter((x) => x === k || needs.includes(x)))}
                >
                  {on && <Check />} {k}
                </button>
              );
            })}
          </div>
          {needsError && (
            <p className="field-hint prof-error" id="prof-needs-err">
              {needsError}
            </p>
          )}
        </fieldset>

        <div className="prof-fs" role="group" aria-labelledby="prof-budget-l">
          <p className="prof-legend" id="prof-budget-l">
            Budget pro Partnerschaft und Jahr
          </p>
          <div className="prof-budget">
            <label className="field">
              <span>Von (CHF)</span>
              <input
                className="input num"
                type="number"
                inputMode="numeric"
                min={0}
                step={100}
                value={min}
                aria-invalid={!!budgetError || undefined}
                aria-describedby="prof-budget-hint"
                onChange={(e) => setMin(e.target.value)}
              />
            </label>
            <span className="prof-budget-dash" aria-hidden="true">
              –
            </span>
            <label className="field">
              <span>Bis (CHF)</span>
              <input
                className="input num"
                type="number"
                inputMode="numeric"
                min={0}
                step={100}
                value={max}
                aria-invalid={!!budgetError || undefined}
                aria-describedby="prof-budget-hint"
                onChange={(e) => setMax(e.target.value)}
              />
            </label>
          </div>
          <p id="prof-budget-hint" className={`field-hint${budgetError ? ' prof-error' : ''}`} aria-live="polite">
            {budgetError || (
              <>
                Firmen sehen: <span className="strong num">{chfRange({ min: lo, max: hi })}</span>. Auch Material und Dienstleistungen zählen.
              </>
            )}
          </p>
        </div>

        <div className="prof-fs" role="group" aria-labelledby="prof-ind-l">
          <p className="prof-legend" id="prof-ind-l">
            Bevorzugte Branchen
          </p>
          {prefs.length > 0 && (
            <ul className="tags prof-ind">
              {prefs.map((i) => (
                <li key={i} className="tag tag-soft prof-ind-tag">
                  {i}
                  <button type="button" aria-label={`${i} entfernen`} onClick={() => setPrefs(prefs.filter((x) => x !== i))}>
                    <X />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {free.length > 0 && (
            <label className="prof-ind-add">
              <span className="sr-only">Branche hinzufügen</span>
              <select
                className="select"
                value=""
                onChange={(e) => {
                  if (e.target.value) setPrefs([...prefs, e.target.value]);
                }}
              >
                <option value="">Branche hinzufügen …</option>
                {free.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
    </EditForm>
  );
}

function FactsEdit({
  me,
  focusEstimate,
  onSave,
  onCancel,
}: {
  me: Seeker;
  focusEstimate: boolean;
  onSave: (p: Partial<Seeker>) => void;
  onCancel: () => void;
}) {
  const [discipline, setDiscipline] = useState(me.discipline);
  const [region, setRegion] = useState<Region>(me.region);
  const [town, setTown] = useState(me.town);
  const [reach, setReach] = useState(me.reach.map((r, i) => ({ ...r, key: i })));
  const nextKey = useRef(reach.length);
  const valid = !!discipline.trim() && !!town.trim();
  const setRow = (key: number, patch: Partial<{ label: string; value: string }>) => setReach(reach.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  return (
    <EditForm
      canSave={valid}
      focusSelector={focusEstimate ? 'input[data-estimate]' : undefined}
      onCancel={onCancel}
      onSave={() =>
        onSave({
          discipline: discipline.trim(),
          region,
          town: town.trim(),
          reach: reach.filter((r) => r.label.trim() && r.value.trim()).map((r) => ({ label: r.label.trim(), value: r.value.trim() })),
        })
      }
    >
      <p className="small muted">Ich setze in Entwürfen nur Zahlen ein, die hier stehen. Genaue Angaben wirken glaubwürdiger als Schätzungen.</p>
      <label className="field">
        <span>Sportart oder Sparte</span>
        <input className="input" value={discipline} aria-invalid={!discipline.trim() || undefined} onChange={(e) => setDiscipline(e.target.value)} />
      </label>
      <label className="field">
        <span>Region</span>
        <select className="select" value={region} onChange={(e) => setRegion(e.target.value as Region)}>
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Ort</span>
        <input className="input" value={town} aria-invalid={!town.trim() || undefined} onChange={(e) => setTown(e.target.value)} />
      </label>
      <fieldset className="prof-fs">
        <legend className="prof-legend">Mitglieder und Reichweite</legend>
        <ul className="prof-reach-edit">
          {reach.map((r, i) => {
            const est = isEstimate(r.value);
            return (
              <li key={r.key}>
                <label className="field prof-reach-label">
                  <span className="sr-only">Bezeichnung {i + 1}</span>
                  <input className="input" value={r.label} placeholder="z. B. Zuschauer pro Heimspiel" onChange={(e) => setRow(r.key, { label: e.target.value })} />
                </label>
                <label className="field prof-reach-value">
                  <span className="sr-only">Wert {i + 1}</span>
                  <input
                    className="input"
                    value={r.value}
                    placeholder="z. B. 150"
                    data-estimate={est || undefined}
                                        aria-describedby={est ? `prof-reach-hint-${r.key}` : undefined}
                    onChange={(e) => setRow(r.key, { value: e.target.value })}
                  />
                </label>
                <button type="button" className="btn btn-quiet btn-icon prof-reach-del" aria-label={`${r.label || 'Zeile'} entfernen`} onClick={() => setReach(reach.filter((x) => x.key !== r.key))}>
                  <Trash2 />
                </button>
                {est && (
                  <p className="field-hint prof-reach-hint" id={`prof-reach-hint-${r.key}`}>
                    Schätzung. Kennen Sie die genaue Zahl? Dann schreiben Sie nur die Zahl.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" className="btn btn-ghost btn-sm prof-reach-add" onClick={() => setReach([...reach, { label: '', value: '', key: nextKey.current++ }])}>
          <Plus /> Zeile hinzufügen
        </button>
      </fieldset>
    </EditForm>
  );
}

// ---------- Dialogs ----------

type PkgField = 'name' | 'price' | 'slots' | 'free';
const PKG_ORDER: PkgField[] = ['name', 'price', 'slots', 'free'];

function PackageDialog({
  pkg,
  onClose,
  onSave,
  onDelete,
}: {
  pkg: Package | null;
  onClose: () => void;
  onSave: (p: Package) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState(pkg?.name ?? '');
  const [price, setPrice] = useState(pkg ? String(pkg.priceChf) : '');
  const [summary, setSummary] = useState(pkg?.summary ?? '');
  const [includes, setIncludes] = useState((pkg?.includes ?? []).join('\n'));
  const [slots, setSlots] = useState(String(pkg?.slots ?? 1));
  const [free, setFree] = useState(String(pkg ? Math.max(0, pkg.slots - pkg.taken) : 1));
  const [sure, setSure] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<PkgField, boolean>>>({});
  const [tried, setTried] = useState(false);
  const refs = useRef<Partial<Record<PkgField, HTMLInputElement | null>>>({});

  const p = Number(price);
  const s = Number(slots);
  const f = Number(free);
  const slotsOk = !!slots.trim() && Number.isInteger(s) && s >= 1;
  const errors: Record<PkgField, string> = {
    name: name.trim() ? '' : 'Bitte geben Sie dem Paket einen Namen.',
    price: price.trim() && Number.isFinite(p) && p >= 0 ? '' : 'Bitte einen Betrag in Franken eingeben, z. B. 2000.',
    slots: slotsOk ? '' : 'Mindestens ein Platz.',
    free: !free.trim() || !Number.isInteger(f) || f < 0 ? 'Bitte eine ganze Zahl ab 0 eingeben.' : slotsOk && f > s ? 'Es können nicht mehr Plätze frei sein, als es gibt.' : '',
  };
  const ready = !errors.name && !errors.price;
  const show = (k: PkgField) => (tried || touched[k]) && errors[k];

  function submit() {
    setTried(true);
    const first = PKG_ORDER.find((k) => errors[k]);
    if (first) {
      const el = refs.current[first];
      el?.focus();
      el?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
      return;
    }
    onSave({
      id: pkg?.id ?? `p-${Date.now().toString(36)}`,
      name: name.trim(),
      priceChf: p,
      summary: summary.trim(),
      includes: includes
        .split('\n')
        .map((x) => x.replace(/^[-–•]\s*/, '').trim())
        .filter(Boolean),
      slots: s,
      taken: s - f,
    });
  }

  const inputProps = (k: PkgField) => ({
    id: `prof-pkg-${k}`,
    ref: (el: HTMLInputElement | null) => {
      refs.current[k] = el;
    },
    'aria-invalid': show(k) ? true : undefined,
    'aria-describedby': show(k) ? `prof-pkg-${k}-err` : k === 'price' ? 'prof-pkg-price-hint' : undefined,
    onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
  });
  const err = (k: PkgField) =>
    show(k) ? (
      <span className="prof-field-err" id={`prof-pkg-${k}-err`}>
        {errors[k]}
      </span>
    ) : null;

  return (
    <Dialog
      title={pkg ? 'Paket bearbeiten' : 'Neues Paket'}
      description="Pakete zeigen Firmen, was sie für ihren Beitrag bekommen. Pflichtfelder: Name und Preis."
      onClose={onClose}
      footer={
        <>
          {pkg && (
            <button type="button" className="btn btn-danger prof-del" onClick={() => (sure ? onDelete(pkg.id) : setSure(true))}>
              <Trash2 /> {sure ? 'Wirklich entfernen?' : 'Entfernen'}
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button type="submit" form="prof-pkg-form" className={`btn btn-dark${ready ? '' : ' prof-btn-off'}`} aria-disabled={!ready || undefined}>
            {pkg ? 'Speichern' : 'Paket hinzufügen'}
          </button>
        </>
      }
    >
      <form
        id="prof-pkg-form"
        className="prof-pkg-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="field">
          <label htmlFor="prof-pkg-name">Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Turnierpartner Juniorenturnier" {...inputProps('name')} />
          {err('name')}
        </div>
        <div className="field">
          <label htmlFor="prof-pkg-price">Preis pro Jahr (CHF)</label>
          <input
            className="input num"
            type="number"
            inputMode="numeric"
            min={0}
            step={100}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="z. B. 2000"
            {...inputProps('price')}
          />
          {err('price') ?? (
            <span className="field-hint" id="prof-pkg-price-hint">
              {price.trim() && !errors.price ? (
                <>
                  Firmen sehen: <span className="strong num">{chf(p)}</span> pro Jahr.{' '}
                </>
              ) : null}
              Bei Material oder Dienstleistungen: der ungefähre Wert.
            </span>
          )}
        </div>
        <label className="field">
          <span>
            Kurzbeschrieb <span className="prof-opt">(optional)</span>
          </span>
          <textarea
            className="textarea prof-ta-sm"
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="z. B. Ihr Logo an allen Turnieren der Saison"
          />
        </label>
        <label className="field">
          <span>
            Was die Firma bekommt <span className="prof-opt">(optional)</span>
          </span>
          <textarea
            className="textarea"
            rows={4}
            value={includes}
            onChange={(e) => setIncludes(e.target.value)}
            placeholder={'z. B. Logo auf der Website\nz. B. Nennung bei jedem Heimspiel'}
          />
          <span className="field-hint">Eine Leistung pro Zeile.</span>
        </label>
        <div className="prof-2col">
          <div className="field">
            <label htmlFor="prof-pkg-slots">Anzahl Plätze</label>
            <input className="input num" type="number" inputMode="numeric" min={1} value={slots} onChange={(e) => setSlots(e.target.value)} {...inputProps('slots')} />
            {err('slots')}
          </div>
          <div className="field">
            <label htmlFor="prof-pkg-free">Davon noch frei</label>
            <input className="input num" type="number" inputMode="numeric" min={0} value={free} onChange={(e) => setFree(e.target.value)} {...inputProps('free')} />
            {err('free')}
          </div>
        </div>
      </form>
    </Dialog>
  );
}

function PreviewDialog({ me, photos, onClose }: { me: Seeker; photos: boolean; onClose: () => void }) {
  return (
    <Dialog title="So sehen Firmen Ihr Profil" description="Vorschau, nur zum Lesen. Änderungen machen Sie auf dieser Seite." onClose={onClose} wide>
      <div className="prof-pv">
        <div className="prof-pv-head">
          <Avatar initials={me.initials} tint={me.tint} size="lg" />
          <div>
            <h3 className="prof-pv-name">{me.name}</h3>
            <p className="small muted">
              {me.tagline} · {me.town}
            </p>
          </div>
        </div>
        <p className="prof-text">{me.about}</p>
        {photos ? (
          <ul className="prof-photos prof-photos-sm">
            {[0, 1, 2].map((i) => (
              <li key={i} data-i={i}>
                <span className="prof-photo" aria-hidden="true" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="prof-pv-missing xs">
            <ImagePlus /> Noch keine Fotos. Firmen sehen hier einen leeren Platz.
          </p>
        )}
        <div className="prof-pv-grid">
          <div>
            <p className="label">Eckdaten</p>
            <dl className="facts">
              {me.reach.map((r) => (
                <div key={r.label}>
                  <dt>{r.label}</dt>
                  <dd className="num">{fmtFigure(r.value)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <p className="label">Sucht</p>
            <div className="tags prof-pv-tags">
              {me.needs.map((n) => (
                <span key={n} className="tag">
                  {n}
                </span>
              ))}
            </div>
            <p className="small">
              <span className="muted">Budget pro Partnerschaft:</span> <span className="strong num">{chfRange(me.budget)}</span>
            </p>
            <p className="small">
              <span className="muted">Publikum:</span> {me.audience}
            </p>
          </div>
        </div>
        <div>
          <p className="label">Leistungspakete</p>
          <ul className="prof-pv-pkgs">
            {me.packages.map((p) => {
              const free = Math.max(0, p.slots - p.taken);
              return (
                <li key={p.id}>
                  <span className="strong">{p.name}</span>
                  <span className="small muted">{free === 0 ? `ausgebucht · 0 von ${num(p.slots)} frei` : `${num(free)} von ${num(p.slots)} frei`}</span>
                  <span className="num strong">{chf(p.priceChf)}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="small">
          <span className="muted">Ansprechperson:</span> {me.contact.name}, {me.contact.role}
        </p>
      </div>
    </Dialog>
  );
}
