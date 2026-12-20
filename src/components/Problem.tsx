import type { CSSProperties } from 'react';
import { decisionScreens, sponsorDecisions } from '../content';
import '../styles/sections/problem.css';

const Pin = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.5s4.5-4.2 4.5-7.6a4.5 4.5 0 0 0-9 0C3.5 10.3 8 14.5 8 14.5z" /><circle cx="8" cy="6.9" r="1.6" /></svg>
);
const Tick = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;

/** The small example screen above each question: where (a region that types itself and three places from it), what
    (three kinds of support switched on or off), and what for (three points that tick). Decorative: the card text says
    the same in words. Under html.motion each plays once when it comes into view; its still is the finished state. */
function Screen({ i, screens }: { i: number; screens: typeof decisionScreens }) {
  if (i === 0) {
    return (
      <div className="pb-screen" data-reveal="" aria-hidden="true">
        <div className="pb-field">
          <Pin />
          <span>{[...screens.region.field].map((ch, c) => <i key={c} style={{ '--c': c } as CSSProperties}>{ch}</i>)}</span>
        </div>
        <ul className="pb-rows">
          {screens.region.places.map(([place, what], r) => (
            <li key={place} style={{ '--i': r } as CSSProperties}><b>{place}</b><small>{what}</small></li>
          ))}
        </ul>
      </div>
    );
  }
  if (i === 1) {
    return (
      <div className="pb-screen" data-reveal="" aria-hidden="true">
        <ul className="pb-rows pb-switches">
          {screens.support.map(([what, on], r) => (
            <li key={what} style={{ '--i': r } as CSSProperties}>
              <b>{what}</b>
              <span className={`pb-sw${on ? ' is-on' : ''}`}><i /></span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="pb-screen" data-reveal="" aria-hidden="true">
      <ul className="pb-rows pb-checks">
        {screens.goal.map((what, r) => (
          <li key={what} style={{ '--i': r } as CSSProperties}>
            <span className="pb-tick"><Tick /></span>
            <b>{what}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The sponsor's three questions (content.ts → sponsorDecisions; seekerDecisions for athletes and clubs). Option 2 (2026-12-07, after Construct's `furnace`
 * feature trio): a soft Hafer panel with a centred head and three white cards, each with a small Tintenblau example
 * screen above its number, question and answer. Keeps the id #problem, which old links and StickyCta know.
 */
export function Problem({ copy: problem = sponsorDecisions, screens = decisionScreens }: { copy?: typeof sponsorDecisions; screens?: typeof decisionScreens }) {
  return (
    <section className="pb" id="problem" aria-labelledby="pb-title">
      <div className="pb-panel">
        <div className="container">
          <div className="pb-head" data-reveal="" data-scroll="rise">
            <p className="kick">{problem.label}</p>
            <h2 id="pb-title">{problem.title}</h2>
            <p className="section-intro">{problem.intro}</p>
          </div>
          <ol className="pb-trio" role="list" data-scroll-stagger="">
            {problem.items.map((item, i) => (
              <li className="pb-card" key={item.title} data-reveal="" data-scroll="rise">
                <Screen i={i} screens={screens} />
                <div className="pb-copy">
                  <span className="pb-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="pb-note">{screens.label}</p>
        </div>
      </div>
    </section>
  );
}
