import { Minus, Plus } from 'lucide-react';
import { Fragment, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { features } from '../content';
import { motionEnabled } from '../lib/motion';
import { ARTS } from './featuresArt';
import '../styles/sections/features.css';

/**
 * «So funktioniert Sponsuno.», id #ablauf (after the owner's prototype, 2026-12-20): the drawing of the open step on
 * a Hafer box, next to it the four steps, one open at a time. The drawings (featuresArt.tsx) are plain SVG until Motion
 * arrives (FeaturesLive.tsx, after hydration, only when motion is allowed); they are decorative (aria-hidden).
 */
export function Features({ steps = features.items }: { steps?: typeof features.items }) {
  const [active, setActive] = useState(0);
  const [Live, setLive] = useState<ComponentType<{ children: ReactNode }> | null>(null);

  useEffect(() => {
    if (!motionEnabled()) return;
    let cancelled = false;
    import('./FeaturesLive').then((mod) => { if (!cancelled) setLive(() => mod.LiveArt); });
    return () => { cancelled = true; };
  }, []);

  const Wrap = Live ?? Fragment;
  const Art = ARTS[active];

  return (
    <section className="fx" id="ablauf" aria-labelledby="fx-title">
      <h2 id="fx-title" data-reveal="" data-scroll="rise">{features.title}</h2>
      {/* The steps only fade: a click ends a block's scroll motion (focus guard, site.css), and a row that jumps between
          press and release would lose the click */}
      <div className="fx-layout">
        <div className="fx-art-box" aria-hidden="true" data-reveal="" data-scroll="rise"><Wrap><Art /></Wrap></div>
        <div data-reveal="" data-scroll="fade">
          {steps.map(({ title, text }, i) => (
            <div className="fx-step" key={title}>
              <h3>
                <button type="button" aria-expanded={active === i} aria-disabled={active === i} aria-controls={`fx-step-${i}`} onClick={() => setActive(i)}>
                  {title}
                  {active === i ? <Minus aria-hidden /> : <Plus aria-hidden />}
                </button>
              </h3>
              <p id={`fx-step-${i}`} hidden={active !== i}>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
