// Partnerships, both sides. Mobbin: Attio / Lightfield deal board (calm columns with counts), Pipedrive (CHF sum per
// column, "…" menu to move a deal), Attio list view (table that turns into grouped rows on phones).
// Club: counterpart is the sponsor; firm: counterpart is the club or athlete. The firm never sees the club's drafts.
import { useEffect, useRef } from 'react';
import { CalendarDays, ChevronRight, Clock, Compass, Handshake, Plus, X } from 'lucide-react';
import { Avatar, Empty, KiMark, Link, Segmented, StagePill } from '../components/ui';
import { DealMoveMenu, requestAge, sinceText, term, useDealCtx, useMedia } from '../components/DealShared';
import { chf, dateLong, dateShort, daysFromToday, plural } from '../lib/format';
import { navigate, setQuery, useQuery } from '../lib/router';
import { STAGE_LABEL, useMyPartnerships, useStore } from '../lib/store';
import { TODAY } from '../data/seed';
import type { Partnership, Stage } from '../data/types';
import '../styles/deal.css';

type View = 'board' | 'liste';
type Sort = 'neu' | 'wert';

function sum(ps: Partnership[]) {
  return ps.reduce((s, p) => s + p.valueChf, 0);
}

/** Small status line under a card or row: deliverables due, request age, next meeting. */
function CardMeta({ p }: { p: Partnership }) {
  const { state } = useStore();
  const { role, openDraft } = useDealCtx();
  if (p.stage === 'aktiv' || p.stage === 'vereinbart') {
    const open = p.deliverables.filter((d) => !d.done);
    const overdue = open.filter((d) => daysFromToday(d.due) < 0).length;
    if (p.deliverables.length === 0) return null;
    if (open.length === 0) return <span className="tag tag-ok">Alle Gegenleistungen erbracht</span>;
    return (
      <>
        <span>{plural(open.length, 'Gegenleistung offen', 'Gegenleistungen offen')}</span>
        {overdue > 0 && <span className="tag tag-warn">{overdue} überfällig</span>}
      </>
    );
  }
  if (p.stage === 'angefragt') {
    const days = requestAge(p);
    return (
      <span className={days >= 7 ? 'deal-late' : undefined}>
        <Clock aria-hidden="true" />
        {role === 'sponsor'
          ? days === 0
            ? 'Heute eingegangen'
            : days === 1
              ? 'Gestern eingegangen'
              : `Vor ${days} Tagen eingegangen`
          : days === 0
            ? 'Heute gesendet'
            : sinceText(days).replace('seit', 'Seit')}
      </span>
    );
  }
  if (p.stage === 'gespraech') {
    const next = state.appointments.find((a) => a.partnershipId === p.id && a.role === role && a.at.slice(0, 10) >= TODAY);
    return next ? (
      <span>
        <CalendarDays aria-hidden="true" />
        Termin {dateShort(next.at)}
      </span>
    ) : null;
  }
  if (p.stage === 'entwurf') return openDraft(p) ? <KiMark>Entwurf bereit</KiMark> : null;
  if (p.stage === 'abgeschlossen') return <span>Beendet am {dateLong(p.end)}</span>;
  return null;
}

function DealCard({ p }: { p: Partnership }) {
  const { base, counterpart } = useDealCtx();
  const cp = counterpart(p);
  return (
    <article className="deal-card" data-stage={p.stage}>
      <Link to={`${base}/${p.id}`} className="deal-card-link">
        <span className="deal-card-who">
          <Avatar initials={cp.initials} tint={cp.tint} size="sm" />
          <span className="deal-card-name">{cp.name}</span>
        </span>
        <span className="deal-card-title">{p.title}</span>
        <span className="deal-card-value num">{chf(p.valueChf)}</span>
        <span className="deal-card-next">{p.nextStep}</span>
        <span className="deal-meta">
          <CardMeta p={p} />
        </span>
      </Link>
      <DealMoveMenu p={p} name={cp.name} />
    </article>
  );
}

function Board({ items, focus }: { items: Partnership[]; focus: Stage | null }) {
  const { stages } = useDealCtx();
  const boardRef = useRef<HTMLDivElement>(null);

  // ?stage= from the overview: bring that column into view
  useEffect(() => {
    if (!focus) return;
    const col = boardRef.current?.querySelector<HTMLElement>(`[data-col="${focus}"]`);
    const board = boardRef.current;
    if (col && board && board.scrollWidth > board.clientWidth) board.scrollTo({ left: col.offsetLeft - board.offsetLeft - 8 });
  }, [focus]);

  return (
    <div className="deal-board" ref={boardRef} style={{ ['--cols' as string]: stages.length }}>
      {stages.map((s) => {
        const col = items.filter((p) => p.stage === s);
        return (
          <section key={s} className="deal-col" data-col={s} data-focus={focus === s || undefined} aria-labelledby={`col-${s}`}>
            <header className="deal-col-head">
              <h2 id={`col-${s}`}>
                <span className="stage" data-stage={s}>
                  {STAGE_LABEL[s]}
                </span>
                <span className="deal-col-count num" aria-label={`${col.length} Partnerschaften`}>
                  {col.length}
                </span>
              </h2>
              {col.length ? <span className="deal-col-sum num">{chf(sum(col))}</span> : <span className="deal-col-empty">Zurzeit leer</span>}
            </header>
            {col.length > 0 && (
              <ul className="deal-col-list">
                {col.map((p) => (
                  <li key={p.id}>
                    <DealCard p={p} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Declined({ items }: { items: Partnership[] }) {
  const { base, counterpart } = useDealCtx();
  if (!items.length) return null;
  return (
    <details className="deal-declined">
      <summary>
        <ChevronRight aria-hidden="true" />
        Abgesagt ({items.length})
      </summary>
      <ul className="rows card">
        {items.map((p) => {
          const cp = counterpart(p);
          return (
            <li key={p.id}>
              <Link to={`${base}/${p.id}`} className="row">
                <Avatar initials={cp.initials} tint={cp.tint} size="sm" />
                <span className="row-main">
                  <span className="row-title">{cp.name}</span>
                  <span className="row-sub">
                    {p.title} · {p.nextStep}
                  </span>
                </span>
                <span className="row-end">
                  <span className="num">{chf(p.valueChf)}</span>
                  <ChevronRight className="row-chev" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function ListView({ items, sort, phone }: { items: Partnership[]; sort: Sort; phone: boolean }) {
  const { base, counterpart, stages } = useDealCtx();
  const sorted = [...items].sort((a, b) => (sort === 'wert' ? b.valueChf - a.valueChf : b.updatedAt.localeCompare(a.updatedAt)));

  if (!sorted.length) {
    return (
      <div className="card">
        <Empty title="Keine Partnerschaften in diesem Status">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuery({ stage: null })}>
            Filter entfernen
          </button>
        </Empty>
      </div>
    );
  }

  if (phone) {
    const groups = [...stages, 'abgesagt' as Stage].map((s) => ({ s, ps: sorted.filter((p) => p.stage === s) })).filter((g) => g.ps.length);
    return (
      <div className="deal-groups">
        {groups.map(({ s, ps }) => (
          <section key={s} className="deal-group" aria-labelledby={`grp-${s}`}>
            <h2 id={`grp-${s}`} className="deal-group-head">
              <span className="stage" data-stage={s}>
                {STAGE_LABEL[s]}
              </span>
              <span className="deal-col-count num">{ps.length}</span>
              <span className="deal-col-sum num">{chf(sum(ps))}</span>
            </h2>
            <ul className="rows card">
              {ps.map((p) => {
                const cp = counterpart(p);
                return (
                  <li key={p.id}>
                    <Link to={`${base}/${p.id}`} className="row deal-row">
                      <Avatar initials={cp.initials} tint={cp.tint} size="sm" />
                      <span className="row-main">
                        <span className="deal-row-top">
                          <span className="row-title">{cp.name}</span>
                          <span className="num strong small">{chf(p.valueChf)}</span>
                        </span>
                        <span className="row-sub">{p.title}</span>
                        <span className="deal-row-next">{p.nextStep}</span>
                        <span className="deal-meta">
                          <CardMeta p={p} />
                        </span>
                      </span>
                      <ChevronRight className="row-chev" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="card deal-table-wrap">
      <table className="deal-table">
        <thead>
          <tr>
            <th scope="col">Partner</th>
            <th scope="col">Titel</th>
            <th scope="col">Status</th>
            <th scope="col" className="is-num" aria-sort={sort === 'wert' ? 'descending' : 'none'}>
              <button type="button" onClick={() => setQuery({ sort: sort === 'wert' ? null : 'wert' })}>
                Wert
              </button>
            </th>
            <th scope="col">Laufzeit</th>
            <th scope="col">Nächster Schritt</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => {
            const cp = counterpart(p);
            return (
              <tr key={p.id} data-stage={p.stage} onClick={() => navigate(`${base}/${p.id}`)}>
                <td>
                  <Link to={`${base}/${p.id}`} className="deal-table-who" onClick={(e) => e.stopPropagation()}>
                    <Avatar initials={cp.initials} tint={cp.tint} size="sm" />
                    <span>{cp.name}</span>
                  </Link>
                </td>
                <td>{p.title}</td>
                <td>
                  <StagePill stage={p.stage} />
                </td>
                <td className="is-num num strong">{chf(p.valueChf)}</td>
                <td className="deal-table-term">{term(p)}</td>
                <td className="deal-table-next">
                  <span>{p.nextStep}</span>
                  <span className="deal-meta">
                    <CardMeta p={p} />
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Deals() {
  const mine = useMyPartnerships();
  const { role, stages } = useDealCtx();
  const q = useQuery();
  const phone = useMedia('(max-width: 699px)');

  const viewParam = q.get('view');
  // The firm mostly scans a short list; the club works its pipeline on the board (list on phones)
  const view: View = viewParam === 'board' || viewParam === 'liste' ? viewParam : phone || role === 'sponsor' ? 'liste' : 'board';
  const sort: Sort = q.get('sort') === 'wert' ? 'wert' : 'neu';
  const all = [...stages, 'abgesagt' as Stage];
  const stageParam = q.get('stage') as Stage | null;
  const focus = stageParam && all.includes(stageParam) ? stageParam : null;

  const visible = mine.filter((p) => all.includes(p.stage));
  const board = visible.filter((p) => p.stage !== 'abgesagt');
  const declined = visible.filter((p) => p.stage === 'abgesagt');

  // Same words as the overview: laufend = aktiv + vereinbart, zugesagt = their sum
  const running = visible.filter((p) => p.stage === 'aktiv' || p.stage === 'vereinbart');
  const open = visible.filter((p) => p.stage === 'angefragt' || p.stage === 'gespraech').length;
  const talking = visible.filter((p) => p.stage === 'gespraech').length;

  return (
    <div className="page deal">
      <div className="page-head deal-head">
        <div>
          <h1>Partnerschaften</h1>
          <p className="deal-summary num">
            {running.length} laufend · {chf(sum(running))} zugesagt · {role === 'sponsor' ? `${talking} im Gespräch` : `${open} offen`}
          </p>
        </div>
        <div className="deal-head-actions">
          <Segmented<View>
            label="Ansicht"
            value={view}
            onChange={(v) => setQuery({ view: v })}
            options={[
              { value: 'board', label: 'Board' },
              { value: 'liste', label: 'Liste' },
            ]}
          />
          {role === 'seeker' ? (
            <Link to="/sponsoren" className="btn btn-primary">
              <Plus /> Neue Anfrage
            </Link>
          ) : (
            <Link to="/firma/entdecken" className="btn btn-ghost">
              <Compass /> Vereine entdecken
            </Link>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <Empty icon={<Handshake />} title="Noch keine Partnerschaften">
            <p>{role === 'seeker' ? 'Sobald Sie eine Anfrage senden, erscheint sie hier.' : 'Zugesagte Anfragen erscheinen hier.'}</p>
          </Empty>
        </div>
      ) : view === 'board' ? (
        <>
          <Board items={board} focus={focus} />
          <Declined items={declined} />
        </>
      ) : (
        <>
          <div className="deal-toolbar">
            <div className="chips deal-filter" role="group" aria-label="Nach Status filtern">
              <button type="button" className="chip" aria-pressed={!focus} onClick={() => setQuery({ stage: null })}>
                Alle <span className="deal-chip-n num">{visible.length}</span>
              </button>
              {all.map((s) => {
                const n = visible.filter((p) => p.stage === s).length;
                if (!n && focus !== s) return null;
                return (
                  <button key={s} type="button" className="chip" aria-pressed={focus === s} onClick={() => setQuery({ stage: focus === s ? null : s })}>
                    {STAGE_LABEL[s]} <span className="deal-chip-n num">{n}</span>
                    {focus === s && <X aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <Segmented<Sort>
              label="Sortieren"
              value={sort}
              onChange={(v) => setQuery({ sort: v === 'neu' ? null : v })}
              options={[
                { value: 'neu', label: 'Zuletzt geändert' },
                { value: 'wert', label: 'Wert' },
              ]}
            />
          </div>
          <ListView items={focus ? visible.filter((p) => p.stage === focus) : visible} sort={sort} phone={phone} />
        </>
      )}
    </div>
  );
}
