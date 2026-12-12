import { contact, footer, newTabHint } from '../content';
import { NEW_TAB, siteHref } from '../lib/links';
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
 * Light footer on every page (landing page since option 2, 2026-12-07; the static pages since 2026-12-12) with the dark
 * loop wordmark and the legal row. On the landing page it sits under the closing panel; on sub-pages (ft-standalone) a
 * hairline sets it off from the reading column, section links lead back to the landing page and the photo note is left out.
 */
export function Footer({ onLanding = true, current }: FooterProps) {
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

        <img className="ft-wordmark" src={wordmarkDark} alt="Sponsuno" width={612} height={78} loading="lazy" decoding="async" data-reveal="" data-scroll="zoom-in" />

        <div className="ft-bottom">
          <p>{footer.copyright}</p>
          {onLanding && <a className="ft-link" href={siteHref('impressum/', true) + '#urheberrecht'}>{footer.photoNote}</a>}
        </div>
      </div>
    </footer>
  );
}
