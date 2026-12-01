// KI-Manager (club side): the agent's status, a short request box, the drafts inbox and the open draft.
// Mobbin: Rox and Unify (assistant beside the AI draft, To/Subject/Body editor, approval queue), folk (list of
// drafts beside the e-mail card), Attio and ClickUp (draft card with suggested follow-ups like "make it shorter").
// Agent concept: the loop is the only face (Ruhig / Arbeitet / Wartet auf Sie / Erledigt), sources for every
// number, nothing leaves without a tap, three autonomy levels with a hard line around sending and money.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, Inbox, X } from 'lucide-react';
import { Avatar, Empty, Link, useMenu, useToast } from '../components/ui';
import { KiLoop, type KiState } from '../components/KiLoop';
import { KiDraft, StatusTag } from '../components/KiDraft';
import { KIND_LABEL, answer, avatarInitials, compose, isPost, proposalText, type Answer, type Target } from '../components/KiWriter';
import { navigate } from '../lib/router';
import { nowIso, uid, useMyPartnerships, useStore } from '../lib/store';
import { plural, relPast } from '../lib/format';
import type { Autonomy, Draft } from '../data/types';
import '../styles/ki.css';

type Tab = 'offen' | 'gesendet' | 'verworfen';
const TABS: { value: Tab; label: string }[] = [
  { value: 'offen', label: 'Offen' },
  { value: 'gesendet', label: 'Gesendet' },
  { value: 'verworfen', label: 'Verworfen' },
];
const tabOf = (d?: Draft): Tab => (!d ? 'offen' : d.status === 'gesendet' ? 'gesendet' : d.status === 'verworfen' ? 'verworfen' : 'offen');
const isOpen = (d: Draft) => d.status === 'neu' || d.status === 'bearbeitet';

/** One chip per thing the agent can do in the prototype. */
const SUGGESTIONS = ['Dankesbrief an Brunner', 'Nachfrage bei Kern', 'Sponsor für Junioren', 'Wie viel ist zugesagt?'];

interface Msg extends Partial<Omit<Answer, 'text'>> {
  id: string;
  by: 'user' | 'ki';
  text: string;
  draftId?: string;
  /** Proposal answered (buttons gone) / firms already drafted from this message. */
  closed?: boolean;
  used?: string[];
}
// The conversation survives switching drafts and pages during the visit (not stored: it is a scratch area)
let convoCache: Msg[] = [];

export function Ki({ id }: { id?: string }) {
  const { state, dispatch, me, sponsor } = useStore();
  const mine = useMyPartnerships();
  const ctx = { me, sponsors: state.sponsors, mine, hidden: state.hidden, drafts: state.drafts };

  const drafts = [...state.drafts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = drafts.filter(isOpen);
  const selected = id ? drafts.find((d) => d.id === id) : open[0];

  const [tab, setTab] = useState<Tab>(() => tabOf(selected));
  useEffect(() => {
    if (id) {
      const d = state.drafts.find((x) => x.id === id);
      if (d) setTab(tabOf(d));
    }
    // only when the route changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const [busy, setBusy] = useState<string | null>(null);
  /** The chat itself is working (rewrites in the draft also set busy, but answer nothing here). */
  const [thinking, setThinking] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const [convo, setConvo] = useState<Msg[]>(convoCache);
  useEffect(() => {
    convoCache = convo;
  }, [convo]);
  const [input, setInput] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const convoBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = convoBox.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [convo.length, thinking]);

  const agent: KiState = busy ? 'arbeitet' : flash ? 'erledigt' : open.length ? 'wartet' : 'ruhig';
  const agentTitle = { arbeitet: 'Arbeitet', erledigt: 'Erledigt', wartet: 'Wartet auf Sie', ruhig: 'Ruhig' }[agent];
  const agentText =
    agent === 'arbeitet'
      ? busy
      : agent === 'erledigt'
        ? flash
        : agent === 'wartet'
          ? `${plural(open.length, 'Entwurf', 'Entwürfe')} zum Prüfen`
          : 'Nichts wartet auf Sie.';

  function onSent(text: string) {
    setFlash(text);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 2400);
  }

  const say = (m: Omit<Msg, 'id'>) => setConvo((c) => [...c, { id: uid('m'), ...m }]);
  const patchMsg = (msgId: string, patch: Partial<Msg>) => setConvo((c) => c.map((m) => (m.id === msgId ? { ...m, ...patch } : m)));

  /** Free text: the agent answers or proposes; it never writes a draft from a message alone. */
  function ask(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    // A new message answers any open proposal: its buttons go away
    setConvo((c) => c.map((m) => (m.proposal && !m.closed ? { ...m, closed: true } : m)));
    say({ by: 'user', text });
    setInput('');
    setBusy('Ich lese Ihre Bitte');
    setThinking(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setBusy(null);
      setThinking(false);
      say({ by: 'ki', ...answer(text, ctx) });
    }, 650);
  }

  /** "Entwerfen" on a proposal or "Anfrage entwerfen" on a firm: now the draft is written. */
  function write(target: Target, echo: string) {
    if (busy) return;
    say({ by: 'user', text: echo });
    setBusy('Entwurf für Ihre Bitte');
    setThinking(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const r = compose(target, ctx);
      const draft: Draft = { ...r.draft, id: uid('k'), status: 'neu', createdAt: nowIso() };
      dispatch({ type: 'addDraft', draft });
      setBusy(null);
      setThinking(false);
      say({ by: 'ki', text: r.reply, draftId: draft.id });
      setTab('offen');
      // On phones the conversation stays on the list screen; the new draft opens on desktop right away
      if (window.matchMedia('(min-width: 900px)').matches) navigate(`/ki-manager/${draft.id}`);
    }, 1000);
  }

  function accept(m: Msg) {
    if (!m.proposal || busy) return;
    patchMsg(m.id, { closed: true });
    write(m.proposal.targets[m.proposal.at], 'Entwerfen');
  }

  function other(m: Msg) {
    if (!m.proposal || busy) return;
    patchMsg(m.id, { closed: true });
    say({ by: 'user', text: 'Andere Firma' });
    const at = m.proposal.at + 1;
    const next = m.proposal.targets[at];
    if (next) say({ by: 'ki', text: proposalText(next, ctx), proposal: { targets: m.proposal.targets, at } });
    else say({ by: 'ki', text: 'Mehr passende Firmen habe ich dafür gerade nicht. Nennen Sie mir einfach den Namen der Firma.' });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  const list = drafts.filter((d) => tabOf(d) === tab);
  const counts: Record<Tab, number> = {
    offen: open.length,
    gesendet: drafts.filter((d) => d.status === 'gesendet').length,
    verworfen: drafts.filter((d) => d.status === 'verworfen').length,
  };
  const nextOpenId = selected ? open.find((d) => d.id !== selected.id)?.id : undefined;

  return (
    <div className="page ki" data-detail={id ? 'true' : 'false'}>
      <Link to="/ki-manager" className="back ki-back">
        <ArrowLeft /> Alle Entwürfe
      </Link>

      <div className="ki-head">
        <h1>KI-Manager</h1>
        <p className="ki-head-note">Ich bereite vor, Sie entscheiden. Ich sende nichts ohne Ihre Freigabe.</p>
        <AutonomyPicker className="ki-auto-desk" />
      </div>

      <div className="ki-layout">
        <div className="ki-side">
          <section className="card ki-agent" aria-label="Auftrag an den KI-Manager">
            <div className="ki-agent-row">
              <div className="ki-status" role="status" aria-live="polite">
                <KiLoop state={agent} className="ki-status-loop" />
                <div className="ki-status-text">
                  <span className="ki-status-title">{agentTitle}</span>
                  <span className="ki-status-sub">{agentText}</span>
                </div>
              </div>
              <form className="ki-ask" onSubmit={submit}>
                <label htmlFor="ki-input" className="sr-only">
                  Was soll ich für Sie tun?
                </label>
                <input
                  id="ki-input"
                  className="ki-input"
                  placeholder="Was soll ich für Sie tun?"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  autoComplete="off"
                  enterKeyHint="send"
                  disabled={!!busy}
                />
                <button type="submit" className="btn btn-dark btn-icon ki-send" aria-label="Auftrag geben" disabled={!input.trim() || !!busy}>
                  <ArrowUp />
                </button>
              </form>
            </div>
            {convo.length === 0 && !thinking && (
              <div className="ki-suggest" aria-label="Vorschläge">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="ki-suggest-chip" onClick={() => ask(s)} disabled={!!busy}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {(convo.length > 0 || thinking) && (
              <div className="ki-convo-wrap">
                <div className="ki-convo" aria-label="Verlauf" ref={convoBox}>
                  {convo.slice(-10).map((m) => (
                    <div key={m.id} className={`ki-msg ki-msg-${m.by}`}>
                      <p>{m.text}</p>
                      {m.lines && (
                        <ul className="ki-msg-lines">
                          {m.lines.map((l) => (
                            <li key={l}>{l}</li>
                          ))}
                        </ul>
                      )}
                      {m.firms && (
                        <ul className="ki-msg-firms">
                          {m.firms.map((f) => {
                            const used = m.used?.includes(f.target.sponsorId);
                            return (
                              <li key={f.target.sponsorId}>
                                <span className="ki-msg-firm">
                                  <Link to={`/sponsoren/${f.target.sponsorId}`} className="ki-msg-firm-name">
                                    {f.name}
                                  </Link>
                                  <span className="ki-msg-firm-why">{f.reason}</span>
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm ki-msg-btn"
                                  disabled={!!busy || used}
                                  onClick={() => {
                                    patchMsg(m.id, { used: [...(m.used ?? []), f.target.sponsorId] });
                                    write(f.target, `Anfrage an ${f.name} entwerfen`);
                                  }}
                                >
                                  {used ? 'Entworfen' : 'Anfrage entwerfen'}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {m.proposal && !m.closed && (
                        <div className="ki-msg-actions">
                          <button type="button" className="btn btn-dark btn-sm ki-msg-btn" onClick={() => accept(m)} disabled={!!busy}>
                            Entwerfen
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm ki-msg-btn" onClick={() => other(m)} disabled={!!busy}>
                            Andere Firma
                          </button>
                        </div>
                      )}
                      {m.link && (
                        <Link to={m.link.to} className="link-arrow ki-msg-link">
                          {m.link.label} <ArrowRight />
                        </Link>
                      )}
                      {m.draftId && (
                        <Link to={`/ki-manager/${m.draftId}`} className="link-arrow ki-msg-link">
                          Entwurf öffnen <ArrowRight />
                        </Link>
                      )}
                    </div>
                  ))}
                  {thinking && busy && (
                    <div className="ki-msg ki-msg-ki ki-msg-busy">
                      <KiLoop state="arbeitet" /> {busy} …
                    </div>
                  )}
                </div>
                {!thinking && (
                  <button type="button" className="btn btn-quiet btn-sm ki-convo-close" onClick={() => setConvo([])}>
                    <X /> Verlauf schliessen
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="card ki-inbox" aria-labelledby="ki-inbox-title">
            <div className="ki-inbox-head">
              <h2 id="ki-inbox-title">Entwürfe</h2>
            </div>
            <div className="tabs ki-tabs" role="tablist" aria-label="Entwürfe filtern">
              {TABS.map((t) => (
                <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} onClick={() => setTab(t.value)}>
                  {t.label} <span className="count num">{counts[t.value]}</span>
                </button>
              ))}
            </div>
            {list.length === 0 ? (
              <Empty icon={<Inbox />} title={tab === 'offen' ? 'Alles geprüft' : tab === 'gesendet' ? 'Noch nichts gesendet' : 'Nichts verworfen'}>
                <p className="small">
                  {tab === 'offen' ? 'Sobald etwas ansteht, bereite ich einen Entwurf vor.' : 'Hier erscheinen Entwürfe, sobald Sie sie bearbeitet haben.'}
                </p>
              </Empty>
            ) : (
              <ul className="ki-items" role="tabpanel">
                {list.map((d) => {
                  const sp = sponsor(d.sponsorId)!;
                  return (
                    <li key={d.id}>
                      <Link to={`/ki-manager/${d.id}`} className="ki-item" aria-current={selected?.id === d.id ? 'page' : undefined}>
                        <Avatar initials={avatarInitials(sp)} tint={sp.tint} size="sm" />
                        <span className="ki-item-main">
                          <span className="ki-item-top">
                            <span className="ki-item-kind">{isPost(d) ? 'Instagram' : KIND_LABEL[d.kind]}</span>
                            <span className="ki-item-time">{relPast(d.createdAt)}</span>
                          </span>
                          <span className="ki-item-name">{sp.name}</span>
                          <span className="ki-item-subj">{d.subject}</span>
                        </span>
                        <StatusTag status={d.status} post={isPost(d)} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="ki-auto-mobile">
              <AutonomyPicker />
            </div>
          </section>
        </div>

        <div className="ki-detail">
          {selected ? (
            <KiDraft key={selected.id} draft={selected} onWorking={setBusy} onSent={onSent} nextOpenId={nextOpenId} />
          ) : (
            <div className="card">
              <Empty icon={<Check />} title={id ? 'Diesen Entwurf gibt es nicht mehr' : 'Nichts zu prüfen'}>
                <p className="small">Geben Sie mir oben einen Auftrag, oder schauen Sie später wieder vorbei.</p>
              </Empty>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const LEVELS: { value: Autonomy; title: string; text: string }[] = [
  { value: 'vorschlagen', title: 'Vorschlagen', text: 'Ich weise Sie auf Dinge hin. Die Texte schreiben Sie selbst.' },
  { value: 'entwerfen', title: 'Entwerfen', text: 'Ich bereite Entwürfe vor. Sie prüfen, ändern und senden.' },
  { value: 'erledigen', title: 'Erledigen', text: 'Erinnerungen und Einträge mache ich allein. Nachrichten an Firmen bleiben Entwürfe für Sie.' },
];

function AutonomyPicker({ className }: { className?: string }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const menu = useMenu();
  const current = LEVELS.find((l) => l.value === state.autonomy) ?? LEVELS[1];
  return (
    <div className={`ki-auto${className ? ` ${className}` : ''}`} ref={menu.ref}>
      <button
        type="button"
        className="btn btn-ghost btn-sm ki-auto-btn"
        aria-expanded={menu.open}
        aria-haspopup="dialog"
        onClick={() => menu.setOpen(!menu.open)}
      >
        <span className="ki-auto-q">Wie viel soll der KI-Manager selbst tun?</span> <span className="strong">{current.title}</span>
        <ChevronDown />
      </button>
      {menu.open && (
        <div className="menu ki-auto-pop" role="dialog" aria-label="Wie viel soll der KI-Manager selbst tun?">
          <p className="label">Wie viel soll ich selbst tun?</p>
          <div role="radiogroup" aria-label="Stufe" className="ki-levels">
            {LEVELS.map((l) => (
              <button
                key={l.value}
                type="button"
                role="radio"
                aria-checked={l.value === state.autonomy}
                className="ki-level"
                onClick={() => {
                  dispatch({ type: 'autonomy', value: l.value });
                  toast(`Stufe: ${l.title}`);
                }}
              >
                <span className="ki-level-radio" aria-hidden="true" />
                <span className="ki-level-text">
                  <span className="ki-level-title">
                    {l.title}
                    {l.value === 'entwerfen' && <span className="ki-level-default"> Standard</span>}
                  </span>
                  <span className="ki-level-desc">{l.text}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="ki-auto-rule">Auf jeder Stufe gilt: Geld oder Leistungen sage ich nie zu.</p>
        </div>
      )}
    </div>
  );
}
