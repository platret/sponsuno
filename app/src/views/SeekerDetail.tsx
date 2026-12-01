// Club / athlete dossier as a firm sees it. Mobbin: Twenty / Attio record pages (header with identity and actions,
// main column with sections, facts sidebar), Upwork freelancer profile (packages with price and what is included).
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronRight, Lock, Send, Target, Users, UserX } from 'lucide-react';
import { useState } from 'react';
import { Avatar, Dialog, Empty, Link, MatchMeter, StagePill, useToast } from '../components/ui';
import { CriteriaList, firmMatch, firmReason, goalLinks, KIND_LABEL, offerItems } from '../components/FirmKit';
import { chf, chfRange, dateShort } from '../lib/format';
import { navigate } from '../lib/router';
import { nowIso, uid, useMyPartnerships, useStore } from '../lib/store';
import type { Partnership, Seeker, Sponsor } from '../data/types';
import '../styles/home.css';
import '../styles/firm.css';
import '../styles/disc.css';

function defaultMessage(s: Seeker, f: Sponsor, packName?: string): string {
  const field = f.interests.includes(s.discipline) ? s.discipline : (s.themes.find((t) => f.interests.includes(t)) ?? 'Vereine');
  return [
    'Guten Tag',
    `Wir sind ${f.name} aus ${f.town} und engagieren uns gerne für ${field} in der Region. Ihr Profil auf Sponsuno hat uns angesprochen.`,
    `Gerne würden wir mehr über ${packName ? `Ihr Paket «${packName}»` : 'eine Zusammenarbeit'} erfahren. Passt Ihnen ein kurzes Gespräch in den nächsten Wochen, gerne auch bei uns in ${f.town}?`,
    `Freundliche Grüsse\n${f.contact.name}\n${f.name}`,
  ].join('\n\n');
}

/** "1’850 Follower" + "Instagram" reads better as a big "1’850" over "Follower Instagram". */
function splitReach(r: { label: string; value: string }): { value: string; label: string } {
  const m = r.value.match(/^((?:rund |ca\. |über )?[\d’'.,]+(?:\s?%)?)\s+(\D.*)$/);
  return m ? { value: m[1], label: `${m[2]} ${r.label}` } : r;
}

/** Keyed by id, so the dialog's draft starts fresh when one dossier links to the next. */
export function SeekerDetail({ id }: { id: string }) {
  return <Dossier key={id} id={id} />;
}

function Dossier({ id }: { id: string }) {
  const { state, dispatch, firm, seeker } = useStore();
  const mine = useMyPartnerships();
  const toast = useToast();
  const s = seeker(id);
  const [dialog, setDialog] = useState(false);
  const inBudget = s?.packages.find((p) => p.priceChf >= firm.budget.min && p.priceChf <= firm.budget.max);
  const [packId, setPackId] = useState(inBudget?.id ?? '');
  const [message, setMessage] = useState(() => (s ? defaultMessage(s, firm, inBudget?.name) : ''));
  // Until the user edits the text, a different package rewrites the suggested message
  const [edited, setEdited] = useState(false);

  if (!s) {
    return (
      <div className="page">
        <Link to="/firma/entdecken" className="back">
          <ArrowLeft /> Vereine entdecken
        </Link>
        <div className="card">
          <Empty icon={<UserX />} title="Profil nicht gefunden">
            <p className="small">Vielleicht wurde es entfernt. Weitere Profile finden Sie unter «Vereine entdecken».</p>
          </Empty>
        </div>
      </div>
    );
  }

  const m = firmMatch(s, firm);
  const saved = state.sponsorSaved.includes(s.id);
  const partner = mine.filter((p) => p.seekerId === s.id && p.stage !== 'abgesagt').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const declined = !partner && mine.some((p) => p.seekerId === s.id && p.stage === 'abgesagt');
  const pack = s.packages.find((p) => p.id === packId);
  // Her goals ("Lernende gewinnen", "Mitarbeitende einbinden") next to what this club offers for them
  const goals = goalLinks(firm, offerItems(s, mine));
  const openDialog = (pid?: string) => {
    if (pid !== undefined && pid !== packId) {
      setPackId(pid);
      if (!edited) setMessage(defaultMessage(s, firm, s.packages.find((p) => p.id === pid)?.name));
    }
    setDialog(true);
  };

  const similar = state.seekers
    .filter((x) => x.id !== s.id)
    .map((x) => ({
      x,
      score:
        (x.discipline === s.discipline ? 3 : 0) +
        (x.kind === s.kind ? 1 : 0) +
        x.themes.filter((t) => s.themes.includes(t)).length +
        (x.region === s.region ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ x }) => ({ x, m: firmMatch(x, firm) }));

  const send = () => {
    const support = s.needs.find((k) => firm.offers.includes(k)) ?? firm.offers[0];
    const p: Partnership = {
      id: uid('p'),
      seekerId: s.id,
      sponsorId: firm.id,
      stage: 'gespraech',
      title: pack?.name ?? `Partnerschaft ${s.name}`,
      support,
      valueChf: pack?.priceChf ?? firm.budget.min,
      start: '2027-01-01',
      end: '2027-12-31',
      nextStep: `Antwort von ${s.name} abwarten`,
      deliverables: (pack?.includes ?? []).map((text, i) => ({
        id: uid('d'),
        text,
        due: `2027-${String(2 + i * 2).padStart(2, '0')}-15`,
        done: false,
      })),
      timeline: [{ id: uid('t'), at: nowIso(), by: 'sponsor', kind: 'nachricht', text: message.trim() }],
      updatedAt: nowIso(),
    };
    dispatch({ type: 'createPartnership', partnership: p });
    setDialog(false);
    toast(`Interesse an ${s.name} gezeigt (Prototyp: nichts wurde gesendet)`);
    navigate(`/firma/partnerschaften/${p.id}`);
  };

  return (
    <div className="page disc-detail">
      <Link to="/firma/entdecken" className="back">
        <ArrowLeft /> Vereine entdecken
      </Link>

      <header className="disc-head">
        <div className="disc-id">
          <Avatar initials={s.initials} tint={s.tint} size="xl" />
          <div>
            <h1>{s.name}</h1>
            <p className="disc-id-sub">{s.tagline}</p>
            <div className="tags">
              <span className="tag tag-dark">{KIND_LABEL[s.kind]}</span>
              <span className="tag">{s.discipline}</span>
              <span className="tag">{s.town}</span>
              {s.themes.map((t) => (
                <span key={t} className="tag tag-soft">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="disc-actions">
          <button
            type="button"
            className="btn btn-ghost"
            aria-pressed={saved}
            onClick={() => {
              dispatch({ type: 'toggleSponsorSaved', seekerId: s.id });
              toast(saved ? 'Nicht mehr gemerkt' : 'Gemerkt');
            }}
          >
            <Bookmark /> {saved ? 'Gemerkt' : 'Merken'}
          </button>
          {partner ? (
            <Link to={`/firma/partnerschaften/${partner.id}`} className="disc-partner link-arrow">
              <StagePill stage={partner.stage} />
              <span>Zur Partnerschaft</span>
              <ArrowRight />
            </Link>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => openDialog()}>
              <Send /> Interesse zeigen
            </button>
          )}
        </div>
      </header>

      <div className="grid-2">
        <div className="stack">
          <section className="card" aria-labelledby="why-title">
            <div className="card-head">
              <h2 id="why-title">Warum es passt</h2>
              <MatchMeter criteria={m.criteria} large />
            </div>
            <div className="card-body" style={{ paddingBlock: '0.25rem' }}>
              <CriteriaList criteria={m.criteria} />
            </div>
            {goals.length > 0 && (
              <ul className="card-foot disc-goals" aria-label="Ihre Ziele">
                {goals.map((g) => (
                  <li key={g.goal}>
                    <Target aria-hidden="true" />
                    <span>
                      <strong>{g.short}:</strong> {g.item.text} {g.item.from === 'paket' ? 'im Paket' : 'im Angebot'} «{g.item.source}»
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card" aria-labelledby="about-title">
            <div className="card-head">
              <h2 id="about-title">Über uns</h2>
            </div>
            <div className="card-body">
              <p className="disc-about">{s.about}</p>
            </div>
          </section>

          <section className="card" aria-labelledby="reach-title">
            <div className="card-head">
              <h2 id="reach-title">Reichweite und Publikum</h2>
            </div>
            <div className="disc-reach-wrap">
              <dl className="disc-reach">
                {s.reach.map((raw) => {
                  const r = splitReach(raw);
                  return (
                    <div key={raw.label}>
                      <dd className="num">{r.value}</dd>
                      <dt>{r.label}</dt>
                    </div>
                  );
                })}
              </dl>
            </div>
            <div className="card-foot disc-audience">
              <Users aria-hidden="true" />
              <p className="small">
                <strong>Publikum:</strong> {s.audience}{' '}
                <span className="muted">Alle Zahlen sind Angaben {s.kind === 'athlet' ? 'der Athletin oder des Athleten' : 'des Vereins'}.</span>
              </p>
            </div>
          </section>

          <section className="card" aria-labelledby="packs-title">
            <div className="card-head">
              <h2 id="packs-title">Leistungspakete</h2>
              <span className="muted small">{s.packages.length === 1 ? '1 Paket' : `${s.packages.length} Pakete`}</span>
            </div>
            <div className="disc-packs" data-single={s.packages.length === 1}>
              {s.packages.map((p) => {
                const free = p.slots - p.taken;
                const fits = p.priceChf >= firm.budget.min && p.priceChf <= firm.budget.max;
                const below = p.priceChf < firm.budget.min;
                return (
                  <article key={p.id} className="disc-pack">
                    <div className="disc-pack-top">
                      <h3>{p.name}</h3>
                      <span className="disc-pack-price num">{chf(p.priceChf)}</span>
                    </div>
                    <p>{p.summary}</p>
                    <ul>
                      {p.includes.map((x) => (
                        <li key={x}>
                          <Check aria-hidden="true" />
                          {x}
                        </li>
                      ))}
                    </ul>
                    <div className="disc-pack-foot">
                      <span className="disc-pack-free">{free > 0 ? `${free} von ${p.slots} frei` : 'Vergeben'}</span>
                      {fits ? (
                        <span className="tag tag-ok">In Ihrem Rahmen</span>
                      ) : (
                        <span className="tag tag-soft">{below ? 'Unter Ihrem Rahmen' : 'Über Ihrem Rahmen'}</span>
                      )}
                    </div>
                    {!partner && free > 0 && (
                      <button type="button" className="btn btn-ghost btn-sm disc-pack-ask" onClick={() => openDialog(p.id)}>
                        <Send /> Dieses Paket anfragen
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="stack">
          <section className="card" aria-labelledby="facts-title">
            <div className="card-head">
              <h2 id="facts-title">Eckdaten</h2>
            </div>
            <div className="card-body disc-contact">
              <dl className="facts">
                <div>
                  <dt>Ort</dt>
                  <dd>{s.town}</dd>
                </div>
                <div>
                  <dt>Region</dt>
                  <dd>{s.region}</dd>
                </div>
                <div>
                  <dt>Sucht</dt>
                  <dd>{s.needs.join(', ')}</dd>
                </div>
                <div>
                  <dt>Budget pro Jahr</dt>
                  <dd className="num">{chfRange(s.budget)}</dd>
                </div>
                <div>
                  <dt>Profil aktualisiert</dt>
                  <dd>{dateShort(s.updatedAt)}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="card" aria-labelledby="contact-title">
            <div className="card-head">
              <h2 id="contact-title">Kontakt</h2>
            </div>
            <div className="card-body disc-contact">
              {partner ? (
                <dl className="facts">
                  <div>
                    <dt>Name</dt>
                    <dd>{s.contact.name}</dd>
                  </div>
                  <div>
                    <dt>Funktion</dt>
                    <dd>{s.contact.role}</dd>
                  </div>
                </dl>
              ) : (
                <p className="disc-contact-lock">
                  <Lock aria-hidden="true" />
                  {declined
                    ? 'Sie haben eine frühere Anfrage abgesagt. Kontaktdaten sehen Sie nach Ihrer nächsten Nachricht.'
                    : 'Kontaktdaten sehen Sie nach Ihrer ersten Nachricht. So bleiben die Daten der Vereine geschützt.'}
                </p>
              )}
            </div>
          </section>

          <section className="card" aria-labelledby="sim-title">
            <div className="card-head">
              <h2 id="sim-title">Ähnliche Profile</h2>
            </div>
            <ul className="rows">
              {similar.map(({ x, m: mm }) => (
                <li key={x.id}>
                  <Link to={`/firma/entdecken/${x.id}`} className="row firm-sugg">
                    <Avatar initials={x.initials} tint={x.tint} size="sm" />
                    <span className="row-main">
                      <span className="row-title">{x.name}</span>
                      <span className="row-sub">{firmReason(mm)}</span>
                    </span>
                    <ChevronRight className="row-chev" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {dialog && (
        <Dialog
          title="Interesse zeigen"
          description="Ihre Nachricht startet ein Gespräch. Verbindlich wird erst eine Vereinbarung."
          onClose={() => setDialog(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setDialog(false)}>
                Abbrechen
              </button>
              <button type="button" className="btn btn-primary" disabled={!message.trim()} onClick={send}>
                <Send /> Nachricht senden
              </button>
            </>
          }
        >
          <div className="disc-dialog-to">
            <Avatar initials={s.initials} tint={s.tint} size="sm" />
            <span className="row-main">
              <span className="row-title">An {s.name}</span>
              <span className="row-sub">{s.tagline}</span>
            </span>
          </div>
          <label className="field">
            <span>Paket</span>
            <select
              className="select"
              value={packId}
              onChange={(e) => {
                setPackId(e.target.value);
                if (!edited) setMessage(defaultMessage(s, firm, s.packages.find((p) => p.id === e.target.value)?.name));
              }}
            >
              <option value="">Noch offen, im Gespräch klären</option>
              {s.packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {chf(p.priceChf)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Nachricht</span>
            <textarea
              className="textarea"
              rows={9}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setEdited(true);
              }}
            />
          </label>
          <p className="disc-dialog-facts">
            <span>
              Wird als Partnerschaft <strong>Im Gespräch</strong> angelegt, mit{' '}
              <strong className="num">{chf(pack?.priceChf ?? firm.budget.min)}</strong> unter «Im Gespräch» in Ihrem Budget 2027.
            </span>
          </p>
        </Dialog>
      )}
    </div>
  );
}
