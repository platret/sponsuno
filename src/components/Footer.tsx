import { useEffect, useState } from 'react';
import { contact, footer, hero, newTabHint } from '../content';
import { motionEnabled } from '../lib/motion';
import PrismFooter, { type PrismFooterColumn } from './design/PrismFooter';
import { NEW_TAB, siteHref } from '../lib/links';
import wordmark from '../assets/wordmark-light.svg';
import wordmarkDark from '../assets/wordmark-dark.svg';
import '../styles/sections/footer.css';

// Kontakt column: the e-mail address as visible text (a mailto link) and the town of the postal address
// ('8406 Winterthur' -> 'Winterthur'), with the LinkedIn company page between them. Missing fields are left out; without both the column is not shown.
const CONTACT_EMAIL = contact.email;
const CONTACT_TOWN = contact.postalAddress?.find((line) => /^\d{4}\s/.test(line))?.replace(/^\d{4}\s+/, '') ?? null;

type FooterProps = {
  /** false on sub-pages (legal pages and guides): section links then lead back to the landing page */
  onLanding?: boolean;
  /** Page path of the current page ('impressum/'), marked with aria-current */
  current?: string;
};

/**
 * Landing page footer (option 2, third pass 2026-12-07, the owner's pick): Construct's «Prism footer»
 * (design/PrismFooter.tsx) in Sponsuno colours, a range of hills in Bernstein and Tintenblau that flow slowly under
 * the links. The hills move by themselves, so a pause toggle sits in the corner (WCAG 2.2.2); reduced motion shows
 * one still frame and no toggle.
 */
function LandingFooter() {
  const [moving, setMoving] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => setMoving(motionEnabled()), []);
  const columns: PrismFooterColumn[] = [
    ...footer.columns.map((col) => ({ title: col.title, links: col.links.map((l) => ({ label: l.label, href: siteHref(l.href, true) })) })),
    {
      title: footer.contactTitle,
      links: [
        ...(CONTACT_EMAIL ? [{ label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }] : []),
        ...(contact.linkedin ? [{ label: 'LinkedIn', href: contact.linkedin, newTab: true, hint: newTabHint }] : []),
        ...(CONTACT_TOWN ? [{ label: CONTACT_TOWN }] : []),
      ],
    },
  ];
  return (
    <div className="ft-prism">
      <PrismFooter
        brand="Sponsuno"
        logo={<img src={wordmarkDark} alt="Sponsuno" width={612} height={78} decoding="async" />}
        home="#top"
        tagline={footer.sub}
        columns={columns}
        socials={[]}
        copyright={footer.copyright}
        credit={{ text: '', label: footer.photoNote, href: siteHref('impressum/', true) + '#urheberrecht' }}
        palette="sponsuno"
        grain={0}
        speed={paused ? 0 : 2}
        fit={false}
        autoplay={false}
        sound={false}
      />
      {moving && (
        <button type="button" className="ft-prism-pause" aria-label={hero.pauseLabel} aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">{paused ? <path className="is-play" d="M5.5 4v8l6-4z" /> : <path d="M6 4.5v7M10 4.5v7" />}</svg>
        </button>
      )}
    </div>
  );
}

/** Graphit footer on sub-pages (ft-standalone); the landing page has the Prism footer (LandingFooter above). */
export function Footer({ onLanding = true, current }: FooterProps) {
  if (onLanding) return <LandingFooter />;
  return (
    <footer className={`ft${onLanding ? '' : ' ft-standalone'}`}>
      <div className="container">
        <div className="ft-top" data-reveal="" data-scroll="rise">
          <p className="ft-sub">{footer.sub}</p>
          <nav className="ft-cols" aria-label="Fusszeile">
            {footer.columns.map((col, i) => (
              <div className="ft-col" key={col.title}>
                <p className="ft-head label" id={`ft-head-${i}`}>{col.title}</p>
                <ul aria-labelledby={`ft-head-${i}`}>
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <a
                        className="ft-link"
                        href={siteHref(link.href, onLanding)}
                        aria-current={current === link.href ? 'page' : undefined}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {(CONTACT_EMAIL || CONTACT_TOWN) && (
              <div className="ft-col">
                <p className="ft-head label" id="ft-head-contact">{footer.contactTitle}</p>
                <ul aria-labelledby="ft-head-contact">
                  {CONTACT_EMAIL && (
                    <li><a className="ft-link ft-mail" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
                  )}
                  {contact.linkedin && <li><a className="ft-link" href={contact.linkedin} {...NEW_TAB}>LinkedIn<span className="visually-hidden">{newTabHint}</span></a></li>}
                  {CONTACT_TOWN && <li className="ft-text">{CONTACT_TOWN}</li>}
                </ul>
              </div>
            )}
          </nav>
        </div>

        <img className="ft-wordmark" src={onLanding ? wordmarkDark : wordmark} alt="Sponsuno" width={612} height={78} loading="lazy" decoding="async" data-reveal="" data-scroll="zoom-in" />

        <div className="ft-bottom">
          <p>{footer.copyright}</p>
          {onLanding && <a className="ft-link" href={siteHref('impressum/', true) + '#urheberrecht'}>{footer.photoNote}</a>}
        </div>
      </div>
    </footer>
  );
}
