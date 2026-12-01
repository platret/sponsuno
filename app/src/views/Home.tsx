// Club overview. Mobbin: Jobber / Gusto (greeting + to-do list with deadlines), Rox ("your focus for today"),
// Remote (things to do beside quick facts). The KI-Manager's weekly brief has at most three items (agent concept).
import { ArrowRight, CalendarDays, Check, ChevronRight, Compass } from 'lucide-react';
import { useMemo } from 'react';
import { Avatar, CountUp, KiMark, Link, MatchMeter, StagePill, useToast } from '../components/ui';
import { chf, dateShort, dateWeekday, daysFromToday, greeting, relDue, time } from '../lib/format';
import { matchesForSeeker, topReason } from '../lib/match';
import { STAGE_LABEL, STAGES, useMyPartnerships, useStore } from '../lib/store';
import { TODAY } from '../data/seed';
import '../styles/home.css';

export function Home() {
  const { state, dispatch, me, sponsor } = useStore();
  const toast = useToast();
  const mine = useMyPartnerships();

  // Same definitions as on /partnerschaften: "laufend" = aktiv + vereinbart, "offen" = angefragt + im Gespräch
  const active = mine.filter((p) => p.stage === 'aktiv' || p.stage === 'vereinbart');
  const activeOnly = active.filter((p) => p.stage === 'aktiv').length;
  const open = mine.filter((p) => p.stage === 'angefragt' || p.stage === 'gespraech');
  const seasonValue = active.reduce((s, p) => s + p.valueChf, 0);
  const cashValue = active.filter((p) => p.support === 'Geld').reduce((s, p) => s + p.valueChf, 0);
  const openValue = open.reduce((s, p) => s + p.valueChf, 0);
  const deliverables = mine
    .filter((p) => p.stage === 'aktiv')
    .flatMap((p) => p.deliverables.filter((d) => !d.done).map((d) => ({ ...d, p })));
  const overdue = deliverables.filter((d) => daysFromToday(d.due) < 0).length;

  const tasks = state.tasks
    .filter((t) => t.role === 'seeker')
    // Items already in the weekly brief are not repeated here
    .filter((t) => !state.drafts.some((d) => t.to === `/ki-manager/${d.id}` && (d.status === 'neu' || d.status === 'bearbeitet')))
    .sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));

  const appointments = state.appointments
    .filter((a) => a.role === 'seeker' && a.at.slice(0, 10) >= TODAY)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, 3);

  const contacted = new Set(mine.map((p) => p.sponsorId));
  const suggestions = useMemo(
    () => matchesForSeeker(me, state.sponsors).filter((m) => !contacted.has(m.sponsorId) && !state.hidden.includes(m.sponsorId)).slice(0, 3),
    [me, state.sponsors, state.hidden, mine.length],
  );

  // Weekly brief: the three most urgent things, each with its one action. Titles name the firm, not the e-mail subject.
  const briefTitle = (kind: string, firm: string) =>
    kind === 'dank' ? `Dankesbeitrag für ${firm}` : kind === 'update' ? `Bei ${firm} nachfassen` : kind === 'bericht' ? `Bericht für ${firm}` : `${firm}`;
  const brief = [
    ...state.drafts
      .filter((d) => d.status === 'neu' || d.status === 'bearbeitet')
      .filter((d) => d.kind === 'dank' || d.kind === 'update')
      .sort((a, b) => (a.kind === 'dank' ? -1 : 0) - (b.kind === 'dank' ? -1 : 0))
      .slice(0, 2)
      .map((d) => ({ id: d.id, title: briefTitle(d.kind, sponsor(d.sponsorId)?.name ?? ''), text: d.reason, to: `/ki-manager/${d.id}`, action: 'Entwurf ansehen' })),
    ...appointments
      .filter((a) => a.partnershipId)
      .slice(0, 1)
      .map((a) => ({
        id: a.id,
        title: a.title,
        text: `${dateWeekday(a.at)}, ${time(a.at)} Uhr. Ich habe die wichtigsten Punkte aus dem Verlauf zusammengestellt.`,
        to: `/partnerschaften/${a.partnershipId}#gespraech`,
        action: 'Vorbereitung ansehen',
      })),
  ].slice(0, 3);

  // Tasks already covered by the brief are not repeated
  const listTasks = tasks.filter((t) => !brief.some((b) => b.to === t.to));
  const openListTasks = listTasks.filter((t) => !t.done).length;

  const pipelineStages = STAGES.filter((s) => s !== 'abgeschlossen');
  const recent = [...mine].filter((p) => p.stage !== 'abgesagt').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);

  return (
    <div className="page home">
      <div className="page-head home-head">
        <div>
          <p className="label">{dateWeekday(TODAY)}</p>
          <h1>
            {greeting()}, {me.contact.name.split(' ')[0]}
          </h1>
        </div>
        <Link to="/sponsoren" className="btn btn-ghost">
          <Compass /> Sponsoren finden
        </Link>
      </div>

      <dl className="home-kpis card">
        <div>
          <dt>Laufende Partnerschaften</dt>
          <dd className="num">
            <CountUp value={active.length} />
          </dd>
          <dd className="home-kpi-sub">
            {activeOnly} aktiv, {active.length - activeOnly} vereinbart
          </dd>
        </div>
        <div>
          <dt>Zugesagt</dt>
          <dd className="num">
            <CountUp value={seasonValue} format={chf} />
          </dd>
          <dd className="home-kpi-sub">davon Geld {chf(cashValue)}</dd>
        </div>
        <div>
          <dt>Offene Anfragen</dt>
          <dd className="num">
            <CountUp value={open.length} />
          </dd>
          <dd className="home-kpi-sub">zusammen {chf(openValue)}</dd>
        </div>
        <div>
          <dt>Fällige Gegenleistungen</dt>
          <dd className="num">
            <CountUp value={deliverables.filter((d) => daysFromToday(d.due) <= 30).length} />
            {overdue > 0 && <span className="tag tag-warn home-kpi-tag">{overdue} überfällig</span>}
          </dd>
          <dd className="home-kpi-sub">in den nächsten 30 Tagen</dd>
        </div>
      </dl>

      <div className="grid-2">
        <div className="stack">
          <section className="card card-dark home-brief" aria-labelledby="brief-title">
            <div className="home-brief-head">
              <KiMark>Wochenbrief</KiMark>
              <span className="home-brief-date">{dateShort(TODAY)}</span>
            </div>
            <h2 id="brief-title">Diese Woche sind {brief.length === 1 ? 'eine Sache' : `${brief.length} Dinge`} wichtig.</h2>
            <ol className="home-brief-list">
              {brief.map((b, i) => (
                <li key={b.id}>
                  <span className="home-brief-n num">{i + 1}</span>
                  <div className="home-brief-body">
                    <h3>{b.title}</h3>
                    <p>{b.text}</p>
                  </div>
                  <Link to={b.to} className="btn btn-sm home-brief-btn">
                    {b.action} <ArrowRight />
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <section className="card home-tasks" aria-labelledby="tasks-title">
            <div className="card-head">
              <h2 id="tasks-title">Zu erledigen</h2>
              <span className="muted small">{openListTasks} offen</span>
            </div>
            <ul className="rows">
              {listTasks.map((t) => {
                const d = daysFromToday(t.due);
                return (
                  <li key={t.id} className="row home-task" data-done={t.done}>
                    <button
                      type="button"
                      className="home-check"
                      role="checkbox"
                      aria-checked={t.done}
                      aria-label={`${t.title} erledigt`}
                      onClick={() => {
                        dispatch({ type: 'toggleTask', id: t.id });
                        toast(t.done ? `Wieder offen: ${t.title}` : `Erledigt: ${t.title}`, { label: 'Rückgängig', run: () => dispatch({ type: 'toggleTask', id: t.id }) });
                      }}
                    >
                      {t.done && <Check />}
                    </button>
                    <Link to={t.to} className="row-main home-task-link">
                      <span className="row-title">{t.title}</span>
                    </Link>
                    <span className={`home-due${!t.done && d < 0 ? ' is-late' : ''}${!t.done && d >= 0 && d <= 2 ? ' is-soon' : ''}`}>{t.done ? 'erledigt' : relDue(t.due)}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card home-pipe-card" aria-labelledby="pipe-title">
            <div className="card-head">
              <h2 id="pipe-title">Partnerschaften</h2>
              <Link to="/partnerschaften" className="link-arrow">
                Alle ansehen <ArrowRight />
              </Link>
            </div>
            <div className="card-body home-pipe">
              <ol className="home-pipe-steps">
                {pipelineStages.map((s) => {
                  const count = mine.filter((p) => p.stage === s).length;
                  return (
                    <li key={s} data-empty={count === 0}>
                      <Link to={`/partnerschaften?stage=${s}`}>
                        <span className="home-pipe-count num">{count}</span>
                        <span className="home-pipe-label">{STAGE_LABEL[s]}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
            <ul className="rows home-recent">
              {recent.map((p) => {
                const sp = sponsor(p.sponsorId)!;
                return (
                  <li key={p.id}>
                    <Link to={`/partnerschaften/${p.id}`} className="row">
                      <Avatar initials={sp.initials} tint={sp.tint} size="sm" />
                      <span className="row-main">
                        <span className="row-title">{sp.name}</span>
                        <span className="row-sub">{p.nextStep}</span>
                      </span>
                      <span className="row-end">
                        <StagePill stage={p.stage} />
                        <ChevronRight className="row-chev" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="stack">
          <section className="card home-dates" aria-labelledby="dates-title">
            <div className="card-head">
              <h2 id="dates-title">Termine</h2>
              <CalendarDays className="home-head-icon" aria-hidden="true" />
            </div>
            <ul className="rows">
              {appointments.map((a) => {
                const content = (
                  <>
                    <span className="home-date" data-tentative={a.tentative || undefined} aria-hidden="true">
                      <span className="num">{Number(a.at.slice(8, 10))}</span>
                      <span>{dateShort(a.at).split(' ')[1]}</span>
                    </span>
                    <span className="row-main">
                      <span className="row-title">{a.title}</span>
                      <span className="row-sub">
                        {time(a.at)} · {a.place}
                        {a.tentative && ' · Vorschlag, noch nicht bestätigt'}
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={a.id}>
                    {a.partnershipId ? (
                      <Link to={`/partnerschaften/${a.partnershipId}`} className="row">
                        {content}
                      </Link>
                    ) : (
                      <div className="row">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card home-sugg-card" aria-labelledby="sugg-title">
            <div className="card-head">
              <h2 id="sugg-title">Passt zu Ihnen</h2>
              <Link to="/sponsoren" className="link-arrow">
                Mehr <ArrowRight />
              </Link>
            </div>
            <ul className="rows">
              {suggestions.map((m) => {
                const sp = sponsor(m.sponsorId)!;
                return (
                  <li key={sp.id}>
                    <Link to={`/sponsoren/${sp.id}`} className="row home-sugg">
                      <Avatar initials={sp.initials} tint={sp.tint} size="sm" />
                      <span className="row-main">
                        <span className="row-title">{sp.name}</span>
                        <span className="row-sub">{topReason(m)}</span>
                      </span>
                      <MatchMeter criteria={m.criteria} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card card-pad home-profile" aria-labelledby="prof-title">
            <div className="home-profile-top">
              <h2 id="prof-title">Ihr Profil</h2>
              <span className="num strong">{me.completeness} %</span>
            </div>
            <div className="bar bar-amber" role="progressbar" aria-valuenow={me.completeness} aria-valuemin={0} aria-valuemax={100} aria-label="Profil vollständig">
              <i style={{ width: `${me.completeness}%` }} />
            </div>
            <p className="muted small">Profile mit Fotos erhalten mehr Antworten. Es fehlen noch Fotos der Halle.</p>
            <Link to="/profil" className="link-arrow">
              Profil ergänzen <ArrowRight />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
