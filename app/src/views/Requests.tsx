// Anfragen inbox (firm side). Mobbin: Superhuman / Apple Mail split view (list left, the open request right, the
// answer bar always in reach), Rox (one clear decision per item). On phones list and detail are two screens.
// The request letter is generated from the club's profile: the prototype has no real letters.
import { ArrowLeft, ArrowRight, CalendarPlus, Check, Inbox, ThumbsUp, X } from 'lucide-react';
import { useState } from 'react';
import { Avatar, Dialog, Empty, Link, MatchMeter, Segmented, StagePill, useToast } from '../components/ui';
import { budgetOf, budgetYearOf, CriteriaList, requestLetter, requestMatch, unrecordedNote } from '../components/FirmKit';
import { chf, dateShort, dateWeekday, daysFromToday, monthYear, relPast } from '../lib/format';
import { TODAY } from '../data/seed';
import { navigate, setQuery, useQuery } from '../lib/router';
import { uid, useMyPartnerships, useStore } from '../lib/store';
import type { Partnership } from '../data/types';
import '../styles/firm.css';
import '../styles/req.css';

type Answer = 'ja' | 'gespraech' | 'nein';

const BUDGET_REASON = 'Budget für diesen Zeitraum ausgeschöpft';
const REASONS = ['Passt dieses Mal nicht', 'Passt thematisch nicht', 'Später wieder melden', BUDGET_REASON] as const;
type Reason = (typeof REASONS)[number];

export function Requests({ id }: { id?: string }) {
  const { state, dispatch, firm, seeker } = useStore();
  const mine = useMyPartnerships();
  const toast = useToast();
  const query = useQuery();
  const view = query.get('ansicht') === 'alle' ? 'alle' : 'neu';

  const fresh = mine.filter((p) => p.stage === 'angefragt').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const answered = mine.filter((p) => p.stage !== 'angefragt' && p.stage !== 'entwurf').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const dueOf = (pid: string) => state.tasks.find((t) => t.role === 'sponsor' && t.to === `/firma/anfragen/${pid}`)?.due;

  const selectedId = id ?? fresh[0]?.id ?? answered[0]?.id;
  const selected = mine.find((p) => p.id === selectedId);
  const href = (pid: string) => `/firma/anfragen/${pid}${view === 'alle' ? '?ansicht=alle' : ''}`;

  const row = (p: Partnership) => {
    const s = seeker(p.seekerId)!;
    const due = dueOf(p.id);
    const isNew = p.stage === 'angefragt';
    return (
      <li key={p.id}>
        <Link
          to={href(p.id)}
          className="req-row"
          aria-current={p.id === id ? 'true' : undefined}
          data-auto={!id && p.id === selectedId}
          data-new={isNew}
        >
          <Avatar initials={s.initials} tint={s.tint} size="sm" />
          <span className="req-row-main">
            <span className="req-row-top">
              <span className="req-row-name">{s.name}</span>
              <span className="req-row-when">{relPast(p.timeline[0]?.at ?? p.updatedAt)}</span>
            </span>
            <span className="req-row-title">{p.title}</span>
            <span className="req-row-meta">
              <span className="num">{chf(p.valueChf)}</span>
              {isNew ? (
                due && <span className={daysFromToday(due) <= 2 ? 'req-soon' : undefined}>Antwort bis {dateShort(due)}</span>
              ) : (
                <StagePill stage={p.stage} />
              )}
            </span>
          </span>
        </Link>
      </li>
    );
  };

  return (
    <div className="page req" data-detail={!!id}>
      <div className="page-head req-head">
        <div>
          <h1>Anfragen</h1>
          <p>
            {fresh.length === 0
              ? 'Alle Anfragen sind beantwortet.'
              : fresh.length === 1
                ? 'Eine neue Anfrage wartet auf Ihre Antwort.'
                : `${fresh.length} neue Anfragen warten auf Ihre Antwort.`}{' '}
            In Ihrem Profil steht: «{firm.responseTime}».
          </p>
        </div>
      </div>

      <div className="req-split">
        <nav className="card req-list" aria-label="Anfragen">
          <div className="req-list-head">
            <Segmented
              label="Ansicht"
              value={view}
              onChange={(v) => setQuery({ ansicht: v === 'alle' ? 'alle' : null })}
              options={[
                {
                  value: 'neu',
                  label: (
                    <>
                      Neu <span className="num">{fresh.length}</span>
                    </>
                  ),
                },
                {
                  value: 'alle',
                  label: (
                    <>
                      Alle <span className="num">{fresh.length + answered.length}</span>
                    </>
                  ),
                },
              ]}
            />
          </div>
          {fresh.length > 0 && (
            <>
              {/* The filter already says "Neu"; the group label only helps when both groups are listed */}
              {view === 'alle' ? <h2 className="req-group label">Neu</h2> : <h2 className="sr-only">Neue Anfragen</h2>}
              <ul className="req-rows">{fresh.map(row)}</ul>
            </>
          )}
          {view === 'neu' && selected && selected.stage !== 'angefragt' && (
            <>
              <h2 className="req-group label">Gerade beantwortet</h2>
              <ul className="req-rows">{row(selected)}</ul>
            </>
          )}
          {view === 'neu' && fresh.length === 0 && (
            <Empty icon={<Inbox />} title="Alles beantwortet">
              <p className="small">Neue Anfragen erscheinen hier. Beantwortete finden Sie unter «Alle».</p>
            </Empty>
          )}
          {view === 'alle' && answered.length > 0 && (
            <>
              <h2 className="req-group label">Beantwortet</h2>
              <ul className="req-rows">{answered.map(row)}</ul>
            </>
          )}
        </nav>

        <div className="req-detail-wrap">
          <Link to={`/firma/anfragen${view === 'alle' ? '?ansicht=alle' : ''}`} className="back req-back">
            <ArrowLeft /> Alle Anfragen
          </Link>
          {selected ? (
            <Detail
              key={selected.id}
              p={selected}
              next={fresh.find((x) => x.id !== selected.id)}
              onNext={(pid) => navigate(href(pid))}
              // Answering from "/firma/anfragen" pins the URL to this request, so the answer stays on screen
              onAnswered={() => !id && navigate(href(selected.id), { replace: true })}
              dueOf={dueOf}
              toast={toast}
              dispatch={dispatch}
            />
          ) : (
            <div className="card">
              <Empty icon={<Inbox />} title={id ? 'Anfrage nicht gefunden' : 'Noch keine Anfragen'}>
                <p className="small">Sobald ein Verein Sie anfragt, erscheint die Anfrage hier.</p>
              </Empty>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Detail({
  p,
  next,
  onNext,
  onAnswered,
  dueOf,
  toast,
  dispatch,
}: {
  p: Partnership;
  next?: Partnership;
  onNext: (id: string) => void;
  onAnswered: () => void;
  dueOf: (id: string) => string | undefined;
  toast: ReturnType<typeof useToast>;
  dispatch: ReturnType<typeof useStore>['dispatch'];
}) {
  const { state, firm, seeker } = useStore();
  const mine = useMyPartnerships();
  const s = seeker(p.seekerId)!;
  const m = requestMatch(p, s, firm);
  const isNew = p.stage === 'angefragt';
  const due = dueOf(p.id);
  // The request counts against the budget of the year its term starts (see budgetYearOf)
  const budget = budgetOf(firm, mine, budgetYearOf(p));
  const after = budget.free - p.valueChf;
  const letter = requestLetter(p, s, firm);
  const replies = p.timeline.filter((t) => t.by === 'sponsor' && t.kind === 'nachricht');

  const [dlg, setDlg] = useState<Answer | null>(null);
  const sign = `Freundliche Grüsse\n${firm.contact.name}\n${firm.name}`;
  const hello = `Guten Tag ${s.contact.name}`;
  const [yesText, setYesText] = useState(
    `${hello}\n\nVielen Dank für Ihre Anfrage. Gerne unterstützen wir «${p.title}» mit ${chf(p.valueChf)}. Die Vereinbarung mit den Gegenleistungen erhalten Sie in den nächsten Tagen.\n\n${sign}`,
  );
  const [talkDate, setTalkDate] = useState('2026-12-10');
  const [talkTime, setTalkTime] = useState('17:00');
  const [talkPlace, setTalkPlace] = useState('Video-Anruf');
  const [talkText, setTalkText] = useState(
    `${hello}\n\nVielen Dank für Ihre Anfrage. Bevor wir entscheiden, lernen wir Sie gerne in einem kurzen Gespräch kennen. Passt Ihnen der folgende Termin?\n\n${sign}`,
  );
  const noText = (r: Reason) =>
    `${hello}\n\nVielen Dank für Ihre Anfrage. ${
      r === BUDGET_REASON
        ? `Unser Sponsoring-Budget für ${budget.year} ist leider bereits ausgeschöpft.`
        : r === 'Passt thematisch nicht'
          ? `Wir konzentrieren unser Engagement auf ${firm.interests.slice(0, 3).join(', ')}. Darum sagen wir dieses Mal ab.`
          : r === 'Später wieder melden'
            ? `Im Moment können wir nicht zusagen. Melden Sie sich gerne im Herbst wieder, wenn wir das nächste Budget planen.`
            : `Diesmal passt die Anfrage leider nicht zu unseren Plänen.`
    } Wir wünschen Ihnen viel Erfolg.\n\n${sign}`;
  // "Budget ausgeschöpft" is only offered when it is true: less is free in that year than the request asks for
  const reasons = REASONS.filter((r) => r !== BUDGET_REASON || budget.free < p.valueChf);
  const [reason, setReason] = useState<Reason>('Passt dieses Mal nicht');
  const [nein, setNein] = useState(noText('Passt dieses Mal nicht'));

  const done = (text: string) => {
    // The task "Anfrage … beantworten" is done with the answer
    for (const t of state.tasks) if (!t.done && t.to === `/firma/anfragen/${p.id}`) dispatch({ type: 'toggleTask', id: t.id });
    setDlg(null);
    onAnswered();
    toast(`${text} (Prototyp: nichts wurde gesendet)`, next ? { label: 'Nächste Anfrage', run: () => onNext(next.id) } : undefined);
  };

  const answerYes = () => {
    if (yesText.trim()) dispatch({ type: 'message', id: p.id, by: 'sponsor', text: yesText.trim() });
    dispatch({ type: 'stage', id: p.id, stage: 'vereinbart', by: 'sponsor', note: 'Zugesagt: Vereinbarung bestätigen' });
    done(`Zusage an ${s.name} erfasst`);
  };
  const answerTalk = () => {
    const slot = `${dateWeekday(talkDate)}, ${talkTime} Uhr, ${talkPlace}`;
    dispatch({ type: 'message', id: p.id, by: 'sponsor', text: `${talkText.trim()}\n\nTerminvorschlag: ${slot}` });
    dispatch({ type: 'stage', id: p.id, stage: 'gespraech', by: 'sponsor', note: `Gespräch vorgeschlagen: ${slot}` });
    // The proposed talk shows up under Termine on both sides
    for (const role of ['sponsor', 'seeker'] as const)
      dispatch({
        type: 'addAppointment',
        appointment: { id: uid('e'), at: `${talkDate}T${talkTime}`, title: role === 'sponsor' ? `Gespräch mit ${s.name}` : `Gespräch mit ${firm.name}`, place: talkPlace, partnershipId: p.id, role, tentative: true },
      });
    done(`Gesprächsvorschlag an ${s.name} erfasst`);
  };
  const answerNo = () => {
    if (nein.trim()) dispatch({ type: 'message', id: p.id, by: 'sponsor', text: nein.trim() });
    dispatch({ type: 'stage', id: p.id, stage: 'abgesagt', by: 'sponsor', note: `Abgesagt: ${reason}` });
    done(`Absage an ${s.name} erfasst`);
  };

  return (
    <article className="card req-detail" aria-labelledby="req-detail-title">
      <header className="req-d-head">
        <Avatar initials={s.initials} tint={s.tint} size="lg" />
        <div className="req-d-id">
          <h2 id="req-detail-title">{s.name}</h2>
          <p className="muted small">{s.tagline}</p>
          <Link to={`/firma/entdecken/${s.id}`} className="link-arrow">
            Profil ansehen <ArrowRight />
          </Link>
        </div>
        <div className="req-d-state">
          <StagePill stage={p.stage} />
          <span className="muted xs">Eingegangen {relPast(p.timeline[0]?.at ?? p.updatedAt)}</span>
        </div>
      </header>

      <section className="req-sec" aria-labelledby="ask-title">
        <h3 id="ask-title" className="label">
          Was angefragt wird
        </h3>
        <p className="req-ask-title">{p.title}</p>
        <dl className="req-ask">
          <div>
            <dt>Betrag</dt>
            <dd className="num">{chf(p.valueChf)}</dd>
          </div>
          <div>
            <dt>Art der Hilfe</dt>
            <dd>{p.support}</dd>
          </div>
          <div>
            <dt>Laufzeit</dt>
            <dd>
              {monthYear(p.start)} bis {monthYear(p.end)}
            </dd>
          </div>
          {isNew && due && (
            <div>
              <dt>Antwort erbeten bis</dt>
              <dd>{dateShort(due)}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="req-sec" aria-labelledby="give-title">
        <h3 id="give-title" className="label">
          Angebotene Gegenleistungen
        </h3>
        <ul className="req-gives">
          {p.deliverables.map((d) => (
            <li key={d.id}>
              <Check aria-hidden="true" />
              <span>{d.text}</span>
              <span className="muted xs">bis {dateShort(d.due)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="req-sec" aria-labelledby="letter-title">
        <div className="req-sec-head">
          <h3 id="letter-title" className="label">
            Die Anfrage
          </h3>
          <span className="tag tag-soft">Beispieltext</span>
        </div>
        <div className="req-letter">{letter}</div>
      </section>

      <section className="req-sec" aria-labelledby="crit-title">
        <div className="req-sec-head">
          <h3 id="crit-title" className="label">
            Passt es zu Ihren Kriterien?
          </h3>
          <MatchMeter criteria={m.criteria} />
        </div>
        <CriteriaList criteria={m.criteria} />
      </section>

      {isNew && (
        <section className="req-sec" aria-labelledby="impact-title">
          <h3 id="impact-title" className="label">
            Wirkung aufs Budget {budget.year}
          </h3>
          <div className="req-impact">
            <div
              className="firm-bar"
              role="img"
              aria-label={`Zugesagt ${chf(budget.used)}, Im Gespräch ${chf(budget.planned)}, diese Anfrage ${chf(p.valueChf)}`}
            >
              <i data-k="used" style={{ width: `${(budget.used / budget.total) * 100}%` }} />
              <i data-k="planned" style={{ width: `${(budget.planned / budget.total) * 100}%` }} />
              <i data-k="this" style={{ width: `${(Math.min(p.valueChf, budget.free) / budget.total) * 100}%` }} />
            </div>
            <ul className="firm-legend req-legend">
              <li data-k="used">
                <span>Zugesagt {chf(budget.used)}</span>
              </li>
              <li data-k="planned">
                <span>Im Gespräch {chf(budget.planned)}</span>
              </li>
              <li data-k="this">
                <span>Diese Anfrage {chf(p.valueChf)}</span>
              </li>
            </ul>
            {!budget.recorded && <p className="req-impact-note">{unrecordedNote(budget)}</p>}
            <p className={after < 0 ? 'req-impact-warn' : undefined}>
              {after >= 0 ? (
                <>
                  Nach einer Zusage sind {budget.year} noch <strong className="num">{chf(after)}</strong> von {chf(budget.total)} frei.
                </>
              ) : (
                <>
                  Diese Anfrage übersteigt das freie Budget um <strong className="num">{chf(-after)}</strong>.
                </>
              )}{' '}
              <span className="muted">
                Ihr Rahmen pro Partnerschaft: {chf(firm.budget.min)} bis {chf(firm.budget.max)}.
              </span>
            </p>
          </div>
        </section>
      )}

      {!isNew && replies.length > 0 && (
        <section className="req-sec" aria-labelledby="reply-title">
          <h3 id="reply-title" className="label">
            Ihre Antwort
          </h3>
          <div className="req-letter req-letter-own">{replies[replies.length - 1].text}</div>
          <p className="muted xs">{relPast(replies[replies.length - 1].at)}</p>
        </section>
      )}

      <div className="req-answer">
        {isNew ? (
          <>
            <button type="button" className="btn btn-primary" onClick={() => setDlg('ja')}>
              <ThumbsUp /> Zusagen
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setDlg('gespraech')}>
              <CalendarPlus />
              <span>
                Gespräch<span className="req-long"> vorschlagen</span>
              </span>
            </button>
            <button type="button" className="btn btn-quiet req-no" onClick={() => setDlg('nein')}>
              <X /> Absagen
            </button>
          </>
        ) : (
          <>
            <span className="req-answer-state">
              {p.stage === 'abgesagt' ? 'Abgesagt.' : 'Beantwortet.'} Stand: <StagePill stage={p.stage} />
            </span>
            <Link to={`/firma/partnerschaften/${p.id}`} className="btn btn-ghost btn-sm">
              Zur Partnerschaft <ArrowRight />
            </Link>
          </>
        )}
      </div>

      {dlg === 'ja' && (
        <Dialog
          title={`Zusagen: ${s.name}`}
          description={`${p.title} · ${chf(p.valueChf)} · ${p.deliverables.length} Gegenleistungen`}
          onClose={() => setDlg(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setDlg(null)}>
                Abbrechen
              </button>
              <button type="button" className="btn btn-primary" onClick={answerYes}>
                <ThumbsUp /> Zusage senden
              </button>
            </>
          }
        >
          <label className="field">
            <span>Nachricht an {s.name} (optional)</span>
            <textarea className="textarea" rows={8} value={yesText} onChange={(e) => setYesText(e.target.value)} />
          </label>
          <p className="muted small">
            Die Partnerschaft wechselt auf «Vereinbart» und zählt zum Budget {budget.year}. Danach sind dort noch {chf(Math.max(0, after))} frei.
          </p>
        </Dialog>
      )}

      {dlg === 'gespraech' && (
        <Dialog
          title="Gespräch vorschlagen"
          description={`${s.name} erhält Ihren Terminvorschlag und kann zusagen oder einen anderen vorschlagen.`}
          onClose={() => setDlg(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setDlg(null)}>
                Abbrechen
              </button>
              <button type="button" className="btn btn-dark" disabled={!talkDate || talkDate < TODAY || !talkTime} onClick={answerTalk}>
                <CalendarPlus /> Vorschlag senden
              </button>
            </>
          }
        >
          <div className="req-form-row">
            <label className="field">
              <span>Datum</span>
              <input className="input" type="date" min={TODAY} value={talkDate} onChange={(e) => setTalkDate(e.target.value)} required />
            </label>
            <label className="field">
              <span>Zeit</span>
              <input className="input" type="time" step={900} value={talkTime} onChange={(e) => setTalkTime(e.target.value)} required />
            </label>
          </div>
          <label className="field">
            <span>Ort</span>
            <select className="select" value={talkPlace} onChange={(e) => setTalkPlace(e.target.value)}>
              <option>Video-Anruf</option>
              <option>Bei uns in {firm.town}</option>
              <option>Beim Verein in {s.town}</option>
            </select>
          </label>
          <label className="field">
            <span>Nachricht</span>
            <textarea className="textarea" rows={7} value={talkText} onChange={(e) => setTalkText(e.target.value)} />
          </label>
        </Dialog>
      )}

      {dlg === 'nein' && (
        <Dialog
          title={`Absagen: ${s.name}`}
          description="Eine kurze, freundliche Begründung hilft dem Verein bei der weiteren Suche."
          onClose={() => setDlg(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setDlg(null)}>
                Abbrechen
              </button>
              <button type="button" className="btn btn-dark" onClick={answerNo}>
                Absage senden
              </button>
            </>
          }
        >
          <fieldset className="req-reasons">
            <legend className="field-label">Grund</legend>
            {reasons.map((r) => (
              <label key={r} className="req-reason">
                <input
                  type="radio"
                  name="reason"
                  checked={reason === r}
                  onChange={() => {
                    setReason(r);
                    setNein(noText(r));
                  }}
                />
                <span>{r}</span>
              </label>
            ))}
          </fieldset>
          <label className="field">
            <span>Nachricht (optional)</span>
            <textarea className="textarea" rows={7} value={nein} onChange={(e) => setNein(e.target.value)} />
          </label>
        </Dialog>
      )}
    </article>
  );
}
