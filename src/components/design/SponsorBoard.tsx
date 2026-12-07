import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motionEnabled } from '../../lib/motion';
import athlete from '../../assets/photos/audience-athlete-480w.avif';
import wordmark from '../../assets/wordmark-dark.svg';
import '../../styles/sections/board.css';

/**
 * The Sponsuno app as a sponsor sees it (option 4, after the framework of Construct's «Rota»: the hero is the product,
 * a dashboard that runs by itself on one clock). Everything in it is fictional and labelled «Beispieldaten» above it:
 * a bike shop in the Zürcher Oberland with its season budget, four projects checked against the four real criteria
 * (Region, Unterstützung, Branche, Budget), the week's tasks the AI manager prepared, and the partners' events.
 *
 * One clock (a beat every 900 ms, only on screen, not in a hidden tab, not when paused): every change hangs on it. The
 * match grid fills cell by cell, a row gets its score when it is complete; the checklist ticks every other beat and a
 * full card goes to the back; the event pill moves a day every third beat. Reduced motion: the finished still state.
 * Sized in em with the board's font-size at 1cqi (the stage is the container), recomposed on phones.
 */

const BEAT_MS = 900;
const CRIT = ['Region', 'Unterstützung', 'Branche', 'Budget'];
// 2 passt, 1 teilweise, 0 passt nicht
const ROWS: { name: string; sub: string; lv: number[] }[] = [
  { name: 'Theaterverein', sub: 'Material und Beitrag', lv: [2, 2, 2, 2] },
  { name: 'Mountainbikerin', sub: 'Ausrüstung, Startgelder', lv: [2, 2, 2, 2] },
  { name: 'Junioren Fussball', sub: 'Trikots, Trainingslager', lv: [2, 1, 2, 2] },
  { name: 'Musikgesellschaft', sub: 'Instrumente', lv: [2, 2, 0, 1] },
];
const CELLS = ROWS.length * CRIT.length;
const CYCLE = CELLS + 7; // fill, then hold a few beats
const LISTS: { title: string; items: [string, string][] }[] = [
  { title: 'Diese Woche', items: [['Anfrage an den Theaterverein', 'Entwurf vom KI-Manager'], ['Logo für die Trikots senden', 'Junioren Fussball · bis Freitag'], ['Fotos vom Rennen teilen', 'Mountainbikerin · nach dem Rennen'], ['Beitrag überweisen', 'Musikgesellschaft · Ende Monat']] },
  { title: 'Vor der Saison', items: [['Ziele festhalten', 'Mit allen Partnern'], ['Gegenleistungen bestätigen', 'Theaterverein'], ['Termine eintragen', 'Heimspiele und Auftritte'], ['Budget prüfen', 'Saison 2027']] },
  { title: 'Nach dem Anlass', items: [['Danke sagen', 'Nachricht vorbereitet'], ['Fotos sichten', 'Für Ihre Kanäle'], ['Wirkung festhalten', 'Kurzbericht'], ['Nächsten Termin planen', 'Mit dem Verein']] },
];
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const EVENTS = ['Heimspiel Junioren', 'Premiere Theater', 'Rennen Mountainbike'];
const TABS = ['Übersicht', 'Vorschläge', 'Anfragen', 'Partnerschaften', 'Saison'];

function useBeat(paused: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(0);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || !motionEnabled()) return;
    setStill(false);
    let seen = false;
    let t = 0;
    const tick = () => { setBeat((b) => b + 1); t = window.setTimeout(tick, BEAT_MS); };
    const sync = () => {
      window.clearTimeout(t);
      if (seen && !document.hidden && !paused) t = window.setTimeout(tick, BEAT_MS);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); window.clearTimeout(t); document.removeEventListener('visibilitychange', sync); };
  }, [paused]);
  return { ref, beat, still };
}

const Check = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 8.4l2.3 2.2 4.7-4.9" /></svg>;
const Chev = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 6.5L8 9l2.5-2.5" /></svg>;

export function SponsorBoard({ label, pauseLabel }: { label: string; pauseLabel: string }) {
  const [paused, setPaused] = useState(false);
  const { ref, beat, still } = useBeat(paused);

  // match grid: cells revealed one per beat, row by row
  const phase = still ? CYCLE - 1 : (beat + 6) % CYCLE;
  const shown = Math.min(CELLS, phase);
  const rowDone = (r: number) => shown >= (r + 1) * CRIT.length;
  const checking = shown < CELLS ? Math.floor(shown / CRIT.length) : -1;
  const score = (r: number) => ROWS[r].lv.filter((v) => v === 2).length;
  const found = ROWS.filter((_, r) => rowDone(r) && score(r) >= 3).length;

  // checklist: one tick every other beat; a full card goes to the back
  const step = still ? 3 : Math.floor(beat / 2);
  const per = LISTS[0].items.length + 1; // ticks plus one beat to show it full
  const cyc = Math.floor(step / per);
  const ticked = still ? 3 : Math.min(LISTS[0].items.length, step % per);

  const day = still ? 5 : (Math.floor(beat / 3) + 3) % 7;
  const event = EVENTS[still ? 0 : Math.floor(beat / 21) % EVENTS.length];
  const planned = 62 + (still ? 0 : (Math.floor(beat / 4) % 3));

  return (
    <div className="bd-stage" ref={ref}>
      <div className="bd-label">
        <span>{label}</span>
        {!still && (
          <button type="button" className="bd-pause" aria-label={pauseLabel} aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">{paused ? <path className="is-play" d="M5.5 4v8l6-4z" /> : <path d="M6 4.5v7M10 4.5v7" />}</svg>
          </button>
        )}
      </div>
      <div className="bd" role="img" aria-label={`Sponsuno, Ansicht für Sponsoren (${label}): vier Projekte aus der Region werden mit Ihren Kriterien verglichen, dazu die Aufgaben der Woche und die Anlässe Ihrer Partner.`}>
        <div className="bd-top" aria-hidden="true">
          <img className="bd-logo" src={wordmark} alt="" width={120} height={15} />
          <span className="bd-tabs">{TABS.map((t, i) => <span key={t} className={i === 0 ? 'on' : undefined}>{t}</span>)}</span>
          <span className="bd-tools">
            <i><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.2" /><path d="M10.2 10.2L13 13" /></svg></i>
            <i className="dot"><svg viewBox="0 0 16 16"><path d="M5 11V7.5a3 3 0 0 1 6 0V11l1 1H4zM7 13.2h2" /></svg></i>
            <b>VW</b>
          </span>
        </div>
        <div className="bd-ov" aria-hidden="true">
          <p>Übersicht</p>
          <span className="bd-chip">Saison 2027</span>
          <span className="bd-scope">Velogeschäft · Zürcher Oberland<Chev /></span>
        </div>

        <div className="bd-grid" aria-hidden="true">
          <div className="bd-cd bd-st glow">
            <img className="bd-st-img" src={athlete} alt="" width={480} height={360} decoding="async" />
            <span className="bd-st-chip">{planned}% verplant</span>
            <span className="bd-st-l">Budget Saison</span>
            <span className="bd-st-n">CHF 12 000</span>
          </div>
          <div className="bd-cd bd-st">
            <span className="bd-st-chip">heute</span>
            <span className="bd-st-ic"><svg viewBox="0 0 16 16"><path d="M8 2.5l1.6 3.4 3.7.5-2.7 2.6.7 3.7L8 11l-3.3 1.7.7-3.7L2.7 6.4l3.7-.5z" /></svg></span>
            <span className="bd-st-l">Neue Vorschläge</span>
            <span className="bd-st-n">{2 + found}</span>
            <span className="bd-dash"><i /><i /><i /></span>
          </div>
          <div className="bd-cd bd-st">
            <span className="bd-st-chip">Antwort fällig</span>
            <span className="bd-st-ic"><svg viewBox="0 0 16 16"><path d="M2.5 4.5h11v7h-11zM2.5 4.5L8 8.5l5.5-4" /></svg></span>
            <span className="bd-st-l">Offene Anfragen</span>
            <span className="bd-st-n">{Math.max(0, 3 - Math.min(ticked, 3))}</span>
            <span className="bd-dash"><i /><i /><i /></span>
          </div>

          <div className="bd-cd bd-match">
            <div className="bd-cd-h">
              <b>Passende Projekte</b>
              <span className="bd-sel">Zürcher Oberland<Chev /></span>
            </div>
            <div className="bd-mx">
              <span />
              {CRIT.map((c) => <span key={c} className="bd-mx-c">{c}</span>)}
              <span className="bd-mx-c">Passt</span>
              {ROWS.map((row, r) => (
                <div key={row.name} className={`bd-mx-r${checking === r ? ' is-checking' : ''}`}>
                  <span className="bd-mx-n"><b>{row.name}</b><small>{row.sub}</small></span>
                  {row.lv.map((v, c) => {
                    const on = r * CRIT.length + c < shown;
                    return <i key={c} className={`bd-cell${on ? ` l${v}` : ''}${on && r * CRIT.length + c === shown - 1 ? ' is-new' : ''}`} />;
                  })}
                  <span className={`bd-score${rowDone(r) ? ' on' : ''}${score(r) === 4 ? ' full' : ''}`}>{rowDone(r) ? `${score(r)}/4` : '…'}</span>
                </div>
              ))}
            </div>
            <div className="bd-key">
              <span><i className="l2" />passt</span><span><i className="l1" />teilweise</span><span><i />nicht</span>
            </div>
          </div>

          <div className="bd-cd bd-side">
            <div className="bd-fill-h"><b>Budget verplant</b><span>{planned}%</span></div>
            <div className="bd-fill-bar">
              <span className="s0"><b>Beiträge</b><i /></span>
              <span className="s1"><b>Material</b><i /></span>
              <span className="s2"><b>frei</b><i /></span>
            </div>
            <div className="bd-stk">
              {[cyc - 1, cyc, cyc + 1, cyc + 2].map((k) => {
                const slot = k - cyc;
                const list = LISTS[((k % LISTS.length) + LISTS.length) % LISTS.length];
                const front = slot === 0;
                const n = front ? ticked : slot < 0 ? list.items.length : 0;
                return (
                  <div key={k} className={`bd-sc s${slot < 0 ? 'x' : slot}`}>
                    <div className="bd-sc-h"><b>{list.title}</b><span>{n}/{list.items.length}</span></div>
                    <ul>
                      {list.items.map(([t, s], i) => (
                        <li key={t}>
                          <span><b>{t}</b><small>{s}</small></span>
                          <i className={i < n ? 'bd-ck on' : 'bd-ck'}><Check /></i>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bd-cd bd-tl">
            <div className="bd-cd-h">
              <b>Anlässe Ihrer Partner</b>
              <span className="bd-sel">Diese Woche<Chev /></span>
            </div>
            <div className="bd-tl-days">{DAYS.map((d, i) => <span key={d} className={i === day ? 'on' : undefined}>{d}</span>)}</div>
            <div className="bd-tl-lane">
              <span className="bd-tl-line" />
              <div className="bd-ev" style={{ '--c': day } as CSSProperties}>
                <span className="bd-ev-p">{event}<em>+2</em></span>
              </div>
            </div>
          </div>

          <div className="bd-cd bd-part">
            <div className="bd-cd-h"><b>Partnerschaften</b><span className="bd-pill">aktiv</span></div>
            <div className="bd-part-b">
              <div><span className="bd-part-n">3</span><small>Sport und Kultur</small></div>
              <span className="bd-bars"><i style={{ height: '100%' }} /><i style={{ height: '72%' }} /><i style={{ height: '48%' }} /><i style={{ height: '30%' }} /></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
