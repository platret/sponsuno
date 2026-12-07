import { useEffect, useState, type CSSProperties } from 'react';
import { hero, type Role } from '../content';
import { motionEnabled } from '../lib/motion';
import { HeroBoard } from './HeroBoard';
import '../styles/sections/hero.css';

/**
 * Tintenblau hero «Anpfiff» (2026-12-07, after tobiadonadon.com and the Construct Design archetype «the product runs
 * the first screen»): launch label, one very large centred H1 with one Bernstein word, the lead and the two calls to
 * action, then the match board (HeroBoard.tsx) at full size, opening from a slit on load and running by itself. The
 * board's top half is in the first screen; the rest invites the scroll. Replaces «Anstoss» with the «Punkte» field.
 */
export function Hero({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  const [wave, setWave] = useState(false);

  // The Bernstein word waves once after the load animation, then again on every hover (pointer devices).
  useEffect(() => {
    if (!motionEnabled()) return;
    const t = window.setTimeout(() => setWave(true), 750);
    return () => window.clearTimeout(t);
  }, []);
  const waveAgain = () => { if (motionEnabled()) setWave(true); };

  // Letters for the wave, grouped at the soft hyphen: each group is nowrap, so the word still only breaks there.
  const groups = hero.titleAccent.split('\u00AD');
  const letterCount = groups.join('').length;
  let n = 0;

  return (
    <section className="hero" id="top" aria-labelledby="hero-title" data-header-dark="">
      <div className="container hero-copy" data-scroll="recede">
        <p className="label hero-badge">{hero.badge}</p>
        <h1 id="hero-title" aria-label={`${hero.titleStart} ${hero.titleAccent.replace('\u00AD', '')}`}>
          {hero.titleStart}{' '}
          <span className={`hero-accent${wave ? ' is-waving' : ''}`} onMouseEnter={waveAgain}>
            <span>
              {groups.map((g, gi) => (
                <span key={g}>
                  {gi > 0 && '\u00AD'}
                  <span className="hero-accent-group">
                    {[...g].map((ch) => {
                      const i = n++;
                      return (
                        <span
                          key={i}
                          className="hero-ch"
                          style={{ '--i': i } as CSSProperties}
                          onAnimationEnd={i === letterCount - 1 ? () => setWave(false) : undefined}
                        >{ch}</span>
                      );
                    })}
                  </span>
                </span>
              ))}
            </span>
          </span>
        </h1>
        <p className="hero-lead">{hero.lead}</p>
        <div className="hero-buttons">
          <a className="btn btn-brass" href="#warteliste" onClick={() => onChooseRole(hero.ctaSeeker.role)}>{hero.ctaSeeker.label}</a>
          <a className="link-arrow hero-second" href="#warteliste" onClick={() => onChooseRole(hero.ctaSponsor.role)}>
            {hero.ctaSponsor.label}
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
          </a>
        </div>
      </div>
      <div className="container hero-stage">
        <HeroBoard />
      </div>
    </section>
  );
}
