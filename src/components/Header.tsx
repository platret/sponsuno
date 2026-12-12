import { useEffect, useRef, useState } from 'react';
import wordmarkLight from '../assets/wordmark-light.svg';
import wordmarkDark from '../assets/wordmark-dark.svg';
import { cta, menu, nav } from '../content';
import { siteHref } from '../lib/links';
import { MobileMenu } from './MobileMenu';
import '../styles/sections/header.css';

/** Landing page header: an inset pill bar. At the top only its contents show, on the light page above the hero panel;
    once scrolled it is solid: Tinte 2 while a Tintenblau panel (data-header-dark: hero, «Mit Sponsuno», waitlist) runs
    under it, the page surface over the light sections. Its nav is content.ts → nav (landing page anchors #ablauf,
    #team, #fragen, shared with PageHeader on the static pages), so no item is ever current here. */
export function Header() {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const [solid, setSolid] = useState(false);
  const [dark, setDark] = useState(false); // option 2: the page starts light, the hero panel sits under the bar
  const [menuOpen, setMenuOpen] = useState(false);
  const [atWaitlist, setAtWaitlist] = useState(false); // the waitlist is on screen: its own button is the one to use

  // No scroll handler: IntersectionObservers only. The bar turns solid once the sentinel (80 px down the
  // page) has scrolled out above the viewport.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const sentinel = sentinelRef.current;
    const solidIo = new IntersectionObserver(([entry]) => {
      setSolid(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    if (sentinel) solidIo.observe(sentinel);

    // While a Tintenblau section (data-header-dark: hero, «Mit Sponsuno», waitlist) runs under the bar, the solid bar
    // stays Tintenblau; over the Hafer sections it turns to the page surface. The band is the bar's own height.
    const darkZones = Array.from(document.querySelectorAll<HTMLElement>('[data-header-dark]'));
    const underBar = new Map<Element, boolean>();
    let darkIo: IntersectionObserver | undefined;
    const buildDark = () => {
      darkIo?.disconnect();
      const barH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
      darkIo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => underBar.set(entry.target, entry.isIntersecting));
        setDark(darkZones.some((el) => underBar.get(el)));
      }, { rootMargin: `0px 0px ${-Math.max(0, window.innerHeight - barH)}px 0px` });
      darkZones.forEach((el) => darkIo!.observe(el));
    };
    buildDark();

    // While any part of the waitlist is on screen, the header's waitlist button steps aside (one button at a time)
    const waitlist = document.getElementById('warteliste');
    const waitlistIo = new IntersectionObserver(([entry]) => setAtWaitlist(entry.isIntersecting));
    if (waitlist) waitlistIo.observe(waitlist);
    let resizeTimer = 0;
    const onResize = () => { window.clearTimeout(resizeTimer); resizeTimer = window.setTimeout(buildDark, 150); };
    window.addEventListener('resize', onResize);

    return () => {
      solidIo.disconnect(); darkIo?.disconnect(); waitlistIo.disconnect();
      window.removeEventListener('resize', onResize);
      window.clearTimeout(resizeTimer);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) { setMenuOpen(false); toggleRef.current?.focus(); }
    };
    const mq = window.matchMedia('(min-width: 961px)');
    const onMq = () => { if (mq.matches) setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [menuOpen]);

  const isSolid = (solid && !dark) || menuOpen;
  const isDark = solid && dark && !menuOpen;
  const isLight = !dark || menuOpen; // option 2: ink on the light page, at the top too

  return (
    <>
      <span ref={sentinelRef} className="header-sentinel" aria-hidden="true" />
      <header className={`site-header${isSolid ? ' is-solid' : ''}${isDark ? ' is-dark' : ''}${isLight ? ' is-light' : ''}${atWaitlist && !menuOpen ? ' cta-away' : ''}`}>
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Sponsuno, zum Seitenanfang">
            <img className="brand-on-dark" src={wordmarkLight} alt="" width={172} height={22} />
            {/* Hidden until the bar turns kalk: low priority, so React does not preload it with the first screen */}
            <img className="brand-on-light" src={wordmarkDark} alt="" width={172} height={22} fetchPriority="low" />
          </a>
          <nav className="main-nav" aria-label="Hauptnavigation">
            <ul>
              {nav.map((item) => (
                <li key={item.href}><a href={siteHref(item.href, true)}>{item.label}</a></li>
              ))}
            </ul>
          </nav>
          <div className="header-actions">
            <a className="btn btn-sm header-cta" href="#warteliste">
              <span className="header-cta-long">{cta.waitlist}</span>
              <span className="header-cta-short">{cta.waitlistShort}</span>
            </a>
            <button
              ref={toggleRef}
              className="menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span className="visually-hidden">{menuOpen ? menu.close : menu.open}</span>
              <span className="menu-toggle-bars" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
