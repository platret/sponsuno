import { ArrowDown, ArrowRight, Building2, Trophy, Users, type LucideIcon } from 'lucide-react';
import { cta, hero, type Entry, type Side } from '../content';
import { pageHref } from '../lib/links';
import wordmark from '../assets/wordmark-dark.svg';
import runnerSm from '../assets/photos/audience-athlete-480w.avif';
import runnerLg from '../assets/photos/audience-athlete-640w.avif';
import runnerJpg from '../assets/photos/audience-athlete.jpg';
import bandSm from '../assets/photos/audience-kulturverein-480w.avif';
import bandLg from '../assets/photos/audience-kulturverein-640w.avif';
import bandJpg from '../assets/photos/audience-kulturverein.jpg';
import teamSm from '../assets/photos/hero-team-960w.avif';
import teamLg from '../assets/photos/hero-team-1440w.avif';
import teamJpg from '../assets/photos/hero-team.jpg';
import rowSm from '../assets/photos/audience-sportverein-480w.avif';
import rowLg from '../assets/photos/audience-sportverein-640w.avif';
import rowJpg from '../assets/photos/audience-sportverein.jpg';
import '../styles/sections/hero.css';

// Runner (upper left), musicians (below), team (upper right), rowers (below, not on phones); hero.css places them.
// The frames are taller than the pictures, so `sizes` names the width the picture is drawn at, not the frame's.
const SMALL = '(max-width: 760px) 260px, 40vw';
const PHOTOS = [
  { avif: `${runnerSm} 480w, ${runnerLg} 640w`, jpg: runnerJpg, sizes: SMALL },
  { avif: `${bandSm} 480w, ${bandLg} 640w`, jpg: bandJpg, sizes: SMALL },
  { avif: `${teamSm} 960w, ${teamLg} 1440w`, jpg: teamJpg, sizes: '(max-width: 760px) 500px, 55vw' },
  { avif: `${rowSm} 480w, ${rowLg} 640w`, jpg: rowJpg, sizes: SMALL },
];
const ICONS: Record<Entry, LucideIcon> = { sponsor: Building2, athlete: Trophy, sportverein: Users };

/**
 * Opening of the landing page and its role question, after the owner's prototype (2026-12-20): four tilted photos around
 * the centred H1 with its hand-drawn Bernstein underline. While html.asking is set (App.tsx, index.html) it asks which
 * of three roles fits, explains Sponsuno in three steps for those who cannot say yet, and hides everything else (hero.css); afterwards the same opening shows the lead and links of the
 * chosen page. Both states are in the HTML, so the first paint is right and the page works without JavaScript. The photos stay
 * mounted; `turn` changes with every answer and plays the text's entrance again.
 */
export function Hero({ side, turn, onPick }: { side: Side; turn: number; onPick: (role: Entry) => void }) {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-top"><img src={wordmark} alt="Sponsuno" width={205} height={26} /></div>
      <div className="hero-stage">
        <div className="hero-photos" aria-hidden="true">
          {PHOTOS.map(({ avif, jpg, sizes }, i) => (
            <picture key={jpg}>
              <source type="image/avif" srcSet={avif} sizes={sizes} />
              <img className={`hero-shot hero-s${i}`} src={jpg} alt="" loading={i === 3 ? 'lazy' : undefined} decoding="async" />
            </picture>
          ))}
        </div>
        <div className="hero-intro" key={turn}>
          <p className="hero-launch">{hero.badge}</p>
          <h1 id="hero-title" tabIndex={-1}>
            {hero.titleStart}<br />
            <span>
              {hero.titleAccent}
              <svg viewBox="0 0 300 30" aria-hidden="true"><path d="M3 23 Q126 -9 293 9 Q307 12 288 15 Q140 11 6 30Z" /></svg>
            </span>{' '}{hero.titleEnd}
          </h1>
          <div className="hero-ask">
            <p className="hero-lead">{hero.lead}</p>
            <div className="hero-gate" role="group" aria-labelledby="hero-question">
              <strong id="hero-question">{hero.question}</strong>
              {hero.choices.map(({ role, label }) => {
                const Icon = ICONS[role];
                return <button type="button" key={role} onClick={() => onPick(role)}><Icon aria-hidden />{label}<ArrowRight aria-hidden /></button>;
              })}
            </div>
          </div>
          <div className="hero-chosen">
            <p className="hero-lead">{hero.leads[side]}</p>
            <div className="hero-actions">
              <a className="hero-btn hero-btn-primary" href="#warteliste">{cta.waitlist}<ArrowDown size={18} aria-hidden /></a>
              <a className="hero-btn hero-btn-secondary" href="#problem">{hero.example}</a>
            </div>
          </div>
        </div>
        <a className="hero-down" href="#fuer-wen" aria-label={hero.down}><ArrowDown aria-hidden /></a>
      </div>
      <div className="container hero-how">
        <h2>{hero.how.title}</h2>
        <ol role="list">
          {hero.how.items.map(({ title, text }) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
        </ol>
      </div>
      <div className="hero-links">
        {hero.links.map(({ href, label }) => <a key={href} href={pageHref(href)}>{label}</a>)}
      </div>
    </section>
  );
}
