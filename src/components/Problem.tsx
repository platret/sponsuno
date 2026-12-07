import { sponsorDecisions as problem } from '../content';
import '../styles/sections/problem.css';

/**
 * The sponsor's three questions on Hafer (content.ts → sponsorDecisions since 2026-12-02). Since 2026-12-07 they are
 * cards dealt in a loose hand (after Construct Design's `stage-cards`): three questions to sort out before a firm
 * commits; pointing at one straightens and lifts it. The dealt hand is the still (no JS needed); under
 * html.scroll-fx the cards are dealt in as the section arrives. Every word stays visible at all times.
 * Keeps the id #problem, which old links and the header logic know.
 */
export function Problem() {
  return (
    <section className="section surface-paper pb" id="problem" aria-labelledby="pb-title">
      <div className="container">
        <div className="pb-head" data-reveal="" data-scroll="rise">
          <p className="label">{problem.label}</p>
          <h2 id="pb-title">{problem.title}</h2>
          <p className="section-intro">{problem.intro}</p>
        </div>
        <ol className="pb-hand" role="list">
          {problem.items.map((item, i) => (
            <li className={`pb-card pb-card-${i}`} key={item.title}>
              <div className="pb-card-in">
                <span className="pb-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
