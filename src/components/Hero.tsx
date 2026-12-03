import { hero, type Role } from '../content';
import teamSmall from '../assets/photos/hero-team-480w.avif';
import teamMedium from '../assets/photos/hero-team-800w.avif';
import teamLarge from '../assets/photos/hero-team-1200w.avif';
import teamFallback from '../assets/photos/hero-team.jpg';
import '../styles/sections/hero.css';

const arrow = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10" /></svg>;

export function Hero({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title" data-header-dark="">
      <div className="container hero-layout">
        <div className="hero-heading">
          <p className="label hero-badge">{hero.badge}</p>
          <h1 id="hero-title">{hero.titleStart} <span className="hero-title-end"><span>{hero.titleAccent}</span> {hero.titleEnd}</span></h1>
        </div>
        <div className="hero-details">
          <p className="hero-lead">{hero.lead}</p>
          <div className="hero-buttons">
            {[hero.ctaSeeker, hero.ctaSponsor].map(({ audience, label, role }, i) => (
              <a key={role} className={'hero-action ' + (i === 0 ? 'hero-primary' : 'hero-secondary')}
                href="#warteliste" onClick={() => onChooseRole(role)}>
                <span className="hero-action-copy">
                  <span className="hero-action-audience">{audience}</span>
                  <span>{label}</span>
                </span>
                {arrow}
              </a>
            ))}
          </div>
        </div>
        <figure className="hero-figure">
          <picture>
            <source type="image/avif" srcSet={teamSmall + ' 480w, ' + teamMedium + ' 800w, ' + teamLarge + ' 1200w'}
              sizes="(max-width: 1200px) calc(100vw - 2 * clamp(16px, 4vw, 40px)), 1120px" />
            <img src={teamFallback} alt={hero.imageAlt} width={1200} height={727} decoding="async" fetchPriority="high" />
          </picture>
          <figcaption className="hero-caption">
            <span>{hero.imageCaption}</span><span>{hero.imageRegion}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
