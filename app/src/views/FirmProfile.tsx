// Firmenprofil and Sponsoring-Kriterien. Mobbin: Linear / Notion settings (one card per topic, edit in place, save
// per card), Gusto company profile (facts beside the editable sections). Each change saves at once with a toast.
import { Check, Pencil, Plus, X } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Avatar, useToast } from '../components/ui';
import { BUDGET_YEAR, budgetOf, KIND_LABEL } from '../components/FirmKit';
import { chf, num } from '../lib/format';
import { useMyPartnerships, useStore } from '../lib/store';
import type { SeekerKind, Sponsor, SupportKind } from '../data/types';
import '../styles/firm.css';

const SUPPORT: { value: SupportKind; hint: string }[] = [
  { value: 'Geld', hint: 'Beiträge in Franken' },
  { value: 'Material', hint: 'Produkte, Ausrüstung, Verpflegung' },
  { value: 'Dienstleistung', hint: 'Arbeit, Beratung, Know-how' },
  { value: 'Infrastruktur', hint: 'Räume, Fahrzeuge, Anlagen' },
];

function Card({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card" aria-labelledby={id}>
      <div className="card-head">
        <h2 id={id}>{title}</h2>
        {action}
      </div>
      <div className="card-body">{children}</div>
    </section>
  );
}

/** Save and discard appear once something changed; before that a quiet note says all is saved. */
function SaveRow({ dirty, disabled, onReset }: { dirty: boolean; disabled?: boolean; onReset: () => void }) {
  if (!dirty) {
    return (
      <p className="firm-saved">
        <Check aria-hidden="true" /> Gespeichert
      </p>
    );
  }
  return (
    <div className="firm-form-actions">
      <button type="submit" className="btn btn-dark" disabled={disabled}>
        <Check /> Speichern
      </button>
      <button type="button" className="btn btn-ghost" onClick={onReset}>
        Verwerfen
      </button>
    </div>
  );
}

/** Franc amounts are typed as plain text: "30000", "30’000" or "30 000" all read as 30000. Empty or invalid: NaN. */
const parseChf = (v: string) => (/^[\d’'\s]+$/.test(v.trim()) ? Number(v.replace(/[^\d]/g, '')) : NaN);

/** A CHF field without spinners: numeric keyboard on phones, grouped "30’000" once the field loses focus. */
function ChfInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="firm-input-chf">
        <input
          className="input num"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => onChange(value.replace(/[’'\s]/g, ''))}
          onBlur={() => {
            const n = parseChf(value);
            if (Number.isFinite(n)) onChange(num(n));
          }}
        />
      </span>
    </label>
  );
}

/** A list of short texts with remove buttons and an add field (Interessen, Ziele). */
function TextList({
  label,
  items,
  placeholder,
  onChange,
  numbered,
}: {
  label: string;
  items: string[];
  placeholder: string;
  onChange: (xs: string[]) => void;
  numbered?: boolean;
}) {
  const [text, setText] = useState('');
  const add = (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || items.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    onChange([...items, t]);
    setText('');
  };
  return (
    <>
      {numbered ? (
        <ol className="firm-goals">
          {items.map((x, i) => (
            <li key={x}>
              <span className="firm-goals-n num">{i + 1}</span>
              <span>{x}</span>
              <button
                type="button"
                className="btn btn-quiet btn-icon btn-sm"
                aria-label={`${x} entfernen`}
                onClick={() => onChange(items.filter((y) => y !== x))}
              >
                <X />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <ul className="firm-taglist">
          {items.map((x) => (
            <li key={x}>
              {x}
              <button type="button" aria-label={`${x} entfernen`} onClick={() => onChange(items.filter((y) => y !== x))}>
                <X />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="firm-add" onSubmit={add}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={label} />
        <button type="submit" className="btn btn-ghost" disabled={!text.trim()}>
          <Plus /> Hinzufügen
        </button>
      </form>
    </>
  );
}

export function FirmProfile() {
  const { dispatch, firm } = useStore();
  const mine = useMyPartnerships();
  const toast = useToast();
  const budget = budgetOf(firm, mine);
  const nextYear = budgetOf(firm, mine, BUDGET_YEAR + 1);
  // "So sehen Vereine Sie": counted from the partnerships, not from a stored number
  const count = (st: string) => mine.filter((p) => p.stage === st).length;
  const partnerLabel =
    [
      count('aktiv') ? `${count('aktiv')} aktive` : '',
      count('vereinbart') ? `${count('vereinbart')} vereinbart` : '',
      count('abgeschlossen') ? `${count('abgeschlossen')} abgeschlossen` : '',
    ]
      .filter(Boolean)
      .join(', ') || 'noch keine';

  const save = (patch: Partial<Sponsor>, text = 'Gespeichert') => {
    dispatch({ type: 'updateSponsor', patch });
    toast(text);
  };

  // Über uns
  const [editAbout, setEditAbout] = useState(false);
  const [about, setAbout] = useState(firm.about);

  // Budget
  const [yearly, setYearly] = useState(num(firm.yearlyBudget));
  const [min, setMin] = useState(num(firm.budget.min));
  const [max, setMax] = useState(num(firm.budget.max));
  const nYearly = parseChf(yearly);
  const nMin = parseChf(min);
  const nMax = parseChf(max);
  const budgetError =
    !yearly || !min || !max || [nYearly, nMin, nMax].some((n) => !Number.isFinite(n) || n < 0)
      ? 'Bitte alle drei Beträge als Zahl eingeben.'
      : nMin > nMax
        ? 'Der Mindestbetrag ist höher als der Höchstbetrag.'
        : nMax > nYearly
          ? 'Eine Partnerschaft kann nicht mehr kosten als das ganze Jahresbudget.'
          : '';
  const budgetDirty = nYearly !== firm.yearlyBudget || nMin !== firm.budget.min || nMax !== firm.budget.max;

  // Kontakt
  const [contactName, setContactName] = useState(firm.contact.name);
  const [contactRole, setContactRole] = useState(firm.contact.role);
  const [response, setResponse] = useState(firm.responseTime);
  const contactDirty = contactName !== firm.contact.name || contactRole !== firm.contact.role || response !== firm.responseTime;

  const toggleOffer = (k: SupportKind) => {
    const on = firm.offers.includes(k);
    if (on && firm.offers.length === 1) {
      toast('Mindestens eine Art der Hilfe braucht es');
      return;
    }
    save({ offers: on ? firm.offers.filter((x) => x !== k) : SUPPORT.map((s) => s.value).filter((x) => x === k || firm.offers.includes(x)) });
  };
  const toggleKind = (k: SeekerKind) => {
    const on = firm.supports.includes(k);
    if (on && firm.supports.length === 1) {
      toast('Mindestens eine Gruppe braucht es');
      return;
    }
    save({
      supports: on
        ? firm.supports.filter((x) => x !== k)
        : (Object.keys(KIND_LABEL) as SeekerKind[]).filter((x) => x === k || firm.supports.includes(x)),
    });
  };

  return (
    <div className="page firm-prof">
      <header className="firm-prof-head">
        <div className="firm-prof-id">
          <Avatar initials={firm.initials} tint={firm.tint} size="xl" />
          <div>
            <p className="label">Firmenprofil</p>
            <h1>{firm.name}</h1>
            <p>
              {firm.industry} · {firm.town} · {firm.employees}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={firm.open}
          className="firm-switch"
          onClick={() =>
            save({ open: !firm.open }, firm.open ? 'Anfragen pausiert: Sie werden nicht mehr vorgeschlagen' : 'Offen für Anfragen: Vereine sehen, dass Sie Partner suchen')
          }
        >
          <span className="firm-switch-track" aria-hidden="true" />
          <span className="firm-switch-text">
            <strong>Offen für Anfragen</strong>
            <span>{firm.open ? 'Vereine sehen, dass Sie Partner suchen' : 'Pausiert: Sie werden nicht vorgeschlagen'}</span>
          </span>
        </button>
      </header>

      <div className="grid-2">
        <div className="stack">
          <Card
            id="about-title"
            title="Über uns"
            action={
              !editAbout && (
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => setEditAbout(true)}>
                  <Pencil /> Bearbeiten
                </button>
              )
            }
          >
            {editAbout ? (
              <form
                className="firm-edit"
                onSubmit={(e) => {
                  e.preventDefault();
                  save({ about: about.trim() });
                  setEditAbout(false);
                }}
              >
                <label className="field">
                  <span className="sr-only">Über uns</span>
                  <textarea className="textarea" rows={5} value={about} onChange={(e) => setAbout(e.target.value)} />
                  <span className="field-hint">Zwei, drei Sätze genügen: wer Sie sind und was Ihnen bei Partnerschaften wichtig ist.</span>
                </label>
                <div className="firm-form-actions">
                  <button type="submit" className="btn btn-dark" disabled={!about.trim()}>
                    <Check /> Speichern
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setAbout(firm.about);
                      setEditAbout(false);
                    }}
                  >
                    Abbrechen
                  </button>
                </div>
              </form>
            ) : (
              <p className="firm-about">{firm.about}</p>
            )}
          </Card>

          <Card id="budget-title" title="Sponsoring-Budget">
            <form
              className="firm-edit"
              onSubmit={(e) => {
                e.preventDefault();
                if (budgetError) return;
                save({ yearlyBudget: nYearly, budget: { min: nMin, max: nMax } });
              }}
            >
              <div className="firm-num-grid">
                <ChfInput label={`Jahresbudget ${BUDGET_YEAR}`} value={yearly} onChange={setYearly} />
                <ChfInput label="Pro Partnerschaft ab" value={min} onChange={setMin} />
                <ChfInput label="Pro Partnerschaft bis" value={max} onChange={setMax} />
              </div>
              {budgetError ? (
                <p className="small" role="alert" style={{ color: 'var(--danger)' }}>
                  {budgetError}
                </p>
              ) : (
                <>
                  <p className="firm-budget-sum">
                    <span className="firm-budget-year">{BUDGET_YEAR}</span>
                    <span>
                      Zugesagt <strong className="num">{chf(budget.used)}</strong>
                    </span>
                    <span>
                      Im Gespräch <strong className="num">{chf(budget.planned)}</strong>
                    </span>
                    <span>
                      Frei <strong className="num">{chf(Math.max(0, nYearly - budget.used - budget.planned))}</strong>
                    </span>
                  </p>
                  {nextYear.used + nextYear.planned > 0 && (
                    <p className="firm-budget-sum">
                      <span className="firm-budget-year">{nextYear.year}</span>
                      <span>
                        Zugesagt <strong className="num">{chf(nextYear.used)}</strong>
                      </span>
                      <span>
                        Im Gespräch <strong className="num">{chf(nextYear.planned)}</strong>
                      </span>
                      <span>
                        Frei <strong className="num">{chf(Math.max(0, nYearly - nextYear.used - nextYear.planned))}</strong>
                      </span>
                    </p>
                  )}
                  <p className="field-hint">
                    Partnerschaften zählen zum Jahr, in dem sie beginnen.
                    {nextYear.used + nextYear.planned > 0 && ` Ihr Budget ${nextYear.year} ist noch nicht erfasst, gerechnet wird mit dem Jahresbudget.`}
                  </p>
                </>
              )}
              <SaveRow
                dirty={budgetDirty}
                disabled={!!budgetError}
                onReset={() => {
                  setYearly(num(firm.yearlyBudget));
                  setMin(num(firm.budget.min));
                  setMax(num(firm.budget.max));
                }}
              />
            </form>
          </Card>

          <Card id="offers-title" title="Was wir bieten">
            <p className="firm-card-hint">Vereine sehen, womit Sie helfen. Wir schlagen Ihnen Profile vor, die genau das suchen.</p>
            <div className="chips">
              {SUPPORT.map((s) => {
                const on = firm.offers.includes(s.value);
                return (
                  <button
                    key={s.value}
                    type="button"
                    className="chip firm-chip-check"
                    aria-pressed={on}
                    onClick={() => toggleOffer(s.value)}
                    title={s.hint}
                  >
                    {on ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
                    {s.value}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card id="kinds-title" title="Wen wir unterstützen">
            <p className="firm-card-hint">Nur diese Gruppen erscheinen unter «Passt zu Ihnen».</p>
            <div className="chips">
              {(Object.keys(KIND_LABEL) as SeekerKind[]).map((k) => {
                const on = firm.supports.includes(k);
                return (
                  <button key={k} type="button" className="chip firm-chip-check" aria-pressed={on} onClick={() => toggleKind(k)}>
                    {on ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
                    {k === 'athlet' ? 'Athletinnen und Athleten' : k === 'kultur' ? 'Kulturvereine' : 'Sportvereine'}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card id="int-title" title="Interessen">
            <p className="firm-card-hint">Sportarten und Themen, die Ihnen wichtig sind. Sie zählen beim Kriterium «Interessen».</p>
            <TextList
              label="Interesse hinzufügen"
              items={firm.interests}
              placeholder="z. B. Frauensport"
              onChange={(interests) => save({ interests })}
            />
          </Card>

          <Card id="goals-title" title="Ziele">
            <p className="firm-card-hint">Was soll eine Partnerschaft Ihrer Firma bringen? Vereine richten ihre Gegenleistungen danach aus.</p>
            <TextList
              label="Ziel hinzufügen"
              items={firm.goals}
              placeholder="z. B. Lernende gewinnen"
              numbered
              onChange={(goals) => save({ goals })}
            />
          </Card>
        </div>

        <aside className="stack">
          <Card id="contact-title" title="Kontakt">
            <form
              className="firm-edit"
              onSubmit={(e) => {
                e.preventDefault();
                save({ contact: { name: contactName.trim(), role: contactRole.trim() }, responseTime: response });
              }}
            >
              <label className="field">
                <span>Name</span>
                <input className="input" value={contactName} onChange={(e) => setContactName(e.target.value)} autoComplete="name" />
              </label>
              <label className="field">
                <span>Funktion</span>
                <input className="input" value={contactRole} onChange={(e) => setContactRole(e.target.value)} />
              </label>
              <label className="field">
                <span>Antwortzeit</span>
                <select className="select" value={response} onChange={(e) => setResponse(e.target.value)}>
                  {['antwortet meist innert 2 Tagen', 'antwortet meist innert 5 Tagen', 'antwortet meist innert 2 Wochen'].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                  {!response.startsWith('antwortet meist innert') && <option>{response}</option>}
                </select>
                <span className="field-hint">Steht in Ihrem Profil. Vereine wissen so, wann sie nachfragen dürfen.</span>
              </label>
              <SaveRow
                dirty={contactDirty}
                disabled={!contactName.trim()}
                onReset={() => {
                  setContactName(firm.contact.name);
                  setContactRole(firm.contact.role);
                  setResponse(firm.responseTime);
                }}
              />
            </form>
          </Card>

          <section className="card card-pad" aria-labelledby="facts-title">
            <h2 id="facts-title" className="firm-facts-title">
              So sehen Vereine Sie
            </h2>
            <dl className="facts">
              <div>
                <dt>Region</dt>
                <dd>{firm.region}</dd>
              </div>
              <div>
                <dt>Bietet</dt>
                <dd>{firm.offers.join(', ')}</dd>
              </div>
              <div>
                <dt>Pro Partnerschaft</dt>
                <dd className="num">
                  {chf(firm.budget.min)} bis {chf(firm.budget.max)}
                </dd>
              </div>
              <div>
                <dt>Partnerschaften</dt>
                <dd className="num">{partnerLabel}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{firm.open ? 'Offen für Anfragen' : 'Pausiert'}</dd>
              </div>
            </dl>
            <p className="muted xs" style={{ marginTop: '0.75rem' }}>
              Ihr Jahresbudget sehen Vereine nicht.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
