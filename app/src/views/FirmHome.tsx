// Firm overview. Mobbin: Jobber / Gusto (greeting, KPI strip, what needs you today), Rox (focus list, one action
// each; the firm side has no KI assistant, so the list speaks neutrally), Ramp / Brex budget cards (one horizontal bar: spent, planned, free). Same structure as
// the club overview (Home.tsx), calmer: the firm has little time and asks "Was bringt es uns?".
import { ArrowRight, CalendarDays, Camera, ChevronRight, Compass, FileText, Link2 } from 'lucide-react';
import { Avatar, Link, MatchMeter } from '../components/ui';
import { BUDGET_YEAR, budgetOf, firmMatch, firmReason } from '../components/FirmKit';
import { chf, dateLong, dateShort, dateWeekday, daysFromToday, greeting, time } from '../lib/format';
import { useMyPartnerships, useStore } from '../lib/store';
import { TODAY } from '../data/seed';
import '../styles/home.css';
import '../styles/firm.css';

export function FirmHome() {
  const { state, firm, seeker } = useStore();
  const mine = useMyPartnerships();

  const active = mine.filter((p) => p.stage === 'aktiv');
  const requests = mine.filter((p) => p.stage === 'angefragt').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const budget = budgetOf(firm, mine);
  // Next year: requests and talks for 2027 are already on the table, but have no budget of their own yet
  const nextYear = budgetOf(firm, mine, BUDGET_YEAR + 1);
  const deliverables = active.flatMap((p) => p.deliverables);
  const delivered = deliverables.filter((d) => d.done).length;
  const overdue = deliverables.filter((d) => !d.done && daysFromToday(d.due) < 0).length;

  const tasks = state.tasks.filter((t) => t.role === 'sponsor' && !t.done);
  const dueOf = (pid: string) => tasks.find((t) => t.to === `/firma/anfragen/${pid}`)?.due;
  const nextDue = requests
    .map((p) => dueOf(p.id))
    .filter((d): d is string => !!d)
    .sort()[0];

  const appointments = state.appointments.filter((a) => a.role === 'sponsor' && a.at.slice(0, 10) >= TODAY).sort((a, b) => a.at.localeCompare(b.at));

  const inPartnership = new Set(mine.map((p) => p.seekerId));
  const candidates = state.seekers
    .filter((s) => firm.supports.includes(s.kind) && !inPartnership.has(s.id))
    .map((s) => firmMatch(s, firm))
    .sort((a, b) => b.sortValue - a.sortValue);
  const suggestions = candidates.slice(0, 3);

  // Weekly brief: open requests first, then the next two dates that need something from the firm.
  // Without open requests, the first thing to do is to look for new clubs.
  const brief: { id: string; title: string; text: string; to: string; action: string }[] = [];
  if (requests.length) {
    const dues = requests
      .map((p) => ({ p, due: dueOf(p.id) }))
      .filter((x) => x.due)
      .sort((a, b) => a.due!.localeCompare(b.due!));
    const first = dues[0];
    brief.push({
      id: 'req',
      title: requests.length === 1 ? 'Eine neue Anfrage wartet' : `${requests.length} neue Anfragen warten`,
      text: first
        ? `Die erste möchte bis ${dateWeekday(first.due!)} eine Antwort (${seeker(first.p.seekerId)?.name}). Zu jeder Anfrage sehen Sie, wie gut sie zu Ihren Kriterien passt.`
        : 'Zu jeder Anfrage sehen Sie, wie gut sie zu Ihren Kriterien passt.',
      to: first ? `/firma/anfragen/${first.p.id}` : '/firma/anfragen',
      action: 'Anfragen ansehen',
    });
  } else {
    const good = candidates.filter((m) => m.score >= 3).length;
    brief.push({
      id: 'discover',
      title: 'Alle Anfragen sind beantwortet',
      text: good
        ? `${good === 1 ? 'Ein Profil erfüllt' : `${good} Profile erfüllen`} mindestens drei Ihrer vier Kriterien.`
        : 'Neue Profile aus der Region finden Sie unter «Vereine entdecken».',
      to: '/firma/entdecken',
      action: 'Vereine entdecken',
    });
  }
  for (const t of tasks.filter((x) => x.kind === 'termin').sort((a, b) => a.due.localeCompare(b.due))) {
    if (brief.length >= 3) break;
    const pid = t.to.split('/').pop();
    const a = appointments.find((x) => x.partnershipId === pid && x.at.slice(0, 10) >= t.due);
    if (!a) continue;
    const isTalk = a.title.startsWith('Gespräch');
    brief.push({
      id: t.id,
      title: isTalk ? a.title : t.title,
      text: isTalk
        ? `${dateWeekday(a.at)}, ${time(a.at)} Uhr, ${a.place}. Die wichtigsten Punkte stehen auf der Partnerschaft bereit.`
        : `${a.title} am ${dateWeekday(a.at)}, ${time(a.at)} Uhr. Bitte bis ${dateShort(t.due)} melden, wer mitkommt.`,
      // The partnership page opens its preparation card at #gespraech; attendees are reported on the partnership itself
      to: isTalk ? `${t.to}#gespraech` : t.to,
      action: isTalk ? 'Vorbereitung ansehen' : 'Teilnehmende melden',
    });
  }

  // Proof the clubs uploaded for agreed counter-services
  const proofs = mine
    .flatMap((p) => p.deliverables.filter((d) => d.done && d.proof).map((d) => ({ d, p, s: seeker(p.seekerId)! })))
    .sort((a, b) => b.d.due.localeCompare(a.d.due));
  const PROOFS_SHOWN = 4;

  const pct = (n: number) => `${(n / budget.total) * 100}%`;
  const reqWord = requests.length === 1 ? '1 Anfrage' : `${requests.length} Anfragen`;

  return (
    <div className="page firm-home">
      <div className="page-head home-head">
        <div>
          <p className="label">{dateWeekday(TODAY)}</p>
          <h1>
            {greeting()}, {firm.contact.name.split(' ')[0]}
          </h1>
          {/* Phones: the four KPIs as one line, so "Diese Woche" follows right away */}
          <p className="firm-kpi-line">
            <Link to="/firma/profil#budget-title">
              <strong className="num">{chf(budget.free)} frei</strong>
            </Link>
            {' · '}
            <Link to="/firma/anfragen">{reqWord}</Link>
            {' · '}
            <Link to="/firma/partnerschaften">{active.length} aktiv</Link>
          </p>
        </div>
        <Link to="/firma/entdecken" className="btn btn-ghost firm-head-btn">
          <Compass /> Vereine entdecken
        </Link>
      </div>

      <dl className="home-kpis card firm-kpis">
        <div>
          <dt>Budget {budget.year}</dt>
          <dd className="num">{chf(budget.free)} frei</dd>
          <dd className="firm-kpi-sub">
            von {chf(budget.total)} · {chf(budget.used)} zugesagt · {chf(budget.planned)} im Gespräch
          </dd>
        </div>
        <div>
          <dt>Aktive Partnerschaften</dt>
          <dd className="num">{active.length}</dd>
          <dd className="firm-kpi-sub">{chf(active.reduce((s, p) => s + p.valueChf, 0))} pro Jahr</dd>
        </div>
        <div>
          <dt>Neue Anfragen</dt>
          <dd className="num">{requests.length}</dd>
          <dd className="firm-kpi-sub">
            {requests.length === 0 ? 'Alle beantwortet' : nextDue ? `Erste Antwort bis ${dateShort(nextDue)}` : 'Warten auf Ihre Antwort'}
          </dd>
        </div>
        <div>
          <dt>Erbrachte Gegenleistungen</dt>
          <dd className="num">
            {delivered} von {deliverables.length}
          </dd>
          <dd className="firm-kpi-sub">{overdue ? <span className="tag tag-warn">{overdue} überfällig</span> : 'Alle fälligen erbracht'}</dd>
        </div>
      </dl>

      <div className="grid-2 firm-home-grid">
        <div className="stack">
          <section className="card card-dark home-brief firm-brief" aria-labelledby="brief-title">
            <div className="home-brief-head">
              <p className="label firm-brief-label">Diese Woche</p>
              <span className="home-brief-date">{dateShort(TODAY)}</span>
            </div>
            <h2 id="brief-title">{brief.length === 1 ? 'Eine Sache braucht Sie diese Woche.' : `${brief.length} Dinge brauchen Sie diese Woche.`}</h2>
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

          <section className="card firm-budget-card" aria-labelledby="budget-title">
            <div className="card-head">
              <h2 id="budget-title">Budget {budget.year}</h2>
              <span className="muted small num">{chf(budget.free)} frei</span>
            </div>
            <div className="card-body firm-budget">
              <div
                className="firm-bar"
                role="img"
                aria-label={`Zugesagt ${chf(budget.used)}, Im Gespräch ${chf(budget.planned)}, Frei ${chf(budget.free)}`}
              >
                {budget.usedItems.map((p) => (
                  <i key={p.id} data-k="used" style={{ width: pct(p.valueChf) }} title={`${seeker(p.seekerId)?.name}: ${chf(p.valueChf)}`} />
                ))}
                {budget.plannedItems.map((p) => (
                  <i key={p.id} data-k="planned" style={{ width: pct(p.valueChf) }} title={`${seeker(p.seekerId)?.name}: ${chf(p.valueChf)} (Im Gespräch)`} />
                ))}
              </div>
              <ul className="firm-legend">
                <li data-k="used">
                  <span>Zugesagt</span>
                  <strong className="num">{chf(budget.used)}</strong>
                </li>
                <li data-k="planned">
                  <span>Im Gespräch</span>
                  <strong className="num">{chf(budget.planned)}</strong>
                </li>
                <li data-k="free">
                  <span>Frei</span>
                  <strong className="num">{chf(budget.free)}</strong>
                </li>
              </ul>
            </div>
            <ul className="rows firm-budget-rows">
              {[...budget.usedItems, ...budget.plannedItems].map((p) => {
                const s = seeker(p.seekerId)!;
                return (
                  <li key={p.id}>
                    <Link to={`/firma/partnerschaften/${p.id}`} className="row">
                      <span className="firm-swatch" data-k={p.stage === 'gespraech' ? 'planned' : 'used'} aria-hidden="true" />
                      <span className="row-main">
                        <span className="row-title">{s.name}</span>
                        <span className="row-sub">
                          {p.title} · {p.stage === 'gespraech' ? 'Im Gespräch' : p.stage === 'abgeschlossen' ? 'Abgeschlossen' : 'Zugesagt'}
                        </span>
                      </span>
                      <span className="row-end">
                        <span className="num strong firm-ink">{chf(p.valueChf)}</span>
                        <ChevronRight className="row-chev" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {nextYear.used + nextYear.planned > 0 && (
              <p className="card-foot muted small">
                Für {nextYear.year}:{' '}
                {[nextYear.used ? `${chf(nextYear.used)} zugesagt` : '', nextYear.planned ? `${chf(nextYear.planned)} im Gespräch` : '']
                  .filter(Boolean)
                  .join(', ')}
                . Ihr Budget {nextYear.year} ist noch nicht erfasst. Partnerschaften zählen zum Jahr, in dem sie beginnen.
              </p>
            )}
          </section>

          <section className="card firm-proof-card" aria-labelledby="proof-title">
            <div className="card-head">
              <h2 id="proof-title">Sichtbarkeit und Wirkung</h2>
              <span className="muted small">{proofs.length === 1 ? '1 Nachweis' : `${proofs.length} Nachweise`}</span>
            </div>
            {proofs.length === 0 && (
              <p className="card-body muted small">Sobald ein Verein eine Gegenleistung mit Foto oder Link belegt, sehen Sie es hier.</p>
            )}
            <ul className="rows">
              {proofs.slice(0, PROOFS_SHOWN).map(({ d, p, s }) => (
                <li key={d.id}>
                  <Link to={`/firma/partnerschaften/${p.id}`} className="row">
                    <span className="firm-proof-icon" aria-hidden="true">
                      {d.proof!.kind === 'foto' ? <Camera /> : d.proof!.kind === 'link' ? <Link2 /> : <FileText />}
                    </span>
                    <span className="row-main">
                      <span className="row-title">{d.proof!.label}</span>
                      <span className="row-sub">
                        {s.name} · {d.text}
                      </span>
                    </span>
                    <ChevronRight className="row-chev" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="card-foot firm-proof-foot">
              {proofs.length > PROOFS_SHOWN && (
                <Link to="/firma/partnerschaften?view=liste" className="link-arrow">
                  Alle {proofs.length} ansehen <ArrowRight />
                </Link>
              )}
              <p className="muted xs">Die Vereine laden die Nachweise selbst hoch. Zahlen zur Reichweite zeigen wir nur, wenn ein Verein sie erfasst hat.</p>
            </div>
          </section>
        </div>

        <aside className="stack">
          <section className="card firm-dates-card" aria-labelledby="dates-title">
            <div className="card-head">
              <h2 id="dates-title">Termine</h2>
              <CalendarDays className="home-head-icon" aria-hidden="true" />
            </div>
            {appointments.length === 0 && <p className="card-body muted small">Keine Termine in den nächsten Wochen.</p>}
            <ul className="rows">
              {appointments.slice(0, 4).map((a) => {
                const content = (
                  <>
                    <span className="home-date" aria-hidden="true" data-tentative={a.tentative ? '' : undefined}>
                      <span className="num">{Number(a.at.slice(8, 10))}</span>
                      <span>{dateShort(a.at).split(' ')[1]}</span>
                    </span>
                    <span className="row-main">
                      <span className="row-title">{a.title}</span>
                      <span className="row-sub">
                        <span className="sr-only">{dateLong(a.at)}, </span>
                        {time(a.at)} · {a.place}
                      </span>
                      {a.tentative && <span className="row-sub firm-tentative">Vorschlag, noch nicht bestätigt</span>}
                    </span>
                  </>
                );
                return (
                  <li key={a.id}>
                    {a.partnershipId ? (
                      <Link to={`/firma/partnerschaften/${a.partnershipId}`} className="row">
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

          <section className="card firm-sugg-card" aria-labelledby="sugg-title">
            <div className="card-head">
              <h2 id="sugg-title">Passt zu Ihnen</h2>
              <Link to="/firma/entdecken" className="link-arrow">
                Mehr <ArrowRight />
              </Link>
            </div>
            {suggestions.length === 0 && (
              <p className="card-body muted small">
                Im Moment keine neuen Vorschläge. Passen Sie Ihre Kriterien im Firmenprofil an, um mehr zu sehen.
              </p>
            )}
            <ul className="rows">
              {suggestions.map((m) => {
                const s = seeker(m.seekerId)!;
                return (
                  <li key={s.id}>
                    <Link to={`/firma/entdecken/${s.id}`} className="row firm-sugg">
                      <Avatar initials={s.initials} tint={s.tint} size="sm" />
                      <span className="row-main">
                        <span className="row-title">{s.name}</span>
                        <span className="row-sub">{firmReason(m)}</span>
                      </span>
                      <MatchMeter criteria={m.criteria} hideLabel />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card card-pad firm-open" aria-labelledby="open-title">
            <div className="firm-open-top">
              <h2 id="open-title">Ihr Firmenprofil</h2>
              <span className={`tag ${firm.open ? 'tag-ok' : 'tag-soft'}`}>{firm.open ? 'Offen für Anfragen' : 'Pausiert'}</span>
            </div>
            <p className="muted small">
              Vereine sehen Ihren Rahmen von {chf(firm.budget.min)} bis {chf(firm.budget.max)} pro Partnerschaft und den Hinweis «{firm.responseTime}
              ».
            </p>
            <Link to="/firma/profil" className="link-arrow">
              Kriterien anpassen <ArrowRight />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
