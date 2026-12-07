import { hero, type Role } from '../content';
import { SponsorBoard } from './design/SponsorBoard';
import '../styles/sections/hero.css';

/**
 * Option 4 hero, after the framework of Construct's «Rota» (the hero is the product): the headline on the left, lead
 * and calls to action on the right, and under them Sponsuno as a sponsor will use it, a dashboard that runs by itself
 * (design/SponsorBoard.tsx, fictional data, labelled «Beispieldaten»). Light Hafer ground, so the header starts dark
 * on light here.
 */
export function Hero({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-bg" aria-hidden="true" />
      <div className="container hero-head">
        <div>
          <p className="label hero-badge">{hero.badge}</p>
          <h1 id="hero-title">
            {hero.titleStart}<br />
            <span>{hero.titleAccent} {hero.titleEnd}</span>
          </h1>
        </div>
        <div className="hero-side">
          <p className="hero-lead">{hero.lead}</p>
          <div className="hero-buttons">
            <a className="btn btn-graphit" href="#warteliste" onClick={() => onChooseRole(hero.ctaSponsor.role)}>{hero.ctaSponsor.label}</a>
            <a className="link-arrow hero-second" href="#ablauf">
              {hero.ctaHow}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
            </a>
          </div>
        </div>
      </div>
      <div className="container hero-stage">
        <SponsorBoard label="Beispieldaten" pauseLabel={hero.pauseLabel} />
      </div>
    </section>
  );
}
