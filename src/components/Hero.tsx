import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { hero, type Role } from '../content';
import { motionEnabled } from '../lib/motion';
import type { HeroCurtain } from '../lib/heroCurtain';
import { HeroBoard } from './HeroBoard';
import '../styles/sections/hero.css';

/**
 * Option 2 hero «Flutlicht» (2026-12-07, after Construct Design's `furnace`): on the light page a large rounded
 * Tintenblau panel whose top glows like floodlights in Bernstein (lib/heroCurtain.ts, a tiny canvas loaded after
 * hydration; without it a still CSS glow), the launch line, the H1, the lead and two pill buttons centred on it, and the
 * match board rising out of the dark as the page scrolls (hero.css, scroll timeline). One pause toggle, in the board's
 * bar, stops the glow and the board (WCAG 2.2.2).
 *
 * Before: Tintenblau hero «Anpfiff» (2026-12-07, after tobiadonadon.com and the Construct Design archetype «the product runs
 * the first screen»): launch label, one very large centred H1 with one Bernstein word, the lead and the two calls to
 * action, then the match board (HeroBoard.tsx) at full size, opening from a slit on load and running by itself. The
 * board's top half is in the first screen; the rest invites the scroll. Behind it all, the «Punkte» field again
 * (lib/heroField.ts, WebGL, loaded after hydration; plain Tintenblau without it, one still frame under reduced motion).
 * One pause toggle, in the board's bar, stops both the field and the board (WCAG 2.2.2).
 */
export function Hero({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  const [wave, setWave] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HeroCurtain | null>(null);
  const [fieldShown, setFieldShown] = useState(false); // drawn (a still frame under reduced motion)
  const [fieldOn, setFieldOn] = useState(false); // moving
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cancelled = false;
    const still = !motionEnabled();
    import('../lib/heroCurtain').then(({ startHeroCurtain }) => {
      if (cancelled) return;
      field.current = startHeroCurtain(el, still);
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
        <div className="hero-curtain" aria-hidden="true">
          <canvas className={fieldShown ? 'is-on' : undefined} ref={canvas} />
        </div>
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
            <a className="btn btn-pill-light" href="#warteliste" onClick={() => onChooseRole(hero.ctaSponsor.role)}>{hero.ctaSponsor.label}</a>
            <a className="btn btn-pill-ghost" href="#ablauf">{hero.ctaHow}</a>
          </div>
        </div>
        <div className="hero-stage">
          <HeroBoard paused={paused} onTogglePause={() => setPaused((v) => !v)} fieldOn={fieldOn} />
          <div className="hero-veil" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
