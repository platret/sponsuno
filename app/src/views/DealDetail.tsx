// Partnership record page, both sides. Mobbin: Pipedrive / Twenty record (header with stage stepper, tabs, facts
// sidebar), Calendly / Twenty activity timeline grouped by day, Attio note composer under the timeline.
// The club marks counter-services done with a (simulated) proof; the firm sees them read-only, can open the proof,
// say thanks, report participants and ask for a report.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckSquare,
  CircleDot,
  Clock,
  FileText,
  Flag,
  Handshake,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  PenLine,
  Send,
  Upload,
  Users,
} from 'lucide-react';
import { Avatar, Dialog, Empty, KiMark, Link, Loop, Segmented, StagePill, useToast } from '../components/ui';
import { RequestDialog } from '../components/RequestDialog';
import { DuePill, NEXT_NOTE, firmStarted, matchAppointment, term, useDealCtx, waitingForClub, type Counterpart } from '../components/DealShared';
import { chf, dateLong, dateShort, dateWeekday, daysFromToday, monthYear, relDue, relPast, time } from '../lib/format';
import { setQuery, useQuery } from '../lib/router';
import { STAGE_LABEL, useStore } from '../lib/store';
import { TODAY } from '../data/seed';
import type { Appointment, Deliverable, Partnership, Role, Stage, TimelineItem } from '../data/types';
import '../styles/deal.css';

type Tab = 'uebersicht' | 'leistungen' | 'verlauf';
const TABS: { value: Tab; label: string }[] = [
  { value: 'uebersicht', label: 'Übersicht' },
  { value: 'leistungen', label: 'Gegenleistungen' },
  { value: 'verlauf', label: 'Verlauf' },
];

type ProofKind = NonNullable<Deliverable['proof']>['kind'];
const PROOF_ICON = { foto: ImageIcon, link: Link2, datei: FileText };
const PROOF_LABEL = { foto: 'Foto', link: 'Link', datei: 'Datei' };

/** Counter-services where the firm has to say who comes (training, clinic, company tournament). */
const PEOPLE_RE = /mitarbeitend|lernend|training|clinic|plauschturnier/i;
const PEOPLE_MSG = 'Teilnehmende für';

function initialsOf(name: string) {
  const parts = name.replace(/^Dr\.\s*/, '').split(' ');
  return (parts[0][0] + (parts[parts.length - 1][0] ?? '')).toUpperCase();
}

function short(text: string, max = 110) {
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')} …` : text;
}

// ---------- Sample images (simulated proof) ----------

/** Which sample tile the club picked, per deliverable (prototype memory only). */
const pickedTile = new Map<string, number>();
const TILE_NAMES = ['Halle', 'Team', 'Shirts'];

function tileFor(key: string, label: string): number {
  const picked = pickedTile.get(key);
  if (picked !== undefined) return picked;
  let h = 0;
  for (const c of label) h = (h * 31 + c.charCodeAt(0)) % 997;
  return h % 3;
}

/** A plain drawn placeholder in the D1 tints instead of a real photo. */
function SampleImage({ v }: { v: number }) {
  const f = (c: string) => ({ fill: `var(${c})` });
  return (
    <svg className="deal-sample" viewBox="0 0 160 100" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {v === 0 && (
        <>
          <rect width="160" height="100" style={f('--tint-sky')} />
          <rect y="70" width="160" height="30" style={f('--tint-oat')} />
          <rect x="18" y="52" width="70" height="14" style={f('--amber')} />
          <rect x="96" y="52" width="46" height="14" style={f('--ink-blue')} />
          <rect x="79" y="14" width="2" height="56" style={f('--ink-blue')} />
          <rect x="40" y="22" width="80" height="2" style={f('--ink-blue')} />
        </>
      )}
      {v === 1 && (
        <>
          <rect width="160" height="100" style={f('--tint-oat')} />
          {[22, 50, 78, 106, 134].map((x, i) => (
            <g key={x}>
              <rect x={x - 7} y={30 + (i % 2) * 4} width="14" height="14" style={f('--ink-blue')} />
              <rect x={x - 11} y={48 + (i % 2) * 4} width="22" height="40" style={f(i === 2 ? '--amber' : '--tint-sky')} />
            </g>
          ))}
        </>
      )}
      {v === 2 && (
        <>
          <rect width="160" height="100" style={f('--tint-amber')} />
          <path d="M58 18 L70 12 L90 12 L102 18 L116 32 L106 42 L100 36 L100 90 L60 90 L60 36 L54 42 L44 32 Z" style={f('--ink-blue')} />
          <rect x="72" y="30" width="16" height="10" style={f('--amber')} />
        </>
      )}
    </svg>
  );
}

// ---------- Stage stepper ----------

function Stepper({ p, role }: { p: Partnership; role: Role }) {
  const steps: Stage[] = role === 'sponsor' ? ['angefragt', 'gespraech', 'vereinbart', 'aktiv'] : ['entwurf', 'angefragt', 'gespraech', 'vereinbart', 'aktiv'];
  if (p.stage === 'abgesagt') {
    return (
      <div className="deal-steps-off">
        <StagePill stage="abgesagt" />
        <span>{p.nextStep}</span>
      </div>
    );
  }
  const idx = p.stage === 'abgeschlossen' ? steps.length : steps.indexOf(p.stage);
  return (
    <div className="deal-steps-wrap">
      <p className="deal-steps-sum" aria-hidden="true">
        {p.stage === 'abgeschlossen' ? (
          'Abgeschlossen · alle Schritte erledigt'
        ) : (
          <>
            Schritt {idx + 1} von {steps.length} · <strong>{STAGE_LABEL[p.stage]}</strong>
          </>
        )}
      </p>
      <ol className="deal-steps" aria-label="Fortschritt der Partnerschaft">
        {steps.map((s, i) => {
          const state = i < idx ? 'done' : i === idx ? 'current' : 'todo';
          return (
            <li key={s} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="deal-step-mark" aria-hidden="true">
                {state === 'done' && <Check />}
              </span>
              <span className="deal-step-label">
                {STAGE_LABEL[s]}
                {state === 'done' && <span className="sr-only"> (erledigt)</span>}
              </span>
            </li>
          );
        })}
        {p.stage === 'abgeschlossen' && (
          <li data-state="end" aria-current="step">
            <span className="deal-step-mark" aria-hidden="true">
              <Flag />
            </span>
            <span className="deal-step-label">Abgeschlossen</span>
          </li>
        )}
      </ol>
    </div>
  );
}

// ---------- Dialogs ----------

const FAKE_FILES = [
  { name: 'Nachweis_Nennung.pdf', size: '180 KB' },
  { name: 'Scan_Jahresbericht.pdf', size: '1,2 MB' },
  { name: 'Screenshot_Website.png', size: '640 KB' },
];
const URL_RE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i;

function dueLine(d: Deliverable) {
  const days = daysFromToday(d.due);
  if (days < 0) return <span className="tag tag-warn">{relDue(d.due)}</span>;
  if (days === 0) return <span className="tag tag-amber">heute fällig</span>;
  return <span className="deal-due">noch nicht fällig · bis {dateShort(d.due)}</span>;
}

/**
 * "Nachweis anhängen": step 1 picks the counter-service (due ones preselected), step 2 attaches a simulated proof.
 * The main button stays off until a photo, a link or a file was chosen; "Ohne Nachweis erledigt" is the way out.
 */
function ProofDialog({
  pid,
  items,
  start,
  onClose,
  onDone,
}: {
  pid: string;
  items: Deliverable[];
  start?: Deliverable;
  onClose: () => void;
  onDone: (d: Deliverable, proof?: NonNullable<Deliverable['proof']>) => void;
}) {
  const preselect = start ?? items.find((d) => daysFromToday(d.due) <= 0) ?? items[0];
  const [step, setStep] = useState<'pick' | 'proof'>(start || items.length <= 1 ? 'proof' : 'pick');
  const [dId, setDId] = useState(preselect?.id ?? '');
  const d = items.find((x) => x.id === dId) ?? start ?? preselect;
  const [kind, setKind] = useState<ProofKind>('foto');
  const [tile, setTile] = useState<number | null>(null);
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<string | null>(null);
  const [label, setLabel] = useState(`Foto vom ${dateShort(TODAY)}`);
  const touched = useRef(false);

  if (!d) return null;
  const urlOk = URL_RE.test(url.trim());
  const chosen = kind === 'foto' ? tile !== null : kind === 'link' ? urlOk : file !== null;

  function pickKind(k: ProofKind) {
    setKind(k);
    if (!touched.current) setLabel(k === 'foto' ? `Foto vom ${dateShort(TODAY)}` : k === 'link' ? `Beitrag vom ${dateShort(TODAY)}` : file ?? 'Dokument');
  }

  if (step === 'pick') {
    return (
      <Dialog
        title="Nachweis anhängen"
        description="Für welche Gegenleistung?"
        onClose={onClose}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Abbrechen
            </button>
            <button type="button" className="btn btn-dark" onClick={() => setStep('proof')}>
              Weiter <ArrowRight />
            </button>
          </>
        }
      >
        <fieldset className="deal-pick">
          <legend className="sr-only">Gegenleistung wählen</legend>
          {items.map((x) => (
            <label key={x.id} className="deal-pick-row" data-checked={x.id === dId || undefined}>
              <input type="radio" name="deal-pick" checked={x.id === dId} onChange={() => setDId(x.id)} />
              <span className="deal-pick-main">
                <span className="deal-pick-text">{x.text}</span>
                {dueLine(x)}
              </span>
            </label>
          ))}
        </fieldset>
      </Dialog>
    );
  }

  return (
    <Dialog
      title="Nachweis anhängen"
      description={d.text}
      wide
      onClose={onClose}
      footer={
        <>
          {!start && items.length > 1 && (
            <button type="button" className="btn btn-quiet deal-foot-left" onClick={() => setStep('pick')}>
              <ArrowLeft /> Zurück
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={() => onDone(d)}>
            Ohne Nachweis erledigt
          </button>
          <button
            type="button"
            className="btn btn-dark"
            disabled={!chosen || !label.trim()}
            onClick={() => {
              if (kind === 'foto' && tile !== null) pickedTile.set(`${pid}:${d.id}`, tile);
              onDone(d, { kind, label: label.trim() });
            }}
          >
            <Check /> Als erbracht markieren
          </button>
        </>
      }
    >
      <div className="field">
        <span>Art des Nachweises</span>
        <Segmented
          label="Art des Nachweises"
          value={kind}
          onChange={pickKind}
          options={(['foto', 'link', 'datei'] as const).map((k) => {
            const I = PROOF_ICON[k];
            return { value: k, label: (<><I aria-hidden="true" /> {PROOF_LABEL[k]}</>) as ReactNode };
          })}
        />
      </div>

      {kind === 'foto' && (
        <div className="field">
          <span id="deal-tiles">Foto wählen</span>
          <div className="deal-tiles" role="group" aria-labelledby="deal-tiles">
            {TILE_NAMES.map((n, i) => (
              <button key={n} type="button" className="deal-tile" aria-pressed={tile === i} onClick={() => setTile(i)}>
                <SampleImage v={i} />
                <span>
                  {tile === i && <Check aria-hidden="true" />} {n}
                </span>
              </button>
            ))}
          </div>
          <span className="field-hint">Beispielbilder: im Prototyp wird nichts hochgeladen.</span>
        </div>
      )}
      {kind === 'link' && (
        <label className="field">
          <span>Link zum Beitrag</span>
          <input
            className="input"
            type="url"
            inputMode="url"
            placeholder="https://instagram.com/p/…"
            value={url}
            aria-invalid={url.trim() !== '' && !urlOk}
            onChange={(e) => setUrl(e.target.value)}
          />
          <span className="field-hint">{url.trim() && !urlOk ? 'Das sieht noch nicht wie ein Link aus, z. B. https://instagram.com/p/abc' : 'Ein Link auf den Beitrag oder die Seite.'}</span>
        </label>
      )}
      {kind === 'datei' && (
        <fieldset className="deal-pick">
          <legend className="deal-legend">Datei wählen</legend>
          {FAKE_FILES.map((f) => (
            <label key={f.name} className="deal-pick-row" data-checked={file === f.name || undefined}>
              <input
                type="radio"
                name="deal-file"
                checked={file === f.name}
                onChange={() => {
                  setFile(f.name);
                  if (!touched.current) setLabel(f.name.replace(/\.\w+$/, '').replace(/_/g, ' '));
                }}
              />
              <FileText className="deal-file-icon" aria-hidden="true" />
              <span className="deal-pick-main">
                <span className="deal-pick-text">{f.name}</span>
                <span className="deal-due">{f.size}</span>
              </span>
            </label>
          ))}
          <span className="field-hint">Beispieldateien: im Prototyp wird nichts hochgeladen.</span>
        </fieldset>
      )}

      <label className="field">
        <span>Bezeichnung</span>
        <input
          className="input"
          value={label}
          onChange={(e) => {
            touched.current = true;
            setLabel(e.target.value);
          }}
        />
        <span className="field-hint">So sieht die Firma den Nachweis in der Partnerschaft.</span>
      </label>
    </Dialog>
  );
}

function ProofPreview({ pid, d, onClose }: { pid: string; d: Deliverable; onClose: () => void }) {
  const proof = d.proof!;
  return (
    <Dialog
      title={`${PROOF_LABEL[proof.kind]}: ${proof.label}`}
      description={d.text}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Schliessen
        </button>
      }
    >
      {proof.kind === 'foto' && (
        <figure className="deal-figure">
          <SampleImage v={tileFor(`${pid}:${d.id}`, proof.label)} />
          <figcaption>
            <span className="strong">{proof.label}</span>
            <span className="muted"> · Beispielbild</span>
          </figcaption>
        </figure>
      )}
      {proof.kind === 'link' && (
        <div className="deal-link-box">
          <Link2 aria-hidden="true" />
          <span>
            <span className="strong">{proof.label}</span>
            <span className="deal-url">https://instagram.com/p/vctalwind-{d.id}</span>
          </span>
        </div>
      )}
      {proof.kind === 'datei' && (
        <div className="deal-link-box">
          <FileText aria-hidden="true" />
          <span>
            <span className="strong">{/\.\w{3,4}$/.test(proof.label) ? proof.label : `${proof.label}.pdf`}</span>
            <span className="deal-url">PDF · 240 KB</span>
          </span>
        </div>
      )}
      <p className="muted small">Im Prototyp sind Nachweise Beispiele, nichts davon ist echt.</p>
    </Dialog>
  );
}

const DECLINE_REASONS = ['Budget ist bereits vergeben', 'Passt nicht zu unseren Zielen', 'Zeitpunkt passt nicht', 'Anderer Grund'];

function DeclineDialog({ name, withdraw, onClose, onDone }: { name: string; withdraw: boolean; onClose: () => void; onDone: (reason: string, note: string) => void }) {
  const [reason, setReason] = useState(DECLINE_REASONS[0]);
  const [note, setNote] = useState('');
  return (
    <Dialog
      title={withdraw ? 'Interesse zurückziehen' : 'Absagen'}
      description={
        withdraw ? `${name} sieht, dass Sie Ihr Interesse zurückgezogen haben, mit dem Grund.` : `${name} erhält Ihre Absage mit dem Grund. Eine freundliche Absage hilft dem Verein weiter.`
      }
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button type="button" className="btn btn-dark" onClick={() => onDone(reason, note.trim())}>
            {withdraw ? 'Zurückziehen' : 'Absage senden'}
          </button>
        </>
      }
    >
      <fieldset className="deal-reasons">
        <legend>Grund</legend>
        {DECLINE_REASONS.map((r) => (
          <label key={r} className="check">
            <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
            {r}
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>Nachricht (optional)</span>
        <textarea className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Melden Sie sich gerne im Herbst wieder." />
      </label>
    </Dialog>
  );
}

/** A message with editable, prefilled text (firm: "Bericht anfordern"). */
function MessageDialog({ title, description, initial, onClose, onSend }: { title: string; description: string; initial: string; onClose: () => void; onSend: (text: string) => void }) {
  const [text, setText] = useState(initial);
  return (
    <Dialog
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button type="button" className="btn btn-dark" disabled={!text.trim()} onClick={() => onSend(text.trim())}>
            <Send /> Senden (Prototyp)
          </button>
        </>
      }
    >
      <label className="field">
        <span>Nachricht</span>
        <textarea className="textarea deal-msg-area" rows={8} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
    </Dialog>
  );
}

function PeopleDialog({ d, appt, onClose, onSend }: { d: Deliverable; appt?: Appointment; onClose: () => void; onSend: (count: number, names: string) => void }) {
  const [count, setCount] = useState('6');
  const [names, setNames] = useState('');
  const n = Math.round(Number(count));
  const ok = Number.isFinite(n) && n >= 1 && n <= 60;
  return (
    <Dialog
      title="Teilnehmende melden"
      description={`${d.text}${appt ? `, ${dateWeekday(appt.at)}, ${time(appt.at)} Uhr` : `, bis ${dateLong(d.due)}`}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button type="button" className="btn btn-dark" disabled={!ok} onClick={() => onSend(n, names.trim())}>
            <Send /> Melden (Prototyp)
          </button>
        </>
      }
    >
      <label className="field">
        <span>Anzahl Personen</span>
        <input className="input deal-count" type="number" inputMode="numeric" min={1} max={60} value={count} onChange={(e) => setCount(e.target.value)} aria-invalid={!ok} />
        {!ok && <span className="field-hint">Bitte eine Zahl zwischen 1 und 60.</span>}
      </label>
      <label className="field">
        <span>Namen (optional)</span>
        <textarea className="textarea" rows={4} value={names} onChange={(e) => setNames(e.target.value)} placeholder="Eine Person pro Zeile" />
        <span className="field-hint">Der Verein erhält die Meldung als Nachricht.</span>
      </label>
    </Dialog>
  );
}

// ---------- Timeline ----------

const KIND_ICON: Record<TimelineItem['kind'], ReactNode> = {
  status: <CircleDot />,
  nachricht: <MessageSquare />,
  leistung: <CheckSquare />,
  notiz: <PenLine />,
  ki: <Loop />,
};

function Timeline({ items, who }: { items: TimelineItem[]; who: (by: TimelineItem['by']) => string }) {
  const sorted = [...items].sort((a, b) => a.at.localeCompare(b.at));
  const days: { day: string; items: TimelineItem[] }[] = [];
  for (const t of sorted) {
    const day = t.at.slice(0, 10);
    const last = days[days.length - 1];
    if (last?.day === day) last.items.push(t);
    else days.push({ day, items: [t] });
  }
  if (!sorted.length) return <p className="muted small deal-pad">Noch keine Einträge.</p>;
  return (
    <div className="deal-tl">
      {days.map((g) => (
        <section key={g.day} className="deal-tl-day" aria-label={dateLong(g.day)}>
          <h3 className="label">{g.day === TODAY ? 'Heute' : daysFromToday(g.day) === -1 ? 'Gestern' : dateLong(g.day)}</h3>
          <ol>
            {g.items.map((t) => (
              <li key={t.id} className="deal-tl-item" data-kind={t.kind} data-by={t.by}>
                <span className="deal-tl-icon" aria-hidden="true">
                  {KIND_ICON[t.kind]}
                </span>
                <div className="deal-tl-body">
                  <p className="deal-tl-meta">
                    <span className="strong">{who(t.by)}</span>
                    <span className="muted"> · {time(t.at)}</span>
                  </p>
                  <p className={t.kind === 'nachricht' ? 'deal-tl-msg' : 'deal-tl-text'}>{t.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

// ---------- "Zum Gespräch": a short preparation for the next talk ----------

function TalkPrep({ p, appt, role, cp }: { p: Partnership; appt: Appointment; role: Role; cp: Counterpart }) {
  const other: Role = role === 'sponsor' ? 'seeker' : 'sponsor';
  const msgs = [...p.timeline].filter((t) => t.kind === 'nachricht').sort((a, b) => a.at.localeCompare(b.at));
  const theirs = msgs.filter((t) => t.by === other).pop();
  const ours = msgs.filter((t) => t.by === role).pop();
  const dls = p.deliverables.map((d) => d.text);
  const dlText = dls.length ? `${dls.slice(0, 2).join(', ')}${dls.length > 2 ? ` und ${dls.length - 2} weitere` : ''}` : 'noch keine Gegenleistungen festgelegt';
  const points = [
    role === 'sponsor' ? `${cp.name} fragt nach: ${p.title} (${p.support})` : `Sie fragen nach: ${p.title} (${p.support})`,
    `${chf(p.valueChf)} für ${term(p)}; dafür ${dlText}`,
    theirs ? `Zuletzt von ${cp.name}: «${short(theirs.text, 90)}»` : ours ? `Ihre letzte Nachricht: «${short(ours.text, 90)}»` : `Noch keine Nachrichten im Verlauf.`,
  ];
  const questions =
    role === 'sponsor'
      ? [`Passt die Laufzeit ${term(p)} zu unserem Budgetjahr?`, `Wie weist ${cp.name} die Gegenleistungen nach (Fotos, kurzer Bericht)?`]
      : [`Passt die Laufzeit ${term(p)} für ${cp.name}?`, `Welche Gegenleistung ist ${cp.name} am wichtigsten?`];
  return (
    <section className="card deal-prep" id="gespraech" aria-labelledby="prep-title">
      <div className="deal-prep-top">
        {role === 'seeker' ? <KiMark>vom KI-Manager vorbereitet</KiMark> : <span className="label">Vorbereitung</span>}
        <h2 id="prep-title">Zum Gespräch</h2>
        <p className="deal-prep-when">
          <CalendarDays aria-hidden="true" />
          <span>
            {dateWeekday(appt.at)}, {time(appt.at)} Uhr · {appt.place}
            {appt.tentative && <span className="tag tag-soft">noch nicht bestätigt</span>}
          </span>
        </p>
      </div>
      <ul className="deal-prep-points">
        {points.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <div className="deal-prep-q">
        <h3 className="label">Offene Fragen</h3>
        <ol>
          {questions.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ---------- Page ----------

export function DealDetail({ id }: { id?: string }) {
  const { state, dispatch, partnership, me, firm } = useStore();
  const ctx = useDealCtx();
  const { role, base } = ctx;
  const toast = useToast();
  const q = useQuery();
  const tabParam = q.get('tab') as Tab | null;
  const tab: Tab = tabParam && TABS.some((t) => t.value === tabParam) ? tabParam : 'uebersicht';

  const [proofOpen, setProofOpen] = useState<{ start?: Deliverable } | null>(null);
  const [preview, setPreview] = useState<Deliverable | null>(null);
  const [declining, setDeclining] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [people, setPeople] = useState<Deliverable | null>(null);
  const [msg, setMsg] = useState('');
  const [focusComposer, setFocusComposer] = useState(0);
  const [thanked, setThanked] = useState<string[]>([]);
  const composer = useRef<HTMLTextAreaElement>(null);
  const closeProof = useCallback(() => setProofOpen(null), []);
  const closePreview = useCallback(() => setPreview(null), []);
  const closeDecline = useCallback(() => setDeclining(false), []);
  const closeRequest = useCallback(() => setRequesting(false), []);
  const closeReport = useCallback(() => setReporting(false), []);
  const closePeople = useCallback(() => setPeople(null), []);

  useEffect(() => {
    if (focusComposer && tab === 'verlauf') {
      composer.current?.focus();
      composer.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [focusComposer, tab]);

  // Links from the weekly brief end in #gespraech: bring the preparation into view
  useEffect(() => {
    if (tab !== 'uebersicht' || location.hash !== '#gespraech') return;
    const t = window.setTimeout(() => document.getElementById('gespraech')?.scrollIntoView({ block: 'start' }), 50);
    return () => window.clearTimeout(t);
  }, [id, tab]);

  const p = id ? partnership(id) : undefined;
  const mine = p && (role === 'sponsor' ? p.sponsorId === state.sponsorId && p.stage !== 'entwurf' : p.seekerId === state.seekerId);

  if (!p || !mine) {
    return (
      <div className="page deal">
        <Link to={base} className="back">
          <ArrowLeft /> Partnerschaften
        </Link>
        <div className="card">
          <Empty icon={<Handshake />} title="Diese Partnerschaft gibt es hier nicht">
            <p>Vielleicht gehört sie zur anderen Seite oder der Link ist alt.</p>
            <Link to={base} className="btn btn-ghost btn-sm">
              Zu Ihren Partnerschaften
            </Link>
          </Empty>
        </div>
      </div>
    );
  }

  const cp: Counterpart = ctx.counterpart(p);
  const self = role === 'sponsor' ? firm : me;
  const draft = ctx.openDraft(p);
  const who = (by: TimelineItem['by']) => (by === role ? 'Sie' : by === 'ki' ? 'KI-Manager' : by === 'system' ? 'System' : cp.name);
  // The club's KI work and private notes stay on the club's side
  const timeline = role === 'sponsor' ? p.timeline.filter((t) => t.kind !== 'ki' && t.kind !== 'notiz') : p.timeline;

  const openDeliverables = p.deliverables.filter((d) => !d.done).sort((a, b) => a.due.localeCompare(b.due));
  const doneDeliverables = p.deliverables.filter((d) => d.done).sort((a, b) => a.due.localeCompare(b.due));
  const doneCount = doneDeliverables.length;
  const appointments = state.appointments
    .filter((a) => a.partnershipId === p.id && a.role === role && a.at.slice(0, 10) >= TODAY)
    .sort((a, b) => a.at.localeCompare(b.at));
  const nextAppt = matchAppointment(p.nextStep, appointments);
  const talkAppt = p.stage === 'gespraech' ? nextAppt ?? appointments[0] : undefined;
  const created = [...p.timeline].sort((a, b) => a.at.localeCompare(b.at))[0]?.at;
  const running = p.stage === 'aktiv' || p.stage === 'abgeschlossen';
  // The club ticks off counter-services only once they are agreed
  const canTick = role === 'seeker' && (p.stage === 'vereinbart' || p.stage === 'aktiv');
  const started = firmStarted(p);
  const waiting = waitingForClub(p);

  // Firm: the next counter-service where it has to say who comes, until it did
  const peopleDl = role === 'sponsor' && p.stage === 'aktiv' ? openDeliverables.find((d) => PEOPLE_RE.test(d.text)) : undefined;
  const peopleReported = (d: Deliverable) => p.timeline.some((t) => t.by === 'sponsor' && t.text.startsWith(`${PEOPLE_MSG} «${d.text}»`));
  const peopleOpen = peopleDl && !peopleReported(peopleDl) ? peopleDl : undefined;

  const setTab = (t: Tab) => setQuery({ tab: t === 'uebersicht' ? null : t });
  const writeMessage = (prefill?: string) => {
    if (prefill !== undefined && !msg.trim()) setMsg(prefill);
    setTab('verlauf');
    setFocusComposer((n) => n + 1);
  };
  const move = (stage: Stage, text: string, note = NEXT_NOTE[stage]) => {
    dispatch({ type: 'stage', id: p.id, stage, by: role, note });
    toast(text);
  };
  const send = () => {
    const text = msg.trim();
    if (!text) return;
    dispatch({ type: 'message', id: p.id, by: role, text });
    setMsg('');
    toast('Nachricht gesendet (Prototyp)');
  };

  // ---- Header actions by stage and role: at most one orange button ----
  let primary: ReactNode = null;
  let status: ReactNode = null;
  const secondary: ReactNode[] = [];
  let msgMain = false;
  if (role === 'seeker') {
    if (p.stage === 'entwurf') {
      primary = draft ? (
        <Link to={`/ki-manager/${draft.id}`} className="btn btn-primary">
          <Loop className="deal-btn-loop" /> Entwurf öffnen
        </Link>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => setRequesting(true)}>
          <PenLine /> Anfrage schreiben
        </button>
      );
    } else if (waiting) {
      primary = (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => writeMessage(`Guten Tag ${cp.contact.name}\n\nDanke für Ihr Interesse an unserem Verein. Gerne erzählen wir Ihnen mehr. Passt Ihnen ein kurzes Gespräch?\n\nFreundliche Grüsse\n${self.contact.name}`)}
        >
          <Send /> Interesse beantworten
        </button>
      );
    } else if (p.stage === 'angefragt') {
      primary = draft ? (
        <Link to={`/ki-manager/${draft.id}`} className="btn btn-primary">
          <Loop className="deal-btn-loop" /> Nachfassen
        </Link>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => writeMessage(`Guten Tag ${cp.contact.name}\n\nIch wollte kurz nachfragen, ob Sie Zeit hatten, unsere Anfrage anzuschauen. Gerne beantworte ich Ihre Fragen.\n\nFreundliche Grüsse\n${self.contact.name}`)}
        >
          <Send /> Nachfassen
        </button>
      );
    } else if (p.stage === 'gespraech') {
      primary = (
        <button type="button" className="btn btn-primary" onClick={() => move('vereinbart', 'Vereinbarung vorgeschlagen (Prototyp)', `Warten auf Bestätigung von ${cp.name}`)}>
          <Handshake /> Vereinbarung vorschlagen
        </button>
      );
    } else if (p.stage === 'vereinbart') {
      primary = (
        <button type="button" className="btn btn-primary" onClick={() => move('aktiv', 'Partnerschaft ist jetzt aktiv', 'Erste Gegenleistung planen')}>
          <Check /> Als aktiv markieren
        </button>
      );
    } else if (p.stage === 'aktiv' && openDeliverables.length) {
      primary = (
        <button type="button" className="btn btn-primary" onClick={() => setProofOpen({})}>
          <Upload /> Nachweis anhängen
        </button>
      );
    } else if (p.stage === 'abgeschlossen') {
      primary = draft ? (
        <Link to={`/ki-manager/${draft.id}`} className="btn btn-primary">
          <Loop className="deal-btn-loop" /> Verlängerung vorschlagen
        </Link>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => writeMessage(`Guten Tag ${cp.contact.name}\n\nDanke für die gute Zusammenarbeit. Wir würden sie gerne weiterführen. Passt Ihnen ein kurzes Gespräch?\n\nFreundliche Grüsse\n${self.contact.name}`)}
        >
          <Send /> Verlängerung vorschlagen
        </button>
      );
    } else if (p.stage === 'abgesagt') {
      secondary.push(
        <Link key="find" to="/sponsoren" className="btn btn-ghost">
          Ähnliche Sponsoren finden
        </Link>,
      );
    }
  } else {
    if (waiting) {
      // The firm made the first move: nothing to push until the club answers
      status = (
        <span className="deal-wait">
          <Clock aria-hidden="true" /> Wartet auf Antwort
        </span>
      );
    } else if (p.stage === 'angefragt') {
      primary = (
        <Link to={`/firma/anfragen/${p.id}`} className="btn btn-primary">
          Anfrage beantworten <ArrowRight />
        </Link>
      );
    } else if (p.stage === 'gespraech') {
      primary = (
        <button type="button" className="btn btn-primary" onClick={() => move('vereinbart', 'Vereinbarung vorgeschlagen (Prototyp)', `Warten auf Bestätigung von ${cp.name}`)}>
          <Handshake /> Vereinbarung vorschlagen
        </button>
      );
    } else if (p.stage === 'vereinbart') {
      primary = (
        <button type="button" className="btn btn-primary" onClick={() => move('aktiv', 'Vereinbarung bestätigt (Prototyp)', 'Partnerschaft läuft')}>
          <Check /> Bestätigen
        </button>
      );
    } else if (p.stage === 'aktiv') {
      if (peopleOpen) {
        primary = (
          <button type="button" className="btn btn-primary" onClick={() => setPeople(peopleOpen)}>
            <Users /> Teilnehmende melden
          </button>
        );
      } else msgMain = true;
    }
  }
  if (p.stage !== 'abgesagt' && p.stage !== 'entwurf') {
    secondary.push(
      <button key="msg" type="button" className={`btn ${msgMain ? 'btn-dark' : 'btn-ghost'}`} onClick={() => writeMessage()}>
        <MessageSquare /> Nachricht
      </button>,
    );
  }
  if (role === 'sponsor' && p.stage === 'aktiv') {
    secondary.push(
      <button key="report" type="button" className="btn btn-ghost" onClick={() => setReporting(true)}>
        <FileText /> Bericht anfordern
      </button>,
    );
  }
  if (role === 'sponsor' && (p.stage === 'gespraech' || (p.stage === 'angefragt' && started))) {
    secondary.push(
      <button key="no" type="button" className="btn btn-quiet deal-decline-btn" onClick={() => setDeclining(true)}>
        {started ? 'Interesse zurückziehen' : 'Absagen'}
      </button>,
    );
  }

  const proofButton = (d: Deliverable) => {
    if (!d.proof) return null;
    const I = PROOF_ICON[d.proof.kind];
    return (
      <button type="button" className="tag tag-soft deal-proof" onClick={() => setPreview(d)} aria-label={`Nachweis ansehen: ${d.proof.label}`}>
        <I aria-hidden="true" />
        <span>{d.proof.label}</span>
      </button>
    );
  };

  const deliverableRow = (d: Deliverable, compact = false) => {
    const days = daysFromToday(d.due);
    const late = !d.done && days < 0;
    const reported = PEOPLE_RE.test(d.text) && peopleReported(d);
    return (
      <li key={d.id} className="deal-dl" data-done={d.done} data-tick={canTick || undefined}>
        {canTick && (
          <button
            type="button"
            className="deal-check"
            role="checkbox"
            aria-checked={d.done}
            aria-label={d.done ? `${d.text}: wieder als offen markieren` : `${d.text}: als erbracht markieren`}
            onClick={() => {
              if (d.done) {
                dispatch({ type: 'deliverable', id: p.id, deliverableId: d.id, done: false });
                toast('Als offen markiert');
              } else setProofOpen({ start: d });
            }}
          >
            {d.done && <Check />}
          </button>
        )}
        <div className="deal-dl-main">
          <span className="deal-dl-text">{d.text}</span>
          <span className="deal-dl-sub">
            {canTick ? (
              d.done ? (
                <span className="tag tag-ok">erbracht</span>
              ) : (
                <span className={late ? 'tag tag-warn' : 'deal-due'}>{late ? relDue(d.due) : `Fällig ${days < 14 ? relDue(d.due) : `am ${dateLong(d.due)}`}`}</span>
              )
            ) : (
              <>
                <DuePill d={d} />
                {!d.done && daysFromToday(d.due) > 21 && <span className="deal-due">bis {dateLong(d.due)}</span>}
              </>
            )}
            {d.done && proofButton(d)}
            {role === 'sponsor' && reported && !d.done && <span className="tag tag-soft">Teilnehmende gemeldet</span>}
          </span>
        </div>
        {role === 'sponsor' && d.done && !compact && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={thanked.includes(d.id)}
            onClick={() => {
              dispatch({ type: 'message', id: p.id, by: 'sponsor', text: `Danke für «${d.text}». Das freut uns sehr!` });
              setThanked((xs) => [...xs, d.id]);
              toast('Dank gesendet (Prototyp)');
            }}
          >
            {thanked.includes(d.id) ? 'Gedankt' : 'Danke sagen'}
          </button>
        )}
        {role === 'sponsor' && p.stage === 'aktiv' && !d.done && !compact && PEOPLE_RE.test(d.text) && !reported && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPeople(d)}>
            <Users /> Teilnehmende melden
          </button>
        )}
      </li>
    );
  };

  const overdueCount = openDeliverables.filter((d) => daysFromToday(d.due) < 0).length;
  const progress = (
    <div className="deal-progress">
      <div className="deal-progress-top">
        <span className="strong">
          Erbracht {doneCount} von {p.deliverables.length}
        </span>
        {overdueCount > 0 && <span className="tag tag-warn">{overdueCount} überfällig</span>}
      </div>
      <div className="bar" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={p.deliverables.length} aria-label="Gegenleistungen erbracht">
        <i style={{ width: `${p.deliverables.length ? (doneCount / p.deliverables.length) * 100 : 0}%` }} />
      </div>
    </div>
  );

  return (
    <div className="page deal deal-detail">
      <Link to={base} className="back">
        <ArrowLeft /> Partnerschaften
      </Link>

      <header className="deal-rec-head">
        <div className="deal-rec-id">
          <Avatar initials={cp.initials} tint={cp.tint} size="lg" />
          <div className="deal-rec-text">
            <Link to={ctx.profileHref(p)} className="deal-rec-who">
              {cp.name}
            </Link>
            <h1>{p.title}</h1>
            <p className="deal-rec-facts">
              <StagePill stage={p.stage} />
              <span className="num strong">{chf(p.valueChf)}</span>
              <span>
                {dateLong(p.start)} – {dateLong(p.end)}
              </span>
            </p>
          </div>
        </div>
        {(primary || status || secondary.length > 0) && (
          <div className="deal-rec-actions" data-wait={status ? true : undefined}>
            {status}
            {primary}
            {secondary}
          </div>
        )}
      </header>

      <Stepper p={p} role={role} />

      <div className="tabs deal-tabs" role="tablist" aria-label="Bereiche">
        {TABS.map((t) => (
          <button key={t.value} type="button" role="tab" id={`tab-${t.value}`} aria-selected={tab === t.value} aria-controls="deal-panel" onClick={() => setTab(t.value)}>
            {t.label}
            {t.value === 'leistungen' && p.deliverables.length > 0 && (
              <span className="count num">
                {doneCount}/{p.deliverables.length}
              </span>
            )}
            {t.value === 'verlauf' && <span className="count num">{timeline.length}</span>}
          </button>
        ))}
      </div>

      <div className="grid-2 deal-grid">
        <div className="stack deal-main" id="deal-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === 'uebersicht' && (
            <>
              {talkAppt && <TalkPrep p={p} appt={talkAppt} role={role} cp={cp} />}

              <section className="deal-next" aria-label="Nächster Schritt">
                <p className="label">Nächster Schritt</p>
                <p className="deal-next-text">{p.nextStep}</p>
                {nextAppt && nextAppt !== talkAppt && (
                  <p className="deal-next-sub">
                    <CalendarDays aria-hidden="true" /> {dateShort(nextAppt.at)}, {time(nextAppt.at)} Uhr · {nextAppt.place}
                  </p>
                )}
              </section>

              {!running && p.stage !== 'abgesagt' && (
                <section className="card" aria-labelledby="agreed-title">
                  <div className="card-head">
                    <h2 id="agreed-title">{p.stage === 'vereinbart' ? 'Vereinbart' : 'Vorschlag'}</h2>
                    {p.stage !== 'vereinbart' && <span className="muted small">noch nicht bestätigt</span>}
                  </div>
                  <dl className="deal-agreed">
                    <div>
                      <dt>Titel</dt>
                      <dd>{p.title}</dd>
                    </div>
                    <div>
                      <dt>Unterstützung</dt>
                      <dd>{p.support}</dd>
                    </div>
                    <div>
                      <dt>Wert pro Laufzeit</dt>
                      <dd className="num">{chf(p.valueChf)}</dd>
                    </div>
                    <div>
                      <dt>Laufzeit</dt>
                      <dd>{term(p)}</dd>
                    </div>
                  </dl>
                </section>
              )}

              {p.deliverables.length > 0 &&
                (running ? (
                  <section className="card" aria-labelledby="up-title">
                    <div className="card-head">
                      <h2 id="up-title">Gegenleistungen</h2>
                      <button type="button" className="link-arrow deal-linkbtn" onClick={() => setTab('leistungen')}>
                        Alle ansehen <ArrowRight />
                      </button>
                    </div>
                    <div className="deal-pad">{progress}</div>
                    {doneDeliverables.length > 0 && <ul className="rows deal-dls">{doneDeliverables.map((d) => deliverableRow(d, true))}</ul>}
                    {openDeliverables.length > 0 ? (
                      <>
                        <h3 className="label deal-sub-head">Als Nächstes</h3>
                        <ul className="rows deal-dls">{openDeliverables.slice(0, 3).map((d) => deliverableRow(d, true))}</ul>
                      </>
                    ) : (
                      <p className="deal-pad muted small">Alle Gegenleistungen sind erbracht.</p>
                    )}
                  </section>
                ) : (
                  <section className="card" aria-labelledby="up-title">
                    <div className="card-head">
                      <h2 id="up-title">{p.stage === 'vereinbart' ? 'Vereinbarte Gegenleistungen' : 'Geplante Gegenleistungen'}</h2>
                    </div>
                    <ul className="rows deal-dls">{[...p.deliverables].sort((a, b) => a.due.localeCompare(b.due)).map((d) => deliverableRow(d, true))}</ul>
                  </section>
                ))}

              <section className="card" aria-labelledby="contacts-title">
                <div className="card-head">
                  <h2 id="contacts-title">Kontakte</h2>
                </div>
                <ul className="rows">
                  {[
                    { c: cp.contact, org: cp.name, you: false },
                    { c: self.contact, org: self.name, you: true },
                  ].map(({ c, org, you }) => (
                    <li key={org} className="row">
                      <span className="avatar avatar-sm" data-tint={you ? 'oat' : 'sky'} aria-hidden="true">
                        {initialsOf(c.name)}
                      </span>
                      <span className="row-main">
                        <span className="row-title">
                          {c.name}
                          {you && <span className="muted"> (Sie)</span>}
                        </span>
                        <span className="row-sub">
                          {c.role} · {org}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          {tab === 'leistungen' && (
            <section className="card" aria-labelledby="dl-title">
              <div className="card-head">
                <h2 id="dl-title">Gegenleistungen</h2>
                {role === 'sponsor' && <span className="muted small">Der Verein erfasst die Nachweise</span>}
              </div>
              {p.deliverables.length ? (
                <>
                  {(running || p.stage === 'vereinbart') && <div className="deal-pad">{progress}</div>}
                  <ul className="rows deal-dls">{[...p.deliverables].sort((a, b) => a.due.localeCompare(b.due)).map((d) => deliverableRow(d))}</ul>
                </>
              ) : (
                <p className="deal-pad muted small">Für diese Partnerschaft sind keine Gegenleistungen erfasst.</p>
              )}
            </section>
          )}

          {tab === 'verlauf' && (
            <section className="card" aria-labelledby="tl-title">
              <div className="card-head">
                <h2 id="tl-title">Verlauf</h2>
                <span className="muted small">{timeline.length} Einträge</span>
              </div>
              <Timeline items={timeline} who={who} />
              {p.stage !== 'entwurf' && (
                <form
                  className="deal-composer"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send();
                  }}
                >
                  <label className="sr-only" htmlFor="deal-msg">
                    Nachricht an {cp.name}
                  </label>
                  <textarea
                    id="deal-msg"
                    ref={composer}
                    className="textarea"
                    rows={3}
                    placeholder={`Nachricht an ${cp.name} …`}
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        send();
                      }
                    }}
                  />
                  <div className="deal-composer-foot">
                    <span className="xs muted">Im Prototyp wird nichts verschickt.</span>
                    <button type="submit" className="btn btn-dark btn-sm" disabled={!msg.trim()}>
                      <Send /> Senden
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}
        </div>

        <aside className="stack deal-side" aria-label="Details">
          {draft && (
            <section className="card deal-ki" aria-labelledby="ki-title">
              <KiMark />
              <h2 id="ki-title">{draft.subject}</h2>
              <p className="small">Ich habe einen Entwurf für diese Partnerschaft vorbereitet. {draft.reason}</p>
              <Link to={`/ki-manager/${draft.id}`} className="link-arrow">
                Entwurf ansehen <ArrowRight />
              </Link>
            </section>
          )}

          <section className="card" aria-labelledby="facts-title">
            <div className="card-head">
              <h2 id="facts-title">Eckdaten</h2>
            </div>
            <dl className="facts card-body deal-facts">
              <div>
                <dt>Wert</dt>
                <dd className="num">{chf(p.valueChf)}</dd>
              </div>
              <div>
                <dt>Art</dt>
                <dd>{p.support}</dd>
              </div>
              <div>
                <dt>Laufzeit</dt>
                <dd>
                  {monthYear(p.start)} – {monthYear(p.end)}
                </dd>
              </div>
              {created && (
                <div>
                  <dt>Erstellt</dt>
                  <dd>{dateLong(created)}</dd>
                </div>
              )}
              <div>
                <dt>Letzte Änderung</dt>
                <dd>{relPast(p.updatedAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="card" aria-labelledby="appt-title">
            <div className="card-head">
              <h2 id="appt-title">Nächste Termine</h2>
              <CalendarDays className="deal-head-icon" aria-hidden="true" />
            </div>
            {appointments.length ? (
              <ul className="rows">
                {appointments.map((a) => (
                  <li key={a.id} className="row">
                    <span className="deal-date" aria-hidden="true">
                      <span className="num">{Number(a.at.slice(8, 10))}</span>
                      <span>{dateShort(a.at).split(' ')[1]}</span>
                    </span>
                    <span className="row-main">
                      <span className="row-title">{a.title}</span>
                      <span className="row-sub">
                        {dateShort(a.at)}, {time(a.at)} Uhr · {a.place}
                        {a.tentative && ' · noch nicht bestätigt'}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="deal-pad muted small">Keine Termine geplant.</p>
            )}
          </section>
        </aside>
      </div>

      {proofOpen && (
        <ProofDialog
          pid={p.id}
          items={openDeliverables}
          start={proofOpen.start}
          onClose={closeProof}
          onDone={(d, proof) => {
            dispatch({ type: 'deliverable', id: p.id, deliverableId: d.id, done: true, proof });
            setProofOpen(null);
            toast(proof ? 'Gegenleistung erbracht, Nachweis angehängt' : 'Gegenleistung als erbracht markiert');
          }}
        />
      )}
      {preview?.proof && <ProofPreview pid={p.id} d={preview} onClose={closePreview} />}
      {declining && (
        <DeclineDialog
          name={cp.name}
          withdraw={started}
          onClose={closeDecline}
          onDone={(reason, note) => {
            const head = started ? 'Interesse zurückgezogen' : 'Absage';
            dispatch({ type: 'message', id: p.id, by: role, text: note ? `${head}: ${reason}. ${note}` : `${head}: ${reason}.` });
            dispatch({ type: 'stage', id: p.id, stage: 'abgesagt', by: role, note: `${started ? 'Interesse zurückgezogen' : 'Abgesagt'}: ${reason}` });
            setDeclining(false);
            toast(started ? 'Interesse zurückgezogen (Prototyp)' : 'Absage gesendet (Prototyp)');
          }}
        />
      )}
      {requesting && (
        <RequestDialog
          sponsorId={p.sponsorId}
          packageId={me.packages.find((k) => p.title.includes(k.name) || k.name.includes(p.title))?.id}
          partnershipId={p.id}
          onClose={closeRequest}
        />
      )}
      {reporting && (
        <MessageDialog
          title="Bericht anfordern"
          description={`${cp.name} erhält die Nachricht im Verlauf der Partnerschaft.`}
          initial={`Guten Tag ${cp.contact.name}\n\nDanke für die bisherige Zusammenarbeit, wir freuen uns daran. Könnten Sie uns bis Ende ${monthYear(TODAY).split(' ')[0]} einen kurzen Zwischenbericht mit zwei, drei Fotos senden? Wir möchten ihn gerne intern zeigen.\n\nFreundliche Grüsse\n${self.contact.name}`}
          onClose={closeReport}
          onSend={(text) => {
            dispatch({ type: 'message', id: p.id, by: 'sponsor', text });
            setReporting(false);
            toast('Bericht angefordert (Prototyp)');
          }}
        />
      )}
      {people && (
        <PeopleDialog
          d={people}
          appt={matchAppointment(people.text, appointments) ?? appointments.find((a) => a.at.slice(0, 10) === people.due)}
          onClose={closePeople}
          onSend={(count, names) => {
            const list = names
              .split(/\n|,/)
              .map((x) => x.trim())
              .filter(Boolean);
            dispatch({
              type: 'message',
              id: p.id,
              by: 'sponsor',
              text: `${PEOPLE_MSG} «${people.text}»: Wir kommen mit ${count} ${count === 1 ? 'Person' : 'Personen'}.${list.length ? ` Namen: ${list.join(', ')}.` : ''}`,
            });
            state.tasks
              .filter((t) => !t.done && t.to === `/firma/partnerschaften/${p.id}` && /anmelden/i.test(t.title))
              .forEach((t) => dispatch({ type: 'toggleTask', id: t.id }));
            setPeople(null);
            toast(`${count} Teilnehmende gemeldet (Prototyp)`);
          }}
        />
      )}
    </div>
  );
}
