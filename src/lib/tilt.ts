// Cards that lean towards the pointer (option 2, third pass 2026-12-07; feedback: option 1 felt more alive under the
// pointer). The lean and its easing are Construct Design's «Tilt stats» (each frame 9 % of the way to the target, a
// lift towards the viewer near the pointer), applied to the landing page cards marked data-tilt="<degrees>".
// It writes the independent `rotate` and `translate` properties, so the cards' own transform (the scroll-driven rise,
// the reveal) keeps working. The parent lists carry the perspective (site.css). Only with a fine pointer that hovers
// and html.motion; one rAF loop that runs only while a card is moving.

import { motionEnabled } from './motion';

type State = { rx: number; ry: number; z: number; tx: number; ty: number; tz: number };

export function observeTilt(root: Document | HTMLElement = document): () => void {
  if (!motionEnabled() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  const live = new Map<HTMLElement, State>();
  let active: HTMLElement | null = null;
  let raf = 0;

  const state = (el: HTMLElement) => {
    let s = live.get(el);
    if (!s) live.set(el, (s = { rx: 0, ry: 0, z: 0, tx: 0, ty: 0, tz: 0 }));
    return s;
  };
  const release = (el: HTMLElement | null) => {
    if (!el) return;
    const s = state(el);
    s.tx = 0; s.ty = 0; s.tz = 0;
  };

  const frame = () => {
    raf = 0;
    live.forEach((s, el) => {
      s.rx += (s.tx - s.rx) * 0.09;
      s.ry += (s.ty - s.ry) * 0.09;
      s.z += (s.tz - s.z) * 0.09;
      const a = Math.hypot(s.rx, s.ry);
      if (a < 0.02 && s.z < 0.005 && !s.tx && !s.ty && !s.tz) {
        el.style.removeProperty('rotate');
        el.style.removeProperty('translate');
        el.style.removeProperty('--lz');
        live.delete(el);
        return;
      }
      el.style.rotate = a < 0.001 ? '' : `${(s.rx / a).toFixed(3)} ${(s.ry / a).toFixed(3)} 0 ${a.toFixed(2)}deg`;
      el.style.translate = `0 ${(-s.z * 8).toFixed(1)}px`;
      el.style.setProperty('--lz', s.z.toFixed(3));
    });
    if (live.size) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-tilt]') ?? null;
    if (el !== active) { release(active); active = el; }
    if (el) {
      const r = el.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1; // -1 … 1
      const ny = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
      const max = Number(el.dataset.tilt) || 8;
      const s = state(el);
      s.tx = -ny * max; // the face turns up, down or sideways to look at the pointer
      s.ty = nx * max;
      s.tz = 1;
    }
    kick();
  };
  const onLeave = () => { release(active); active = null; kick(); };

  root.addEventListener('pointermove', onMove as EventListener, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  return () => {
    cancelAnimationFrame(raf);
    root.removeEventListener('pointermove', onMove as EventListener);
    document.documentElement.removeEventListener('pointerleave', onLeave);
  };
}
