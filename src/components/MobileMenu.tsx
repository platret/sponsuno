import { useEffect, type MouseEvent, type RefObject } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { cta, landingNav, menu } from '../content';
import { scrollToHash } from '../lib/motion';

/** Page links stay native anchors. Focus moves to the first item on open, then to the chosen section. */
export function MobileMenu({ open, panelRef, onClose, onDismiss }: {
  open: boolean; panelRef: RefObject<HTMLDivElement | null>; onClose: () => void; onDismiss: () => void;
}) {
  useEffect(() => {
    const background = [document.querySelector('main'), document.querySelector('footer')];
    background.forEach(node => { if (node) node.inert = open; });
    document.body.classList.toggle('menu-open', open);
    if (open) panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    return () => {
      background.forEach(node => { if (node) node.inert = false; });
      document.body.classList.remove('menu-open');
    };
  }, [open, panelRef]);

  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    const hash = event.currentTarget.hash;
    if (!hash) return;
    event.preventDefault();
    [document.querySelector('main'), document.querySelector('footer')].forEach(node => { if (node) node.inert = false; });
    document.body.classList.remove('menu-open');
    onClose();
    scrollToHash(hash);
  };

  return (
    <div className="menu-sheet" id="menu" ref={panelRef} hidden={!open}>
      <div className="menu-scrim" aria-hidden="true" onClick={onDismiss} />
      <div className="container">
        <nav className="menu-panel" aria-label={menu.label}>
          <p className="label menu-eyebrow">{menu.label}</p>
          <ul className="menu-links">
            {landingNav.map((item, i) => (
              <li key={item.href}>
                <a href={item.href} onClick={go}>
                  <span className="menu-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span>{item.label}</span><ArrowDown aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <a className="btn btn-graphit menu-cta" href="#warteliste" onClick={go}>{cta.waitlist}<ArrowUpRight aria-hidden="true" /></a>
        </nav>
      </div>
    </div>
  );
}
