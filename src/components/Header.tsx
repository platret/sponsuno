import { useEffect, useRef, useState } from 'react';
import wordmarkLight from '../assets/wordmark-light.svg';
import wordmarkDark from '../assets/wordmark-dark.svg';
import { cta, hero, menu, nav, type Side } from '../content';
import { pageHref, siteHref } from '../lib/links';
import { MobileMenu } from './MobileMenu';
import '../styles/sections/header.css';

/** Landing page header: an inset pill bar. At the top only its contents show, on the light page above the opening;
    as soon as the page scrolls it is a pill: Tinte 2 while a Tintenblau panel (data-header-dark: the
    waitlist) lies behind its middle, the page surface otherwise. The strip around the pill is never painted by the
    header itself: header.css → «Covers». Its nav is content.ts → nav (landing page anchors and
    /preise/, shared with PageHeader on the static pages), so no item is ever current here. The switch leads back to the
    role question of the opening (Hero.tsx). */
export function Header({ side, onSwitch }: { side: Side; onSwitch: () => void }) {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false); // the page starts light
  const [menuOpen, setMenuOpen] = useState(false);
  const [atWaitlist, setAtWaitlist] = useState(false); // the waitlist is on screen: its own button is the one to use

  // No scroll handler: IntersectionObservers only. The pill appears once the sentinel (a few pixels down
  // the page) has scrolled out above the viewport.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const sentinel = sentinelRef.current;
    const scrolledIo = new IntersectionObserver(([entry]) => {
      setScrolled(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    if (sentinel) scrolledIo.observe(sentinel);

    // The pill is dark while a Tintenblau panel (data-header-dark) lies behind its middle: the observed band is one
    // pixel high and sits on the pill's centre line, so pill, wordmark and links flip as the panel's edge crosses it.
    const darkZones = Array.from(document.querySelectorAll<HTMLElement>('[data-header-dark]'));
    const underBar = new Map<Element, boolean>();
    let darkIo: IntersectionObserver | undefined;
    const buildDark = () => {
      darkIo?.disconnect();
      const bar = barRef.current?.getBoundingClientRect();
      const mid = bar ? Math.round(bar.top + bar.height / 2) : 38;
      darkIo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => underBar.set(entry.target, entry.isIntersecting));
        setDark(darkZones.some((el) => underBar.get(el)));
      }, { rootMargin: `${-mid}px 0px ${-Math.max(0, window.innerHeight - mid - 1)}px 0px` });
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
      scrolledIo.disconnect(); darkIo?.disconnect(); waitlistIo.disconnect();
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

  // Exactly one of dark and light at any time; the light pill shows once scrolled (or with the menu open)
  const isDark = dark && !menuOpen;
  const isSolid = !isDark && (scrolled || menuOpen);

  return (
    <>
      <span ref={sentinelRef} className="header-sentinel" aria-hidden="true" />
      <div className="header-cover" aria-hidden="true" />
      <header className={`site-header${isDark ? ' is-dark' : ' is-light'}${isSolid ? ' is-solid' : ''}${menuOpen ? ' is-menu' : ''}${atWaitlist && !menuOpen ? ' cta-away' : ''}`}>
        <div ref={barRef} className="container header-inner">
          <a className="brand" href="#top" aria-label="Sponsuno, zum Seitenanfang">
            {/* Hidden until a Tintenblau panel reaches the bar: low priority, so React does not preload it */}
            <img className="brand-on-dark" src={wordmarkLight} alt="" width={172} height={22} fetchPriority="low" />
            <img className="brand-on-light" src={wordmarkDark} alt="" width={172} height={22} />
          </a>
          <nav className="main-nav" aria-label="Hauptnavigation">
            <ul>
              {nav.map((item) => (
                <li key={item.href}><a href={siteHref(item.href, true)}>{item.label}</a></li>
              ))}
            </ul>
          </nav>
          <div className="header-actions">
            <a className="header-switch" href={pageHref('')} onClick={(e) => { e.preventDefault(); onSwitch(); }}>{hero.switchTo[side]}</a>
            <div className="header-cta-slot">
              <a className="btn btn-sm header-cta" href="#warteliste">
                <span className="header-cta-long">{cta.waitlist}</span>
                <span className="header-cta-short">{cta.waitlistShort}</span>
              </a>
            </div>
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
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} side={side} onSwitch={onSwitch} />
    </>
  );
}
