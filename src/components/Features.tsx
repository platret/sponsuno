import { Fragment, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { features } from '../content';
import { motionEnabled } from '../lib/motion';
import { ARTS } from './featuresArt';
import '../styles/sections/features.css';

const STEPS = features.items;

/**
 * «Mit Sponsuno», id #ablauf (option 2, 2026-12-07, after Construct's `furnace` insight panel): a Tintenblau panel
 * with big rounded corners, inset from the window edge. Head, then the four steps (the three story steps and story.after) side by side as rounded Hafer cards, each with a drawing
 * above its number, title and text: two columns on a tablet, one on a phone. The drawings (featuresArt.tsx) are plain
 * SVG until Motion arrives (FeaturesLive.tsx, after hydration, only when motion is allowed); they are decorative
 * (aria-hidden): the card text says the same in words.
 */
export function Features() {
  const [Live, setLive] = useState<ComponentType<{ children: ReactNode }> | null>(null);

  useEffect(() => {
    if (!motionEnabled()) return;
    let cancelled = false;
    import('./FeaturesLive').then((mod) => { if (!cancelled) setLive(() => mod.LiveArt); });
    return () => { cancelled = true; };
  }, []);

  const Wrap = Live ?? Fragment;

  return (
    <section className="fx" id="ablauf" aria-labelledby="fx-title">
      <div className="fx-panel surface-graphit" data-header-dark="">
        <div className="container">
          <div className="fx-head" data-reveal="" data-scroll="rise">
            <p className="kick">{features.label}</p>
            <h2 id="fx-title">{features.title}</h2>
            <p className="section-intro">{features.intro}</p>
          </div>
          <Wrap>
            <ol className="fx-grid" role="list" data-scroll-stagger="">
              {STEPS.map((step, i) => {
                const Art = ARTS[i];
                return (
                  <li className="fx-card" data-tilt="7" key={step.title} data-reveal="" data-scroll="rise">
                    <div className="fx-art-box" aria-hidden="true"><Art /></div>
                    <span className="fx-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </li>
                );
              })}
            </ol>
          </Wrap>
        </div>
      </div>
    </section>
  );
}
