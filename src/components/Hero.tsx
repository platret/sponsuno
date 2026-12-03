import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { hero, type Role } from '../content';
import { motionEnabled } from '../lib/motion';
import type { HeroField } from '../lib/heroField';
import teamSmall from '../assets/photos/hero-team-480w.avif';
import teamMedium from '../assets/photos/hero-team-800w.avif';
import teamLarge from '../assets/photos/hero-team-1200w.avif';
import teamFallback from '../assets/photos/hero-team.jpg';
import '../styles/sections/hero.css';

const arrow = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;

/** D1 editorial hero: two routes on the left, one documentary photo on the right. */
export function Hero({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HeroField | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [wave, setWave] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cancelled = false;
    import('../lib/heroField').then(({ startHeroField }) => {
      if (cancelled) return;
      field.current = startHeroField(el, !motionEnabled());
      if (field.current) setReady(true);
    });
    return () => { cancelled = true; field.current?.destroy(); field.current = null; };
  }, []);

  useEffect(() => { field.current?.setPaused(paused); }, [paused]);
  useEffect(() => {
    if (!motionEnabled()) return;
    const t = window.setTimeout(() => setWave(true), 1300);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title" data-header-dark="">
      <canvas className={'hero-field' + (ready ? ' is-on' : '')} ref={canvas} aria-hidden="true" />
      <div className="container hero-layout">
        <div className="hero-copy">
          <p className="label hero-badge">{hero.badge}</p>
          <h1 id="hero-title" aria-label={[hero.titleStart, hero.titleAccent, hero.titleEnd].join(' ')}>
            {hero.titleStart}<br />
            <span className={'hero-accent' + (wave ? ' is-waving' : '')} onMouseEnter={() => { if (motionEnabled()) setWave(true); }}>
              {[...hero.titleAccent].map((ch, i) => (
                <span key={i} className="hero-ch" style={{ '--i': i } as CSSProperties}
                  onAnimationEnd={i === hero.titleAccent.length - 1 ? () => setWave(false) : undefined}>{ch}</span>
              ))}
            </span>{' '}{hero.titleEnd}
          </h1>
          <p className="hero-lead">{hero.lead}</p>
          <div className="hero-buttons">
            <a className="btn btn-brass hero-action" href="#warteliste" onClick={() => onChooseRole(hero.ctaSeeker.role)}>{hero.ctaSeeker.label}{arrow}</a>
            <a className="btn hero-action hero-outline" href="#warteliste" onClick={() => onChooseRole(hero.ctaSponsor.role)}>{hero.ctaSponsor.label}{arrow}</a>
          </div>
        </div>
        <figure className="hero-figure">
          <div className="hero-image">
            <picture>
              <source type="image/avif" srcSet={teamSmall + ' 480w, ' + teamMedium + ' 800w, ' + teamLarge + ' 1200w'} sizes="(max-width: 900px) calc(100vw - 40px), (max-width: 1250px) 46vw, 580px" />
              <img src={teamFallback} alt={hero.imageAlt} width={1200} height={727} decoding="async" fetchPriority="high" />
            </picture>
          </div>
          <figcaption><span>{hero.imageCaption}</span><span>{hero.imageRegion}</span></figcaption>
        </figure>
      </div>
      {ready && (
        <button type="button" className="hero-pause" aria-label={hero.pauseLabel} aria-pressed={paused} onClick={() => setPaused(v => !v)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">{paused ? <path className="is-play" d="M5.5 4v8l6-4z" /> : <path d="M6 4.5v7M10 4.5v7" />}</svg>
        </button>
      )}
    </section>
  );
}
