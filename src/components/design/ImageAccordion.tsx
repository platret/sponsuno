// Construct Design · image-accordion (installed 2026-12-07 for Sponsuno option 3, «Erfolge, die man teilt»). Its motion
// is tuned by hand: the physics (spring, uncover trick, drift, creep, staggered caption) are the original's. Made
// Sponsuno's: three of the site's own photographs with title and text instead of places and fares, fluid width
// (measured) instead of a fixed 396 px, no sound, no autoplay (a control that opens itself is a demo, not a page), and
// on a phone the strips stack as plain open cards. https://www.tobiadonadon.com/projects/construct/design?block=image-accordion

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';

export type Strip = {
  id: string;
  title: string;
  short: string; // up the side of a closed strip
  text: string;
  alt: string;
  src: string; // fallback image
  srcSet?: string; // AVIF sources
};

const GAP = 8;
const GROW = 3.2;

export default function ImageAccordion({ strips, label }: { strips: Strip[]; label: string }) {
  const n = strips.length;
  const [open, setOpen] = useState(0);
  const [width, setWidth] = useState(1100);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The open strip's width: every strip lays its photograph out this wide, so a growing strip uncovers it
  const full = ((width - (n - 1) * GAP) * GROW) / (GROW + n - 1);

  const show = useCallback((i: number) => setOpen(i), []);

  const onKey = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    let j: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = n - 1;
    if (j === null) return;
    e.preventDefault();
    buttons.current[j]?.focus();
  };

  return (
    <div
      ref={root}
      className="ia"
      role="group"
      aria-label={label}
      style={{ '--ia-full': `${full.toFixed(1)}px`, '--ia-grow': GROW } as CSSProperties}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--ia-px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        e.currentTarget.style.setProperty('--ia-py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.setProperty('--ia-px', '0');
        e.currentTarget.style.setProperty('--ia-py', '0');
      }}
    >
      {strips.map((p, i) => (
        <button
          key={p.id}
          ref={(el) => { buttons.current[i] = el; }}
          type="button"
          className="ia-strip"
          data-open={i === open}
          tabIndex={i === open ? 0 : -1}
          aria-expanded={i === open}
          onPointerEnter={(e) => e.pointerType === 'mouse' && show(i)}
          onFocus={() => show(i)}
          onClick={() => show(i)}
          onKeyDown={(e) => onKey(e, i)}
        >
          <span className="ia-art">
            <span className="ia-drift">
              <picture>
                {p.srcSet && <source type="image/avif" srcSet={p.srcSet} sizes="(max-width: 720px) 100vw, 760px" />}
                <img className="ia-img" src={p.src} alt={p.alt} draggable={false} loading="lazy" decoding="async" />
              </picture>
            </span>
          </span>
          <span className="ia-shade" aria-hidden="true" />
          <span className="ia-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
          <span className="ia-side" aria-hidden="true">{p.short}</span>
          <span className="ia-cap">
            <span className="ia-title">{p.title}</span>
            <span className="ia-what">{p.text}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
