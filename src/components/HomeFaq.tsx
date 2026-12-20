import { homeFaq, type FaqItem } from '../content';
import { siteHref } from '../lib/links';
import { LinkArrowLabel } from './LinkArrowLabel';
import '../styles/sections/home-faq.css';

/** Option 2 (2026-12-07): on a rounded Hafer panel, each question a white rounded row with a round toggle.
    Landing page FAQ (#fragen, 2026-11-25; the header, the footer and old /fragen/ links lead here): the title on the
    left (sticky on wide screens), all questions on the right as native <details> rows (white, rounded, with a
    round plus that turns into a minus). No JS. The FAQPage JSON-LD of the landing page is built from the same list (`a` only;
    an answer's optional `link`, e.g. to #gegenleistungen, is shown under it and left out of the structured data). */
export function HomeFaq({ items = homeFaq.items }: { items?: FaqItem[] }) {
  return (
    <section className="hf" id="fragen" aria-labelledby="hf-title">
      <div className="hf-panel">
      <div className="container hf-grid">
        <div className="hf-head" data-reveal="" data-scroll="rise">
          <h2 id="hf-title">{homeFaq.title}</h2>
        </div>
        <div className="hf-list" data-reveal="" data-scroll="fade">
          {items.map((item) => (
            <details className="hf-item" key={item.q}>
              <summary className="hf-q">
                <span>{item.q}</span>
                <span className="hf-icon" aria-hidden="true" />
              </summary>
              <p className="hf-a">{item.a}</p>
              {item.link && (
                <p className="hf-more">
                  <a className="link-arrow link-arrow-wrap" href={siteHref(item.link.href, true)}><LinkArrowLabel label={item.link.label} /></a>
                </p>
              )}
            </details>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
}
