import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { hero, heroBoard, type Fit } from '../content';
import { motionEnabled } from '../lib/motion';

const { firms, criteria } = heroBoard;
/** The firms in the order the board checks them: from the bottom of the list up, so the match comes last. */
const SCAN = [3, 4, 1, 2, 0];
const DONE = SCAN.length;
const BEAT = 1700; // ms per firm: four ticks and a short rest (one visible change every 1.6 to 2.5 s)
const HOLD = 5200; // the settled match stays this long before the next round
const ROUNDS = 2; // then the board holds the settled state for good

const score = (fit: Fit[]) => fit.filter((f) => f === 'yes').length;

/**
 * The hero's match board («Anpfiff», 2026-12-07): the planned product at full size on Hafer, running by itself on
 * example data. It checks five firms from the seeker's region one per beat (the four criteria tick in the match card),
 * then settles on the firm that fits in all four. The server render and reduced motion show the settled state, so
 * nothing is hidden without JS. It runs only while on screen and stops after two rounds. The pause toggle (WCAG 2.2.2,
 * outside the figure) belongs to the hero: it stops the board and the «Punkte» field behind it, and stays while either
 * moves. The figure is one role="img" with a plain description; its contents are aria-hidden.
 */
type BoardProps = { paused: boolean; onTogglePause: () => void; fieldOn: boolean };

export function HeroBoard({ paused, onTogglePause, fieldOn }: BoardProps) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(DONE);
  const [running, setRunning] = useState(false);
  const [visible, setVisible] = useState(true);
  const rounds = useRef(0);

  // Start once after the hero's load animation, only with motion
  useEffect(() => {
    if (!motionEnabled()) return;
    const t = window.setTimeout(() => { setStep(0); setRunning(true); }, 800);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running || paused || !visible) return;
    const t = window.setTimeout(() => {
      if (step < DONE) { setStep(step + 1); return; }
      rounds.current += 1;
      if (rounds.current >= ROUNDS) { setRunning(false); return; }
      setStep(0);
    }, step < DONE ? BEAT : HOLD);
    return () => window.clearTimeout(t);
  }, [step, running, paused, visible]);

  const settled = step >= DONE;
  const shown = settled ? 0 : SCAN[step];
  const firm = firms[shown];
  const checked = new Set(SCAN.slice(0, settled ? DONE : step));
  const fit = score(firm.fit);
  const values = [firm.place, firm.support, firm.branch, firm.budget];

  return (
    <div className="board" ref={root}>
      <figure className="board-window" role="img" aria-label={heroBoard.a11y}>
        <div aria-hidden="true">
        <div className="board-bar">
          <span className="board-dots"><i /><i /><i /></span>
          <span className="board-tabs">
            {heroBoard.tabs.map((t, i) => <span key={t} className={i === 0 ? 'is-on' : undefined}>{t}</span>)}
          </span>
          <span className="board-label">{heroBoard.label}</span>
        </div>

        <div className="board-body">
          <aside className="board-profile">
            <p className="board-kicker">{heroBoard.profile.title}</p>
            <div className="board-who">
              <span className="board-mark is-ink">{heroBoard.profile.mark}</span>
              <span>
                <strong>{heroBoard.profile.name}</strong>
                <small>{heroBoard.profile.meta}</small>
              </span>
            </div>
            <dl>
              {heroBoard.profile.rows.map((r) => (
                <div key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></div>
              ))}
            </dl>
          </aside>

          <section className="board-list">
            <header>
              <p className="board-kicker">{heroBoard.list.title}</p>
              <span className="board-count">{heroBoard.list.checked(checked.size)}</span>
            </header>
            <ol>
              {firms.map((f, i) => {
                const isActive = !settled && i === shown;
                const isDone = checked.has(i);
                const isMatch = settled && i === 0;
                return (
                  <li key={f.name} className={`${isActive ? 'is-active' : ''}${isDone ? ' is-done' : ''}${isMatch ? ' is-match' : ''}`}>
                    <span className="board-mark">{f.mark}</span>
                    <span className="board-firm"><strong>{f.name}</strong><small>{f.place}</small></span>
                    <span className="board-fit">
                      {f.fit.map((s, ci) => <i key={ci} className={isDone ? `is-${s}` : undefined} />)}
                    </span>
                    <span className="board-score">{isActive ? heroBoard.list.checking : isDone ? heroBoard.score(score(f.fit)) : '–'}</span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={`board-card${settled ? ' is-settled' : ''}`} key={`${shown}-${settled}`}>
            <p className="board-kicker">{heroBoard.card.label}</p>
            <div className="board-who">
              <span className={`board-mark ${fit === 4 ? 'is-brass' : 'is-dim'}`}>{firm.mark}</span>
              <span><strong>{firm.name}</strong><small>{firm.place}</small></span>
            </div>
            <ul>
              {criteria.map((c, ci) => (
                <li key={c} className={`is-${firm.fit[ci]}`} style={{ '--t': ci } as CSSProperties}>
                  <span className="board-tick">
                    <svg viewBox="0 0 16 16">
                      {firm.fit[ci] === 'no' ? <path d="M5 5l6 6M11 5l-6 6" /> : firm.fit[ci] === 'part' ? <path d="M4.5 8h7" /> : <path d="M3.5 8.5l3 3 6-7" />}
                    </svg>
                  </span>
                  <span className="board-crit">{c}</span>
                  <span className="board-val">{values[ci]}</span>
                </li>
              ))}
            </ul>
            <p className={`board-result${fit === 4 ? ' is-full' : ''}`}>{heroBoard.card.result(fit)}</p>
            <span className="board-action">{heroBoard.card.action}</span>
          </section>
        </div>
        </div>
      </figure>
      {(running || fieldOn) && (
        <button type="button" className="board-pause" aria-label={hero.pauseLabel} aria-pressed={paused} onClick={onTogglePause}>
          <svg viewBox="0 0 16 16" aria-hidden="true">{paused ? <path className="is-play" d="M5.5 4v8l6-4z" /> : <path d="M6 4.5v7M10 4.5v7" />}</svg>
        </button>
      )}
    </div>
  );
}
