import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { hero, type Role } from '../content';
import { motionEnabled } from '../lib/motion';
import type { HeroField } from '../lib/heroField';
import teamSm from '../assets/photos/hero-team-960w.avif';
import teamMd from '../assets/photos/hero-team-1440w.avif';
import teamLg from '../assets/photos/hero-team-1920w.avif';
import teamJpg from '../assets/photos/hero-team.jpg';
import '../styles/sections/hero.css';

/**
 * Option 5 hero (2026-12-09, owner: the hero of option 1 «Anpfiff» with the rounded elements of option 2, and a team
 * celebrating instead of the app): option 2's rounded Tintenblau panel with option 1's «Punkte» dot field behind it
 * (lib/heroField.ts, WebGL, loaded after hydration; plain Tintenblau without it, one still frame under reduced motion),
 * the launch line, the large centred H1 with its one Bernstein word, the lead and two pills, then a wide rounded photo
 * of a team celebrating (stock photo, credited in the Impressum, named in the footer's photo note). The dot field
 * moves for longer than 5 s, so one round toggle on the photo stops it (WCAG 2.2.2).
 */
export function Hero({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  const [wave, setWave] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HeroField | null>(null);
  const [fieldShown, setFieldShown] = useState(false); // drawn (a still frame under reduced motion)
  const [fieldOn, setFieldOn] = useState(false); // moving
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cancelled = false;
    const still = !motionEnabled();
    import('../lib/heroField').then(({ startHeroField }) => {
      if (cancelled) return;
      field.current = startHeroField(el, still);
      if (!field.current) return;
      setFieldShown(true);
      setFieldOn(!still);
    });
    return () => { cancelled = true; field.current?.destroy(); field.current = null; };
  }, []);

  useEffect(() => { field.current?.setPaused(paused); }, [paused]);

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
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-panel" data-header-dark="">
        <canvas className={`hero-field${fieldShown ? ' is-on' : ''}`} ref={canvas} aria-hidden="true" />
        <div className="container hero-copy" data-scroll="recede">
          <p className="hero-kick">{hero.badge}</p>
          <h1 id="hero-title" aria-label={[hero.titleStart, hero.titleAccent, hero.titleEnd].join(' ')}>
            {hero.titleStart}<br />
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
            </span>{' '}{hero.titleEnd}
          </h1>
          <p className="hero-lead">{hero.lead}</p>
          <div className="hero-buttons">
            <a className="btn btn-brass" href="#warteliste" onClick={() => onChooseRole(hero.ctaSponsor.role)}>{hero.ctaSponsor.label}</a>
            <a className="btn btn-pill-ghost" href="#ablauf">{hero.ctaHow}</a>
          </div>
        </div>
        <div className="hero-stage">
          <picture className="hero-picture">
            <source type="image/avif" srcSet={`${teamSm} 960w, ${teamMd} 1440w, ${teamLg} 1920w`} sizes="(max-width: 1320px) 94vw, 1240px" />
            <img className="hero-photo" src={teamJpg} alt={hero.photoAlt} width={1920} height={1080} fetchPriority="high" decoding="async" />
          </picture>
          {fieldOn && (
            <button
              type="button"
              className="hero-pause"
              aria-label={hero.pauseLabel}
              aria-pressed={paused}
              onClick={() => setPaused((v) => !v)}
            >
              {paused
                ? <svg viewBox="0 0 16 16" aria-hidden="true"><path className="is-play" d="M5 3.5v9l7.5-4.5z" /></svg>
                : <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5v9M10.5 3.5v9" /></svg>}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
