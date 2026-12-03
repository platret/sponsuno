import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import wordmark from '../assets/wordmark-light.svg';
import { cta, landingNav, menu } from '../content';
import { scrollToHash } from '../lib/motion';
import { MobileMenu } from './MobileMenu';
import '../styles/sections/header.css';

/** The landing page uses a consistently dark floating bar. Legal-page headers stay independent. */
export function Header() {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const sections = landingNav.map(({ href }) => ({ href, el: document.getElementById(href.slice(1)) }));
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 30);
      const marker = Math.min(window.innerHeight * .32, 200);
      const active = sections.reduce((href, item) =>
        item.el && item.el.getBoundingClientRect().top <= marker
          && item.el.getBoundingClientRect().bottom > marker ? item.href : href, '');
      setCurrent(active);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenuOpen(false); toggleRef.current?.focus(); }
      if (e.key !== 'Tab') return;
      const links = Array.from(panelRef.current?.querySelectorAll<HTMLAnchorElement>('nav a') ?? []);
      if (!links.length || !toggleRef.current) return;
      if (e.shiftKey && document.activeElement === toggleRef.current) {
        e.preventDefault();
        links.at(-1)?.focus();
      } else if (!e.shiftKey && document.activeElement === links.at(-1)) {
        e.preventDefault();
        toggleRef.current.focus();
      } else if ((e.shiftKey && document.activeElement === links[0]) ||
        (!e.shiftKey && document.activeElement === toggleRef.current)) {
        e.preventDefault();
        (e.shiftKey ? toggleRef.current : links[0]).focus();
      }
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

  const leaveMenuFor = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!menuOpen || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    [document.querySelector('main'), document.querySelector('footer')].forEach(node => { if (node) node.inert = false; });
    document.body.classList.remove('menu-open');
    setMenuOpen(false);
    scrollToHash(event.currentTarget.hash);
  };

  return (
    <>
      <header className={'site-header' + (scrolled ? ' is-scrolled' : '') + (menuOpen ? ' is-open' : '')}>
        <div className="container">
          <div className="header-inner">
            <a className="brand" href="#top" aria-label="Sponsuno, zum Seitenanfang" tabIndex={menuOpen ? -1 : undefined} onClick={leaveMenuFor}>
              <img src={wordmark} alt="" width={172} height={22} />
            </a>
            <nav className="main-nav" aria-label="Hauptnavigation">
              <ul>
                {landingNav.map((item) => (
                  <li key={item.href}><a href={item.href} aria-current={current === item.href ? 'location' : undefined}>{item.label}</a></li>
                ))}
              </ul>
            </nav>
            <div className="header-actions">
              <a className="btn btn-sm header-cta" href="#warteliste" tabIndex={menuOpen ? -1 : undefined} onClick={leaveMenuFor}>
                <span>{cta.waitlistShort}</span><ArrowUpRight aria-hidden="true" />
              </a>
              <button ref={toggleRef} className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen(o => !o)}>
                <span className="visually-hidden">{menuOpen ? menu.close : menu.open}</span>
                <span className="menu-toggle-bars" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} panelRef={panelRef} onClose={() => setMenuOpen(false)} onDismiss={() => { setMenuOpen(false); toggleRef.current?.focus(); }} />
    </>
  );
}
