import { useEffect, useRef, type MouseEvent } from 'react';
import { cta, hero, menu, nav, type Side } from '../content';
import { pageHref, siteHref } from '../lib/links';
import { scrollToHash } from '../lib/motion';

/** Landing page only: full-height sheet on the page surface under the header for narrow layouts. Modal: the page behind is inert.
    Same links as the header (content.ts → nav); the static pages use the no-JS menu in PageHeader. */
export function MobileMenu({ open, onClose, side, onSwitch }: { open: boolean; onClose: () => void; side: Side; onSwitch: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const background = [document.querySelector('main'), document.querySelector('footer')];
    background.forEach((node) => { if (node) node.inert = open; });
    document.body.classList.toggle('menu-open', open);
    if (open) ref.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    return () => {
      background.forEach((node) => { if (node) node.inert = false; });
      document.body.classList.remove('menu-open');
    };
  }, [open]);

  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    const hash = event.currentTarget.getAttribute('href') ?? '';
    if (!hash.startsWith('#')) { onClose(); return; }
    event.preventDefault();
    // Release the page first so the scroll target can take focus
    [document.querySelector('main'), document.querySelector('footer')].forEach((node) => { if (node) node.inert = false; });
    document.body.classList.remove('menu-open');
    onClose();
    scrollToHash(hash);
  };

  return (
    <div className="menu-sheet" id="menu" ref={ref} role="dialog" aria-modal="true" aria-label={menu.label} hidden={!open}>
      <nav aria-label={menu.label}>
        <ul className="menu-links">
          {nav.map((item) => <li key={item.href}><a href={siteHref(item.href, true)} onClick={go}>{item.label}</a></li>)}
          <li><a href={pageHref('')} onClick={(e) => { e.preventDefault(); onClose(); onSwitch(); }}>{hero.switchTo[side]}</a></li>
        </ul>
        <a className="btn btn-graphit menu-cta" href="#warteliste" onClick={go}>{cta.waitlist}</a>
      </nav>
    </div>
  );
}
