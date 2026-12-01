// "Sponsoren finden": search, filter chips and a ranked list that explains itself.
// Mobbin: Upwork (search field + result rows with save / hide and one clear action), Jira (a row of filter chips that
// open small menus), Attio list views (quiet counts, sort at the right). Filters live in the query string.
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, Bookmark, BookmarkCheck, Check, ChevronDown, Eye, EyeOff, Search, SearchX, X } from 'lucide-react';
import { Avatar, Empty, Link, MatchMeter, StagePill, useMenu, useToast } from '../components/ui';
import { RequestDialog, relationOf, type RelationKind } from '../components/RequestDialog';
import { chfRange, monthYear } from '../lib/format';
import { isNear, matchOf, topReason } from '../lib/match';
import { setQuery, useQuery } from '../lib/router';
import { useStore } from '../lib/store';
import type { Draft, Match, Partnership, Seeker, Sponsor, SupportKind } from '../data/types';
import '../styles/find.css';

const KINDS: SupportKind[] = ['Geld', 'Material', 'Dienstleistung', 'Infrastruktur'];
type RegionFilter = 'alle' | 'region' | 'nah';
type Sort = 'match' | 'budget' | 'name';
const SORT_LABEL: Record<Sort, string> = { match: 'Übereinstimmung', budget: 'Budget', name: 'Name' };

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);

function haystack(sp: Sponsor): string {
  return [sp.name, sp.industry, sp.town, sp.region, sp.about, ...sp.interests, ...sp.offers, ...sp.goals].join(' ').toLowerCase();
}

/** A short hint under each "Für wen?" option, from the club's own profile where possible. */
function forHint(theme: string, me: Seeker): string | undefined {
  switch (theme) {
    case 'Nachwuchs':
      return 'Juniorinnen und Junioren';
    case 'Frauensport':
      return /1\. Liga/.test(me.about) && /Damen/.test(me.about) ? '1. Liga Damen' : 'Frauen- und Mädchenteams';
    case 'Teamsport':
      return 'alle Teams';
    case 'Breitensport':
      return 'Sport für alle';
    default:
      return undefined;
  }
}

/** Firm interests that match the "Für wen?" choice or a search word, with the part to highlight. */
function interestHits(sp: Sponsor, forTheme: string | undefined, terms: string[]): { interest: string; mark: string }[] {
  const hits: { interest: string; mark: string }[] = [];
  for (const i of sp.interests) {
    if (i === forTheme) {
      hits.push({ interest: i, mark: i });
      continue;
    }
    const t = terms.find((x) => x.length >= 3 && i.toLowerCase().includes(x));
    if (t) {
      const at = i.toLowerCase().indexOf(t);
      hits.push({ interest: i, mark: i.slice(at, at + t.length) });
    }
  }
  return hits;
}

function Marked({ text, mark }: { text: string; mark: string }) {
  const at = mark ? text.indexOf(mark) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="find-hl">{mark}</mark>
      {text.slice(at + mark.length)}
    </>
  );
}

/** A chip that opens a small menu below it. */
function ChipMenu({ label, active, children, wide }: { label: ReactNode; active: boolean; children: (close: () => void) => ReactNode; wide?: boolean }) {
  const { open, setOpen, ref } = useMenu();
  return (
    <div className="find-chipwrap" ref={ref}>
      <button type="button" className="chip find-chip" data-active={active} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
        <ChevronDown className="find-chip-chev" />
      </button>
      {open && <div role="menu" className={`menu find-menu${wide ? ' find-menu-wide' : ''}`}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

function MenuCheck({ checked, onClick, children, radio }: { checked: boolean; onClick: () => void; children: ReactNode; radio?: boolean }) {
  return (
    <button type="button" role={radio ? 'menuitemradio' : 'menuitemcheckbox'} aria-checked={checked} onClick={onClick}>
      <span className={`find-box${radio ? ' find-box-radio' : ''}`} aria-hidden="true">
        {checked && <Check />}
      </span>
      {children}
    </button>
  );
}

interface Result {
  sp: Sponsor;
  m: Match;
  kind: RelationKind;
  rel: { p: Partnership; open: boolean } | null;
  renewal?: Draft;
  hits: { interest: string; mark: string }[];
}

export function Find() {
  const { state, dispatch, me } = useStore();
  const toast = useToast();
  const query = useQuery();
  const [asking, setAsking] = useState<string | null>(null);
  const closeDialog = useCallback(() => setAsking(null), []);

  const q = query.get('q') ?? '';
  const region = (query.get('region') as RegionFilter) || 'alle';
  const kinds = list(query.get('hilfe')) as SupportKind[];
  const branches = list(query.get('branche'));
  const onlyOpen = query.get('offen') === '1';
  const onlySaved = query.get('gemerkt') === '1';
  const showHidden = query.get('ausgeblendet') === '1';
  const sort: Sort = (query.get('sort') as Sort) || 'match';
  const forTheme = me.themes.find((t) => t.toLowerCase() === (query.get('fuer') ?? '').toLowerCase());

  const industries = useMemo(() => [...new Set(state.sponsors.map((s) => s.industry))].sort((a, b) => a.localeCompare(b, 'de')), [state.sponsors]);
  const all = useMemo(() => state.sponsors.map((sp) => ({ sp, m: matchOf(me, sp) })), [state.sponsors, me]);
  const hiddenSet = new Set(state.hidden);
  const savedSet = new Set(state.saved);
  const pool = all.filter(({ sp }) => (showHidden ? hiddenSet.has(sp.id) : !hiddenSet.has(sp.id)));

  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results: Result[] = pool
    .filter(({ sp }) => {
      if (terms.length && !terms.every((t) => haystack(sp).includes(t))) return false;
      if (forTheme && !sp.interests.includes(forTheme)) return false;
      if (region === 'region' && sp.region !== me.region) return false;
      if (region === 'nah' && !isNear(me.region, sp.region)) return false;
      if (kinds.length && !kinds.some((k) => sp.offers.includes(k))) return false;
      if (branches.length && !branches.includes(sp.industry)) return false;
      if (onlyOpen && !sp.open) return false;
      if (onlySaved && !savedSet.has(sp.id)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === 'budget') return b.sp.budget.max - a.sp.budget.max || b.m.sortValue - a.m.sortValue;
      if (sort === 'name') return a.sp.name.localeCompare(b.sp.name, 'de');
      return b.m.sortValue - a.m.sortValue;
    })
    .map(({ sp, m }) => ({ sp, m, ...relationOf(state.partnerships, state.drafts, me.id, sp.id), hits: interestHits(sp, forTheme, terms) }));

  const filtered = !!(terms.length || forTheme || region !== 'alle' || kinds.length || branches.length || onlyOpen || onlySaved);
  const reset = () => setQuery({ q: null, fuer: null, region: null, hilfe: null, branche: null, offen: null, gemerkt: null });
  const toggleIn = (key: string, values: string[], v: string) =>
    setQuery({ [key]: (values.includes(v) ? values.filter((x) => x !== v) : [...values, v]).join(',') || null });

  const regionLabel = region === 'region' ? `Region ${me.region}` : region === 'nah' ? `${me.region} und Nachbarn` : 'Region';
  const kindsLabel = kinds.length === 0 ? 'Art der Hilfe' : kinds.length === 1 ? kinds[0] : `Art der Hilfe · ${kinds.length}`;
  const branchLabel = branches.length === 0 ? 'Branche' : branches.length === 1 ? branches[0] : `Branche · ${branches.length}`;

  function hide(sp: Sponsor) {
    dispatch({ type: 'toggleHidden', sponsorId: sp.id });
    if (showHidden) {
      toast(`${sp.name} wird wieder angezeigt.`);
      return;
    }
    toast(`${sp.name} ausgeblendet.`, { label: 'Rückgängig', run: () => dispatch({ type: 'toggleHidden', sponsorId: sp.id }) });
  }

  function save(sp: Sponsor) {
    const was = savedSet.has(sp.id);
    dispatch({ type: 'toggleSaved', sponsorId: sp.id });
    toast(was ? `${sp.name} nicht mehr gemerkt.` : `${sp.name} gemerkt.`);
  }

  const visibleTotal = all.length - state.hidden.length;
  // This page is for finding new firms: they come first. Firms the club already knows follow in their own groups.
  const group = (k: RelationKind) => (showHidden ? (k === 'neu' ? results : []) : results.filter((r) => r.kind === k));
  const fresh = group('neu');
  const groups: { kind: RelationKind; title: string; items: Result[] }[] = [
    { kind: 'frueher', title: 'Frühere Partner', items: group('frueher') },
    { kind: 'kontakt', title: 'Schon mit Ihnen in Kontakt', items: group('kontakt') },
    { kind: 'abgesagt', title: 'Haben abgesagt', items: group('abgesagt') },
  ].filter((g) => g.items.length > 0) as { kind: RelationKind; title: string; items: Result[] }[];
  // The one orange button goes to the best new match, whatever the sort order.
  const leadId = showHidden ? undefined : [...fresh].sort((a, b) => b.m.sortValue - a.m.sortValue)[0]?.sp.id;

  const row = (r: Result) => (
    <ResultRow
      key={r.sp.id}
      r={r}
      saved={savedSet.has(r.sp.id)}
      hidden={showHidden}
      lead={r.sp.id === leadId}
      onSave={() => save(r.sp)}
      onHide={() => hide(r.sp)}
      onAsk={() => setAsking(r.sp.id)}
    />
  );

  return (
    <div className="page find">
      <div className="page-head">
        <div>
          {showHidden ? (
            <>
              <button type="button" className="back find-back" onClick={() => setQuery({ ausgeblendet: null })}>
                <ArrowLeft /> Alle Firmen
              </button>
              <h1>Ausgeblendete Firmen</h1>
              <p>Diese Firmen erscheinen nicht in Ihrer Liste. Sie können sie jederzeit wieder einblenden.</p>
            </>
          ) : (
            <>
              <h1>Sponsoren finden</h1>
              <p>
                {visibleTotal} Firmen aus {me.region} und Umgebung, sortiert nach Übereinstimmung.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="find-tools">
        <label className="find-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Firmen durchsuchen</span>
          <input
            className="input"
            type="search"
            value={q}
            placeholder="Name, Branche, Ort oder Interesse"
            onChange={(e) => setQuery({ q: e.target.value })}
            enterKeyHint="search"
          />
          {q && (
            <button type="button" className="btn btn-quiet btn-icon find-search-clear" aria-label="Suche leeren" onClick={() => setQuery({ q: null })}>
              <X />
            </button>
          )}
        </label>
        <label className="find-sort">
          <span className="small muted">Sortieren</span>
          <select className="select" value={sort} onChange={(e) => setQuery({ sort: e.target.value === 'match' ? null : e.target.value })}>
            <option value="match">Beste Übereinstimmung</option>
            <option value="budget">Höchstes Budget</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>

      <div className="find-chips" role="group" aria-label="Filter">
        <ChipMenu label={forTheme ? `Für: ${forTheme}` : 'Für wen?'} active={!!forTheme}>
          {(close) => (
            <>
              {[...me.themes, ''].map((t) => (
                <MenuCheck
                  key={t || 'alle'}
                  radio
                  checked={(forTheme ?? '') === t}
                  onClick={() => {
                    setQuery({ fuer: t ? t.toLowerCase() : null });
                    close();
                  }}
                >
                  <span className="find-menu-opt">
                    {t || 'Ganzer Verein'}
                    <span className="find-menu-hint">{t ? forHint(t, me) : 'Alle Firmen, ohne Schwerpunkt'}</span>
                  </span>
                </MenuCheck>
              ))}
            </>
          )}
        </ChipMenu>
        <ChipMenu label={regionLabel} active={region !== 'alle'}>
          {(close) =>
            (
              [
                ['region', `In meiner Region (${me.region})`],
                ['nah', 'Mit Nachbarregionen'],
                ['alle', 'Alle Regionen'],
              ] as [RegionFilter, string][]
            ).map(([v, l]) => (
              <MenuCheck
                key={v}
                radio
                checked={region === v}
                onClick={() => {
                  setQuery({ region: v === 'alle' ? null : v });
                  close();
                }}
              >
                {l}
              </MenuCheck>
            ))
          }
        </ChipMenu>
        <ChipMenu label={kindsLabel} active={kinds.length > 0}>
          {() => (
            <>
              {KINDS.map((k) => (
                <MenuCheck key={k} checked={kinds.includes(k)} onClick={() => toggleIn('hilfe', kinds, k)}>
                  {k}
                </MenuCheck>
              ))}
              {kinds.length > 0 && (
                <button type="button" role="menuitem" className="find-menu-clear" onClick={() => setQuery({ hilfe: null })}>
                  Auswahl löschen
                </button>
              )}
            </>
          )}
        </ChipMenu>
        <ChipMenu label={branchLabel} active={branches.length > 0} wide>
          {() => (
            <>
              <div className="find-menu-scroll">
                {industries.map((b) => (
                  <MenuCheck key={b} checked={branches.includes(b)} onClick={() => toggleIn('branche', branches, b)}>
                    {b}
                  </MenuCheck>
                ))}
              </div>
              {branches.length > 0 && (
                <button type="button" role="menuitem" className="find-menu-clear" onClick={() => setQuery({ branche: null })}>
                  Auswahl löschen
                </button>
              )}
            </>
          )}
        </ChipMenu>
        <button type="button" className="chip" aria-pressed={onlyOpen} onClick={() => setQuery({ offen: onlyOpen ? null : '1' })}>
          {onlyOpen && <Check />} Nur offen für Anfragen
        </button>
        <button type="button" className="chip" aria-pressed={onlySaved} onClick={() => setQuery({ gemerkt: onlySaved ? null : '1' })}>
          <Bookmark /> Gemerkt <span className="find-chip-count num">{state.saved.length}</span>
        </button>
        {filtered && (
          <button type="button" className="btn btn-quiet btn-sm find-reset" onClick={reset}>
            Filter zurücksetzen
          </button>
        )}
      </div>

      <div className="find-bar">
        <p className="find-count" aria-live="polite">
          <strong className="num">{results.length}</strong> {results.length === 1 ? 'Firma' : 'Firmen'}
          {forTheme && <span className="muted"> · fördern {forTheme}</span>}
          {sort !== 'match' && <span className="muted"> · nach {SORT_LABEL[sort]}</span>}
        </p>
        <details className="find-why">
          <summary>Warum diese Reihenfolge?</summary>
          <div className="find-why-body">
            <p>
              Wir vergleichen Ihr Profil mit jeder Firma nach vier Kriterien. Jedes Kästchen ist eines davon: voll heisst erfüllt, halb heisst
              teilweise.
            </p>
            <dl>
              <div>
                <dt>Region</dt>
                <dd>Gleiche Region zählt voll, eine Nachbarregion halb.</dd>
              </div>
              <div>
                <dt>Art der Hilfe</dt>
                <dd>Bietet die Firma, was Sie suchen: Geld, Material, Dienstleistung oder Infrastruktur?</dd>
              </div>
              <div>
                <dt>Interessen</dt>
                <dd>Fördert die Firma Ihre Sportart oder Ihre Themen, etwa Nachwuchs?</dd>
              </div>
              <div>
                <dt>Budget</dt>
                <dd>Passt ihr Budget pro Partnerschaft zu Ihrem Rahmen?</dd>
              </div>
            </dl>
            <p className="muted">
              Neue Firmen stehen zuoberst. Frühere Partner, laufende Kontakte und Absagen folgen in eigenen Gruppen. Kein Platz in dieser Liste ist
              gekauft.
            </p>
          </div>
        </details>
      </div>

      {results.length === 0 ? (
        <div className="card">
          <Empty icon={<SearchX />} title={showHidden ? 'Keine Firma ausgeblendet' : 'Keine Firma passt zu diesen Filtern'}>
            <p className="small">{showHidden ? 'Alle Firmen erscheinen in Ihrer Liste.' : 'Lockern Sie einen Filter oder suchen Sie nach einem anderen Begriff.'}</p>
            {filtered ? (
              <button type="button" className="btn btn-ghost find-empty-btn" onClick={reset}>
                Filter zurücksetzen
              </button>
            ) : showHidden ? (
              <button type="button" className="btn btn-ghost find-empty-btn" onClick={() => setQuery({ ausgeblendet: null })}>
                Zurück zur Liste
              </button>
            ) : null}
          </Empty>
        </div>
      ) : (
        <>
          {fresh.length > 0 && (
            <section className="find-group" aria-labelledby={groups.length ? 'find-g-neu' : undefined} aria-label={groups.length ? undefined : 'Firmen'}>
              {groups.length > 0 && (
                <h2 id="find-g-neu" className="find-group-title">
                  Neue Firmen <span className="muted num">{fresh.length}</span>
                </h2>
              )}
              <ul className="card find-list">{fresh.map(row)}</ul>
            </section>
          )}
          {groups.map((g) => (
            <section key={g.kind} className="find-group" aria-labelledby={`find-g-${g.kind}`}>
              <h2 id={`find-g-${g.kind}`} className="find-group-title">
                {g.title} <span className="muted num">{g.items.length}</span>
              </h2>
              <ul className="card find-list">{g.items.map(row)}</ul>
            </section>
          ))}
        </>
      )}

      {!showHidden && state.hidden.length > 0 && (
        <p className="find-hidden-link">
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setQuery({ ausgeblendet: '1' })}>
            <EyeOff /> Ausgeblendet ({state.hidden.length})
          </button>
        </p>
      )}

      {asking && <RequestDialog sponsorId={asking} onClose={closeDialog} />}
    </div>
  );
}

function ResultRow({
  r,
  saved,
  hidden,
  lead,
  onSave,
  onHide,
  onAsk,
}: {
  r: Result;
  saved: boolean;
  hidden: boolean;
  lead: boolean;
  onSave: () => void;
  onHide: () => void;
  onAsk: () => void;
}) {
  const { me } = useStore();
  const { sp, m, kind, rel, renewal, hits } = r;
  const titleId = `find-r-${sp.id}`;
  // When the visitor searched or chose "Für wen?", the matching interest is the reason; the discipline may join it.
  const reasonHits = hits.length && !hits.some((h) => h.interest === me.discipline) && sp.interests.includes(me.discipline)
    ? [...hits.slice(0, 1), { interest: me.discipline, mark: '' }]
    : hits.slice(0, 2);

  let action: ReactNode;
  if (kind === 'kontakt' && rel) {
    action = (
      <Link to={`/partnerschaften/${rel.p.id}`} className="btn btn-ghost btn-sm find-ask">
        Partnerschaft öffnen
      </Link>
    );
  } else if (kind === 'frueher') {
    action = renewal ? (
      <Link to={`/ki-manager/${renewal.id}`} className="btn btn-ghost btn-sm find-ask">
        Verlängerung vorschlagen
      </Link>
    ) : (
      <button type="button" className="btn btn-ghost btn-sm find-ask" onClick={onAsk}>
        Verlängerung vorschlagen
      </button>
    );
  } else {
    action = (
      <button type="button" className={`btn btn-sm find-ask ${lead ? 'btn-primary' : 'btn-ghost'}`} onClick={onAsk}>
        {kind === 'abgesagt' ? 'Erneut anfragen' : 'Anfrage vorbereiten'}
      </button>
    );
  }

  return (
    <li className="find-row" data-kind={kind} aria-labelledby={titleId}>
      <Avatar initials={sp.initials} tint={sp.tint} size="lg" />
      <div className="find-row-main">
        <div className="find-row-top">
          <h3 className="find-row-name" id={titleId}>
            <Link to={`/sponsoren/${sp.id}`} className="find-row-link">
              {sp.name}
            </Link>
          </h3>
          {rel && kind === 'kontakt' && (
            <Link to={`/partnerschaften/${rel.p.id}`} className="find-row-stage" title="Partnerschaft öffnen">
              <StagePill stage={rel.p.stage} />
            </Link>
          )}
          {rel && kind === 'frueher' && (
            <Link to={`/partnerschaften/${rel.p.id}`} className="tag tag-soft find-row-rel">
              Frühere Partnerschaft (bis {monthYear(rel.p.end)})
            </Link>
          )}
          {rel && kind === 'abgesagt' && (
            <Link to={`/partnerschaften/${rel.p.id}`} className="tag find-row-rel find-row-declined">
              Hat {rel.p.updatedAt.slice(0, 4)} abgesagt
            </Link>
          )}
        </div>
        <p className="find-row-sub">
          {sp.industry} · {sp.town}
        </p>
        <p className="find-row-why">
          <MatchMeter criteria={m.criteria} />
          <span>
            {reasonHits.length ? (
              <>
                Fördert{' '}
                {reasonHits.map((h, i) => (
                  <span key={h.interest}>
                    {i > 0 && ' und '}
                    <Marked text={h.interest} mark={h.mark} />
                  </span>
                ))}
              </>
            ) : (
              topReason(m)
            )}
          </span>
        </p>
        <ul className="tags find-row-tags">
          <li className="tag">{sp.offers.join(', ')}</li>
          <li className="tag num">{chfRange(sp.budget)}</li>
          {sp.open && kind === 'neu' && <li className="tag tag-ok">Offen für Anfragen</li>}
        </ul>
      </div>
      <div className="find-row-actions">
        <button
          type="button"
          className="btn btn-quiet btn-icon find-act"
          aria-pressed={saved}
          aria-label={saved ? `${sp.name} gemerkt` : `${sp.name} merken`}
          title={saved ? 'Gemerkt' : 'Merken'}
          onClick={onSave}
        >
          {saved ? <BookmarkCheck /> : <Bookmark />}
        </button>
        <button
          type="button"
          className="btn btn-quiet btn-icon find-act"
          aria-label={hidden ? `${sp.name} wieder einblenden` : `${sp.name} ausblenden`}
          title={hidden ? 'Wieder einblenden' : 'Ausblenden'}
          onClick={onHide}
        >
          {hidden ? <Eye /> : <EyeOff />}
        </button>
        {action}
      </div>
    </li>
  );
}
