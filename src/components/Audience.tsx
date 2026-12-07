import { Fragment, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { audience, type Role } from '../content';
import { motionEnabled } from '../lib/motion';
import { AUDIENCE_ARTS } from './audienceArt';
import { LinkArrowLabel } from './LinkArrowLabel';
import '../styles/sections/audience.css';

/**
 * «Für wen» on Hafer 2 (third form 2026-12-07, after Construct Design's `industry-hover-list`): the four groups as a
 * numbered list on hairlines, each row with its sentence and the link that preselects the waitlist role, and beside it
 * one large picture panel that changes to the group you point at, focus or tap (the drawings of audienceArt.tsx on
 * their tile colours, crossfading from a slight zoom). Every row's words are always visible; the panel is decorative
 * (aria-hidden). On phones each row carries its own small tile instead of the panel.
 */
export function Audience({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  const [Live, setLive] = useState<ComponentType<{ children: ReactNode }> | null>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!motionEnabled()) return;
    let cancelled = false;
    import('./FeaturesLive').then((mod) => { if (!cancelled) setLive(() => mod.LiveArt); });
    return () => { cancelled = true; };
  }, []);
  const Wrap = Live ?? Fragment;

  return (
    <section className="section surface-kalk aud" id="fuer-wen" aria-labelledby="aud-title">
      <div className="container">
        <div className="section-head aud-head" data-reveal="" data-scroll="rise">
          <p className="label">{audience.label}</p>
          <h2 id="aud-title">{audience.title}</h2>
          <p className="section-intro">{audience.intro}</p>
        </div>
        <Wrap>
          <div className="aud-layout">
            <ol className="aud-list" role="list">
              {audience.items.map((item, i) => {
                const Art = AUDIENCE_ARTS[i];
                return (
                  <li
                    className={`aud-row aud-row-${i}${i === active ? ' is-active' : ''}`}
                    key={item.label}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                  >
                    <span className="aud-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <div className="aud-body">
                      <h3>{item.label}</h3>
                      <p>{item.text}</p>
                      <a className="link-arrow link-arrow-wrap aud-cta" href="#warteliste" onClick={() => onChooseRole(item.role)}>
                        <LinkArrowLabel label={item.cta} />
                      </a>
                    </div>
                    <div className="aud-thumb" aria-hidden="true"><Art /></div>
                  </li>
                );
              })}
            </ol>
            <div className="aud-panel" aria-hidden="true">
              {audience.items.map((item, i) => {
                const Art = AUDIENCE_ARTS[i];
                return (
                  <div className={`aud-tile aud-tile-${i}${i === active ? ' is-active' : ''}`} key={item.label}>
                    <Art />
                    <span className="aud-tile-label">{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Wrap>
      </div>
    </section>
  );
}
