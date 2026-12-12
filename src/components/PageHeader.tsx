import type { ReactNode } from 'react';
import { cta, legal, menu, nav, type Role } from '../content';
import type { PageKind } from '../pages';
import { navCurrent, pageHref, siteHref, waitlistHref } from '../lib/links';
import wordmarkDark from '../assets/wordmark-dark.svg';
import '../styles/sections/legal.css';

type PageHeaderProps = {
  /** The current page: marks its nav item with aria-current */
  current: { path: string; kind: PageKind };
  /** Role preselected by the waitlist button (default: the form's default role) */
  role?: Role;
};

/**
 * Skip link and header of the static pages (legal pages, notices, 404; the parked topic pages and guides): the landing
 * page's rounded pill inset from the window edge, in its light state (page surface, hairline, the dark wordmark, ink
 * waitlist button), with the same nav (content.ts → nav). Not fixed: it scrolls away with the page. No JavaScript:
 * below 961 px the nav sits in a native <details> menu whose rounded panel drops down under the pill.
 */
export function PageHeader({ current, role }: PageHeaderProps) {
  const links = nav.map((item) => (
    <li key={item.href}>
      <a href={siteHref(item.href, false)} aria-current={navCurrent(item.href, current)}>{item.label}</a>
    </li>
  ));

  return (
    <>
      <a className="skip-link" href="#inhalt">{legal.skipLink}</a>
      <header className="lg-header" id="top">
        <div className="container lg-header-inner">
          <a className="lg-brand" href={pageHref('')} aria-label={legal.homeLabel}>
            <img src={wordmarkDark} alt="" width={172} height={22} />
          </a>
          <nav className="lg-nav" aria-label="Hauptnavigation">
            <ul>{links}</ul>
          </nav>
          <div className="lg-actions">
            <a className="btn btn-sm btn-graphit lg-cta" href={waitlistHref(role)}>
              <span className="lg-cta-long">{cta.waitlist}</span>
              <span className="lg-cta-short">{cta.waitlistShort}</span>
            </a>
            <details className="lg-menu">
              <summary>
                <span className="visually-hidden">{menu.label}</span>
                <span className="lg-menu-bars" aria-hidden="true" />
              </summary>
              <nav className="lg-menu-sheet" aria-label={menu.label}>
                <ul>{links}</ul>
              </nav>
            </details>
          </div>
        </div>
      </header>
    </>
  );
}

type PageBandProps = {
  /** id of the H1 (sections and articles below point their aria-labelledby at it) */
  titleId: string;
  title: string;
  /** Reading-column pages (legal pages, guides, Für Firmen, 404): the band text keeps to the reading column's 42rem */
  narrow?: boolean;
  /** Short line above the H1, set as a label (legal pages and guides: the date of the text, the byline) */
  eyebrow?: ReactNode;
  /** Small decorative mark above the H1 (/warteliste/bestaetigt/: a Bernstein disc with a check), hidden from screen readers */
  mark?: ReactNode;
  /** Intro, note … under the H1 */
  children?: ReactNode;
};

/**
 * Page head of the static pages, the first child of <main>: the H1 and its intro on a rounded Tintenblau panel inset
 * from the window edge, like the landing page hero panel (legal.css → .lg-band, same --panel-r and --panel-gap).
 * Starts in column 1 like every title; calm: only the faint loop on wide screens, no motion.
 */
export function PageBand({ titleId, title, narrow = false, eyebrow, mark, children }: PageBandProps) {
  return (
    <div className="lg-band">
      <div className="lg-band-panel">
        <div className="container">
          <div className={narrow ? 'lg-band-inner lg-band-narrow' : 'lg-band-inner'}>
            {mark && <span className="lg-band-mark" aria-hidden="true">{mark}</span>}
            {eyebrow && <p className="label lg-band-label">{eyebrow}</p>}
            <h1 id={titleId}>{title}</h1>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
