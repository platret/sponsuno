import { hero, proof, type Role } from '../content';
import Tessel from './design/Tessel';
import hills from '../assets/option3/hills.webp';
import treeline from '../assets/option3/treeline.webp';
import wordmark from '../assets/wordmark-light.svg';
import '../styles/sections/hero.css';

/**
 * Option 3 hero, after Construct's «Tessel» (SaaS): a dusk landscape graded to Tintenblau, Sponsuno's window rising out
 * of it, the near trees in front. In the window a sponsoring match runs by itself: a new project in the region is
 * checked against the four real criteria (Region, Unterstützung, Branche, Budget) and becomes a prepared request.
 * Firm and project are fictional and the window says so («Beispieldaten»). The flow has a pause toggle (WCAG 2.2.2),
 * stops off screen and in a hidden tab, and is one still frame under reduced motion.
 */
export function Hero({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title" data-header-dark="">
      <Tessel
        brand="Sponsuno"
        headline={`${hero.titleStart}\n${hero.titleAccent} ${hero.titleEnd}`}
        pill={hero.badge}
        lead={hero.lead}
        cta={{ label: hero.ctaSponsor.label, href: '#warteliste' }}
        ctaSecondary={{ label: hero.ctaHow, href: '#ablauf' }}
        onStart={() => onChooseRole(hero.ctaSponsor.role)}
        proof={proof.items}
        pauseLabel={hero.pauseLabel}
        hills={hills}
        treeline={treeline}
        logo={wordmark}
      />
    </section>
  );
}
