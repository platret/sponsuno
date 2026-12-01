// Vereine entdecken (firm side). Mobbin: Jira / Upwork (a row of filter chips that open small menus, search, sort,
// result count), Faire (calm card grid with a save toggle per card). Filters live in the URL so a view can be shared.
import { Bookmark, Check, ChevronDown, Search, SearchX, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Avatar, Empty, Link, MatchMeter, StagePill, useMenu } from '../components/ui';
import { EXPERIENCES, firmMatch, firmReason, offerItems } from '../components/FirmKit';
import { chf, chfRange } from '../lib/format';
import { setQuery, useQuery } from '../lib/router';
import { useMyPartnerships, useStore } from '../lib/store';
import type { Match, Seeker, SeekerKind } from '../data/types';
import '../styles/disc.css';

type Opt = { value: string; label: string };

const SORTS: Opt[] = [
  { value: 'match', label: 'Beste Übereinstimmung' },
  { value: 'neu', label: 'Zuletzt aktualisiert' },
  { value: 'budget', label: 'Kleinster Einstieg zuerst' },
  { value: 'name', label: 'Name A–Z' },
];

function FilterChip({ label, value, options, onChange }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void }) {
  const menu = useMenu();
  const current = options.find((o) => o.value === value);
  return (
    <div className="disc-chip" ref={menu.ref}>
      <button
        type="button"
        className="chip"
        data-active={!!current}
        aria-haspopup="true"
        aria-expanded={menu.open}
        onClick={() => menu.setOpen(!menu.open)}
      >
        {current ? `${label}: ${current.label}` : label}
        <ChevronDown aria-hidden="true" />
      </button>
      {menu.open && (
        <div className="menu disc-menu" role="menu" aria-label={label}>
          <button
            type="button"
            role="menuitemradio"
            aria-checked={!current}
            onClick={() => {
              onChange('');
              menu.setOpen(false);
            }}
          >
            Alle
            {!current && <Check className="check-mark" />}
          </button>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="menuitemradio"
              aria-checked={o.value === value}
              onClick={() => {
                onChange(o.value);
                menu.setOpen(false);
              }}
            >
              {o.label}
              {o.value === value && <Check className="check-mark" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** "Wer": the three groups in the words a firm uses. */
const WHO: { value: SeekerKind; label: string }[] = [
  { value: 'verein', label: 'Sportverein' },
  { value: 'athlet', label: 'Athlet·in' },
  { value: 'kultur', label: 'Kulturverein' },
];

/** The cheapest way in: the smallest package or the lower end of the budget. */
const entry = (s: Seeker) => Math.min(s.budget.min, ...s.packages.map((p) => p.priceChf));

export function Discover() {
  const { state, dispatch, firm } = useStore();
  const mine = useMyPartnerships();
  const query = useQuery();
  const q = query.get('q') ?? '';
  const art = query.get('art') ?? '';
  const feld = query.get('feld') ?? '';
  const region = query.get('region') ?? '';
  const budget = query.get('budget') ?? '';
  const saved = query.get('gemerkt') === '1';
  const erleben = query.get('erleben') ?? '';
  const ohnePartner = query.get('ohne') === '1';
  const sort = query.get('sort') ?? 'match';
  const [text, setText] = useState(q);
  // The top bar search changes ?q= while this page is open
  useEffect(() => {
    setText((t) => (t.trim() === q ? t : q));
  }, [q]);

  const partnerOf = new Map(mine.filter((p) => p.stage !== 'abgesagt').map((p) => [p.seekerId, p]));
  // Any earlier contact (a request, a talk, a partnership, also a declined one) counts as "schon in Kontakt"
  const contacted = new Set(mine.map((p) => p.seekerId));

  const disciplines = [...new Set(state.seekers.map((s) => s.discipline))].sort((a, b) => a.localeCompare(b, 'de'));
  const regions = [...new Set(state.seekers.map((s) => s.region))].sort((a, b) => a.localeCompare(b, 'de'));

  const all: { s: Seeker; m: Match; offers: string[] }[] = state.seekers.map((s) => ({
    s,
    m: firmMatch(s, firm),
    // What the club offers in return: package items plus what it offered this firm in a request
    offers: offerItems(s, mine).map((o) => o.text),
  }));
  const exp = EXPERIENCES.filter((e) => all.some(({ offers }) => offers.some((o) => e.re.test(o))));
  const expActive = EXPERIENCES.find((e) => e.value === erleben);
  const needle = q.trim().toLowerCase();
  const results = all
    .filter(({ s }) => !art || s.kind === art)
    .filter(({ s }) => !feld || s.discipline === feld)
    // "In Ihrer Nähe" means the firm's own region only
    .filter(({ s }) => !region || (region === 'nah' ? s.region === firm.region : s.region === region))
    .filter(({ offers }) => !expActive || offers.some((o) => expActive.re.test(o)))
    .filter(({ s }) => !ohnePartner || !contacted.has(s.id))
    .filter(({ s, m }) => {
      if (!budget) return true;
      if (budget === 'rahmen') return m.criteria.find((c) => c.key === 'budget')!.state === 'match';
      if (budget === 'klein') return entry(s) <= 2000;
      return s.budget.max >= 8000;
    })
    .filter(({ s }) => !saved || state.sponsorSaved.includes(s.id))
    .filter(({ s, offers }) =>
      !needle
        ? true
        : [s.name, s.discipline, s.town, s.region, s.tagline, ...s.themes, ...s.packages.map((p) => p.name), ...offers].some((x) =>
            x.toLowerCase().includes(needle),
          ),
    )
    .sort((a, b) => {
      // New contacts first: profiles the firm already knows move to the end ("Schon in Kontakt")
      const known = Number(contacted.has(a.s.id)) - Number(contacted.has(b.s.id));
      if (known) return known;
      if (sort === 'neu') return b.s.updatedAt.localeCompare(a.s.updatedAt);
      if (sort === 'budget') return entry(a.s) - entry(b.s);
      if (sort === 'name') return a.s.name.localeCompare(b.s.name, 'de');
      return b.m.sortValue - a.m.sortValue || a.s.name.localeCompare(b.s.name, 'de');
    });

  const fresh = results.filter(({ s }) => !contacted.has(s.id));
  const known = results.filter(({ s }) => contacted.has(s.id));

  const filtered = !!(q || art || feld || region || budget || saved || erleben || ohnePartner);
  const reset = () => {
    setText('');
    setQuery({ q: null, art: null, feld: null, region: null, budget: null, gemerkt: null, erleben: null, ohne: null });
  };

  const card = ({ s, m, offers }: { s: Seeker; m: Match; offers: string[] }) => {
    // Why a search or the experience filter found this profile, when it was an item it offers
    const hit = (needle && offers.find((o) => o.toLowerCase().includes(needle))) || (expActive && offers.find((o) => expActive.re.test(o)));
    const isSaved = state.sponsorSaved.includes(s.id);
    const partner = partnerOf.get(s.id);
    const reach = s.reach[s.reach.length > 1 ? 1 : 0];
    return (
      <li key={s.id} className="card disc-card">
        <div className="disc-card-top">
          <Avatar initials={s.initials} tint={s.tint} size="lg" />
          <div className="disc-card-id">
            <h2 className="disc-card-name">
              <Link to={`/firma/entdecken/${s.id}`} className="disc-card-link">
                {s.name}
              </Link>
            </h2>
            <p className="disc-card-tagline">{s.tagline}</p>
            <p className="disc-card-town">{s.town.startsWith(s.region) ? s.town : `${s.town} · ${s.region}`}</p>
          </div>
          <button
            type="button"
            className="btn btn-quiet btn-icon btn-sm disc-save"
            aria-pressed={isSaved}
            aria-label={isSaved ? `${s.name} nicht mehr merken` : `${s.name} merken`}
            title={isSaved ? 'Gemerkt' : 'Merken'}
            onClick={() => dispatch({ type: 'toggleSponsorSaved', seekerId: s.id })}
          >
            <Bookmark />
          </button>
        </div>
        <div className="disc-card-match">
          <div className="disc-card-meter">
            <MatchMeter criteria={m.criteria} />
            {partner && (
              <span className="disc-card-partner">
                <span className="sr-only">Partnerschaft: </span>
                <StagePill stage={partner.stage} />
              </span>
            )}
          </div>
          <p>{firmReason(m)}</p>
          {hit && (
            <p className="disc-card-hit">
              <Check aria-hidden="true" /> Bietet: {hit}
            </p>
          )}
        </div>
        <div className="disc-card-foot">
          <div className="tags">
            {reach && (
              <span className="tag tag-soft">
                {reach.value} {reach.label}
              </span>
            )}
            <span className="tag">Sucht {chfRange(s.budget)}</span>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="page disc">
      <div className="page-head">
        <div>
          <h1>Vereine entdecken</h1>
          <p>Vereine, Athletinnen und Athleten aus der Region, geprüft an Ihren vier Kriterien: Region, Art der Hilfe, Interessen und Budget.</p>
        </div>
      </div>

      <div className="disc-bar">
        <form
          className="disc-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery({ q: text.trim() || null });
          }}
        >
          <Search aria-hidden="true" />
          <input
            className="input"
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setQuery({ q: e.target.value.trim() || null });
            }}
            placeholder="Name, Sportart, Ort oder Leistung"
            aria-label="Profile durchsuchen"
          />
        </form>
        <label className="disc-sort">
          <span className="sr-only">Sortieren</span>
          <select className="select" value={sort} onChange={(e) => setQuery({ sort: e.target.value === 'match' ? null : e.target.value })}>
            {SORTS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="chips disc-chips" role="group" aria-label="Filter">
        <FilterChip label="Wer" value={art} options={WHO} onChange={(v) => setQuery({ art: v || null })} />
        <FilterChip label="Sportart / Bereich" value={feld} options={disciplines.map((d) => ({ value: d, label: d }))} onChange={(v) => setQuery({ feld: v || null })} />
        <FilterChip
          label="Region"
          value={region}
          options={[{ value: 'nah', label: `In Ihrer Nähe (${firm.region})` }, ...regions.filter((r) => r !== firm.region).map((r) => ({ value: r, label: r }))]}
          onChange={(v) => setQuery({ region: v || null })}
        />
        <FilterChip
          label="Budget"
          value={budget}
          options={[
            { value: 'rahmen', label: `Passt zu Ihrem Rahmen (${chfRange(firm.budget)})` },
            { value: 'klein', label: `Einstieg bis ${chf(2000)}` },
            { value: 'gross', label: `Grössere Partnerschaften (bis ${chf(8000)} und mehr)` },
          ]}
          onChange={(v) => setQuery({ budget: v || null })}
        />
        <FilterChip
          label="Was Ihre Leute erleben"
          value={erleben}
          options={exp.map((e) => ({ value: e.value, label: e.label }))}
          onChange={(v) => setQuery({ erleben: v || null })}
        />
        <button type="button" className="chip" aria-pressed={ohnePartner} onClick={() => setQuery({ ohne: ohnePartner ? null : '1' })}>
          Ohne bestehende Partner
        </button>
        <button type="button" className="chip" aria-pressed={saved} onClick={() => setQuery({ gemerkt: saved ? null : '1' })}>
          <Bookmark aria-hidden="true" /> Gemerkt
          <span className="disc-chip-count num">{state.sponsorSaved.length}</span>
        </button>
        {filtered && (
          <button type="button" className="btn btn-quiet btn-sm disc-reset" onClick={reset}>
            <X /> Zurücksetzen
          </button>
        )}
      </div>

      <p className="disc-count muted small" aria-live="polite">
        {results.length === 1 ? '1 Profil' : `${results.length} Profile`}
        {sort === 'match' && results.length > 1 ? ', die passendsten zuerst' : ''}
        {known.length > 0 && fresh.length > 0 ? `. ${known.length} davon schon in Kontakt, am Ende der Liste.` : ''}
      </p>

      {results.length === 0 ? (
        <div className="card">
          <Empty icon={<SearchX />} title="Keine Profile gefunden">
            <p className="small">Versuchen Sie einen anderen Suchbegriff oder weniger Filter.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
              Filter zurücksetzen
            </button>
          </Empty>
        </div>
      ) : (
        <>
          {fresh.length > 0 && <ul className="disc-grid">{fresh.map(card)}</ul>}
          {known.length > 0 && (
            <section className="disc-known" aria-labelledby="disc-known-title">
              <h2 id="disc-known-title" className="label">
                Schon in Kontakt
              </h2>
              <ul className="disc-grid">{known.map(card)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
