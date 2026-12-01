// A firm seen from the club: who they are, why they fit (four criteria in plain words), what to ask for.
// Mobbin: Twenty / Attio record page (header with actions, main column + facts sidebar), Pipedrive (contact card,
// related records), Upwork client card (budget, response time, history before you write).
import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Building2, Check, Lock, Minus, X } from 'lucide-react';
import { Avatar, Empty, Link, MatchMeter, StagePill, useToast } from '../components/ui';
import { CUSTOM_PACKAGE, RequestDialog, fittingPackages, isFull, latestPartnership, relationOf } from '../components/RequestDialog';
import { chf, chfRange, monthYear, num } from '../lib/format';
import { matchOf, matchesForSeeker, topReason } from '../lib/match';
import { useStore } from '../lib/store';
import type { CriterionState, SeekerKind } from '../data/types';
import '../styles/spd.css';

const SUPPORTS: Record<SeekerKind, string> = { verein: 'Vereine', athlet: 'Athleten', kultur: 'Kultur' };
const STATE_TEXT: Record<CriterionState, string> = { match: 'erfüllt', partial: 'teilweise erfüllt', miss: 'nicht erfüllt' };

function StateIcon({ s }: { s: CriterionState }) {
  return (
    <span className="spd-state" data-s={s} aria-hidden="true">
      {s === 'match' ? <Check /> : s === 'partial' ? <Minus /> : <X />}
    </span>
  );
}

export function SponsorDetail({ id }: { id?: string }) {
  const { state, dispatch, me, sponsor } = useStore();
  const toast = useToast();
  const [asking, setAsking] = useState<{ packageId?: string } | null>(null);
  const closeDialog = useCallback(() => setAsking(null), []);
  const sp = id ? sponsor(id) : undefined;

  const similar = useMemo(
    () => (sp ? matchesForSeeker(me, state.sponsors)
            .filter((m) => m.sponsorId !== sp.id && !state.hidden.includes(m.sponsorId) && !latestPartnership(state.partnerships, me.id, m.sponsorId)?.open)
            .slice(0, 3) : []),
    [me, sp, state.sponsors, state.hidden, state.partnerships],
  );

  if (!sp) {
    return (
      <div className="page spd">
        <Link to="/sponsoren" className="back">
          <ArrowLeft /> Sponsoren finden
        </Link>
        <div className="card">
          <Empty icon={<Building2 />} title="Diese Firma gibt es nicht mehr">
            <p className="small">Vielleicht hat sie ihr Profil entfernt, oder der Link ist unvollständig.</p>
            <Link to="/sponsoren" className="btn btn-ghost spd-empty-btn">
              Zur Liste der Firmen
            </Link>
          </Empty>
        </div>
      </div>
    );
  }

  const m = matchOf(me, sp);
  const saved = state.saved.includes(sp.id);
  const { rel, kind, renewal } = relationOf(state.partnerships, state.drafts, me.id, sp.id);
  const fits = fittingPackages(me, sp);
  const shownPkgs = fits.length ? fits : me.packages.filter((k) => k.priceChf <= sp.budget.max).slice(0, 2);

  function toggleSave() {
    dispatch({ type: 'toggleSaved', sponsorId: sp!.id });
    toast(saved ? `${sp!.name} nicht mehr gemerkt.` : `${sp!.name} gemerkt.`);
  }

  return (
    <div className="page spd">
      <Link to="/sponsoren" className="back">
        <ArrowLeft /> Sponsoren finden
      </Link>

      <header className="spd-head">
        <Avatar initials={sp.initials} tint={sp.tint} size="xl" />
        <div className="spd-head-main">
          <h1>{sp.name}</h1>
          <p className="spd-head-sub">
            {sp.industry} · {sp.town} · {sp.employees}
          </p>
          <ul className="tags spd-head-tags">
            {sp.offers.map((o) => (
              <li key={o} className="tag">
                {o}
              </li>
            ))}
            {sp.open ? <li className="tag tag-ok">Offen für Anfragen</li> : <li className="tag tag-soft">Zurzeit keine neuen Partnerschaften</li>}
          </ul>
        </div>
        <div className="spd-head-actions">
          <button type="button" className="btn btn-ghost spd-save" aria-pressed={saved} onClick={toggleSave}>
            {saved ? <BookmarkCheck /> : <Bookmark />} {saved ? 'Gemerkt' : 'Merken'}
          </button>
          {rel?.open ? (
            <Link to={`/partnerschaften/${rel.p.id}`} className="btn btn-primary">
              Partnerschaft öffnen <ArrowRight />
            </Link>
          ) : kind === 'frueher' && renewal ? (
            <Link to={`/ki-manager/${renewal.id}`} className="btn btn-primary">
              Verlängerung vorschlagen
            </Link>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setAsking({})}>
              {kind === 'frueher' ? 'Verlängerung vorschlagen' : kind === 'abgesagt' ? 'Erneut anfragen' : 'Anfrage vorbereiten'}
            </button>
          )}
        </div>
        {rel && (
          <p className="spd-head-rel">
            {kind === 'kontakt' ? (
              <StagePill stage={rel.p.stage} />
            ) : kind === 'frueher' ? (
              <span className="tag tag-soft">Frühere Partnerschaft (bis {monthYear(rel.p.end)})</span>
            ) : (
              <span className="tag spd-declined">Hat {rel.p.updatedAt.slice(0, 4)} abgesagt</span>
            )}
            <span>
              {rel.p.title}
              {kind !== 'frueher' && <> · {rel.p.nextStep}</>}
            </span>
            {!rel.open && (
              <Link to={`/partnerschaften/${rel.p.id}`} className="link-arrow">
                Ansehen <ArrowRight />
              </Link>
            )}
          </p>
        )}
      </header>

      <div className="grid-2 spd-grid">
        <div className="stack">
          <section className="card card-pad spd-about" aria-labelledby="spd-about">
            <h2 id="spd-about">Über die Firma</h2>
            <p className="spd-lead">{sp.about}</p>
            <div className="spd-two">
              <div>
                <h3 className="label">Was die Firma sucht</h3>
                <ul className="spd-goals">
                  {sp.goals.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="label">Interessen</h3>
                <ul className="tags">
                  {sp.interests.map((i) => (
                    <li key={i} className={`tag${i === me.discipline || me.themes.includes(i) ? ' tag-dark' : ' tag-soft'}`}>
                      {i}
                    </li>
                  ))}
                </ul>
                <p className="xs muted spd-hint">Dunkel: gemeinsam mit Ihrem Profil.</p>
              </div>
            </div>
          </section>

          <section className="card" aria-labelledby="spd-fit">
            <div className="card-head spd-fit-head">
              <h2 id="spd-fit">Warum es passt</h2>
              <MatchMeter criteria={m.criteria} large />
            </div>
            <ul className="spd-criteria">
              {m.criteria.map((c) => (
                <li key={c.key} data-s={c.state}>
                  <StateIcon s={c.state} />
                  <div>
                    <h3>
                      {c.label} <span className="sr-only">{STATE_TEXT[c.state]}</span>
                    </h3>
                    <p>{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="card-foot xs muted">Diese vier Kriterien bestimmen die Reihenfolge in «Sponsoren finden». Kein Platz ist gekauft.</p>
          </section>

          <section className="card" aria-labelledby="spd-pkgs">
            <div className="card-head spd-pkgs-head">
              <h2 id="spd-pkgs">Ihre passenden Pakete</h2>
              <span className="small muted">Budget der Firma {chfRange(sp.budget)}</span>
            </div>
            {shownPkgs.length === 0 ? (
              <div className="card-body spd-nopkg">
                <p className="small">Keines Ihrer Pakete liegt im Budget dieser Firma. Ein eigener Vorschlag mit einem kleineren Betrag kann trotzdem passen.</p>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsking({ packageId: CUSTOM_PACKAGE })} disabled={rel?.open}>
                  Eigenen Vorschlag machen
                </button>
              </div>
            ) : (
              <ul className="rows">
                {shownPkgs.map((k) => {
                  const full = isFull(k);
                  return (
                    <li key={k.id} className="spd-pkg">
                      <div className="spd-pkg-main">
                        <h3>{k.name}</h3>
                        <p className="small muted">{k.summary}</p>
                        <p className="xs muted spd-pkg-incl">{k.includes.join(' · ')}</p>
                      </div>
                      <div className="spd-pkg-end">
                        <span className="spd-pkg-price num">{chf(k.priceChf)}</span>
                        <span className="xs muted">{k.slots - k.taken} von {k.slots} frei</span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={full || rel?.open}
                          onClick={() => setAsking({ packageId: k.id })}
                          aria-label={`Mit Paket ${k.name} anfragen`}
                        >
                          Damit anfragen
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {!fits.length && shownPkgs.length > 0 && <p className="card-foot xs muted">Diese Pakete liegen am unteren Rand des Budgets der Firma.</p>}
            {rel?.open && <p className="card-foot xs muted">Sie haben mit {sp.name} schon eine laufende Partnerschaft.</p>}
          </section>
        </div>

        <aside className="stack">
          <section className="card card-pad" aria-labelledby="spd-facts">
            <h2 id="spd-facts" className="spd-side-title">
              Auf einen Blick
            </h2>
            <dl className="facts">
              <div>
                <dt>Budget pro Partnerschaft</dt>
                <dd className="num">{chfRange(sp.budget)}</dd>
              </div>
              <div>
                <dt>Jahresbudget</dt>
                <dd className="num">{chf(sp.yearlyBudget)}</dd>
              </div>
              <div>
                <dt>Unterstützt</dt>
                <dd>{sp.supports.map((s) => SUPPORTS[s]).join(', ')}</dd>
              </div>
              <div>
                <dt>Antwortzeit</dt>
                <dd>{sp.responseTime.replace(/^antwortet /, '')}</dd>
              </div>
              <div>
                <dt>Aktive Partnerschaften auf Sponsuno</dt>
                <dd className="num">{num(sp.activeCount)}</dd>
              </div>
              <div>
                <dt>Region</dt>
                <dd>{sp.region}</dd>
              </div>
            </dl>
          </section>

          <section className="card card-pad spd-contact" aria-labelledby="spd-contact">
            <h2 id="spd-contact" className="spd-side-title">
              Ansprechperson
            </h2>
            <div className="spd-person">
              <Avatar
                initials={sp.contact.name
                  .replace(/^Dr\.\s*/, '')
                  .split(' ')
                  .map((x) => x[0])
                  .join('')
                  .slice(0, 2)}
                tint="oat"
              />
              <div>
                <p className="strong">{sp.contact.name}</p>
                <p className="small muted">{sp.contact.role}</p>
              </div>
            </div>
            <p className="spd-lock xs">
              <Lock aria-hidden="true" /> Kontaktdaten sehen Sie, sobald die Firma antwortet.
            </p>
          </section>

          {similar.length > 0 && (
            <section className="card" aria-labelledby="spd-similar">
              <div className="card-head">
                <h2 id="spd-similar">Ähnliche Firmen</h2>
              </div>
              <ul className="rows">
                {similar.map((x) => {
                  const o = sponsor(x.sponsorId)!;
                  return (
                    <li key={o.id}>
                      <Link to={`/sponsoren/${o.id}`} className="row spd-sim">
                        <Avatar initials={o.initials} tint={o.tint} size="sm" />
                        <span className="row-main">
                          <span className="row-title">{o.name}</span>
                          <span className="row-sub">{topReason(x)}</span>
                        </span>
                        <MatchMeter criteria={x.criteria} hideLabel />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {asking && <RequestDialog sponsorId={sp.id} packageId={asking.packageId} onClose={closeDialog} />}
    </div>
  );
}
