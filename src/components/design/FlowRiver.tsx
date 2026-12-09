import { useEffect, useRef, useState } from 'react';
import { motionEnabled } from '../../lib/motion';

/**
 * The waitlist panel's closing ground (option 5, 2026-12-09, owner: a gradient from Construct in place of the Bernstein
 * ribs): the river of Construct Design's `flow-card`, made Sponsuno's. Soft bands from Tintenblau through Bernstein drift
 * slowly under a fine grain, rising from the panel's lower edge and fading into the Tintenblau above (waitlist.css).
 *
 * Drawn in code: a 52 × 50 canvas, one palette lookup per pixel, about thirty times a second, scaled up and blurred by
 * CSS. Started from an effect (SSR-safe; without JS a still CSS glow shows). Stops off screen and when the tab is hidden;
 * under reduced motion it draws one still frame. It moves for longer than 5 s, so a round toggle pauses it (WCAG 2.2.2).
 * Taken out of the card: chip, title, sound, pointer and press rings (calm first: it is a ground, not a toy).
 */

const RW = 52;
const RH = 50;
type Stop = [number, string];
// Tintenblau #1A2B40, Tinte 2 #2A3E57, Bernstein #F2873A, Bernstein hell #F59650, Bernstein dunkel #904513
const STOPS: Stop[] = [
  [0, '#F2873A'], [0.14, '#F59650'], [0.27, '#D06A2C'], [0.38, '#904513'], [0.48, '#3D3A46'],
  [0.58, '#1A2B40'], [0.68, '#2A3E57'], [0.78, '#5B5A63'], [0.89, '#E39A5C'], [1, '#F2873A'],
];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function makeLut(stops: Stop[]): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const p = i / 255;
    let k = 0;
    while (k < stops.length - 2 && p > stops[k + 1][0]) k++;
    const a = stops[k], b = stops[k + 1];
    let f = clamp((p - a[0]) / (b[0] - a[0] || 1), 0, 1);
    f = f * f * (3 - 2 * f);
    const ca = hex(a[1]), cb = hex(b[1]);
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = ca[c] + (cb[c] - ca[c]) * f;
  }
  return lut;
}

export function FlowRiver({ pauseLabel }: { pauseLabel: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [moving, setMoving] = useState(false);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const lut = makeLut(STOPS);
    const img = ctx.createImageData(RW, RH);
    const px = img.data;
    const asp = RH / RW;
    let clock = 7.3;
    const draw = (t: number) => {
      let o = 0;
      for (let j = 0; j < RH; j++) {
        const v = (j / (RH - 1)) * asp;
        for (let i = 0; i < RW; i++) {
          const u = i / (RW - 1);
          const qx = u + 0.17 * Math.sin(2.1 * v + t * 0.21) + 0.07 * Math.sin(4.3 * u - t * 0.13);
          const qy = v + 0.15 * Math.sin(1.7 * u - t * 0.17) + 0.06 * Math.sin(3.9 * v + t * 0.11);
          let f = 0.62 * qx - 0.84 * qy + 0.2 * Math.sin(2.4 * qx + 1.3 * qy + t * 0.09) + t * 0.03;
          f -= Math.floor(f);
          const c = ((f * 255) | 0) * 3;
          px[o++] = lut[c];
          px[o++] = lut[c + 1];
          px[o++] = lut[c + 2];
          px[o++] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    };
    draw(clock);
    setDrawn(true);
    if (!motionEnabled()) return;
    setMoving(true);

    let raf = 0, last = 0, acc = 0, seen = false;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!last) last = now;
      acc += Math.min(0.05, (now - last) / 1000);
      last = now;
      if (acc < 1 / 31) return; // thirty frames a second is plenty for something this slow
      if (!pausedRef.current) { clock += acc * 0.9; draw(clock); }
      acc = 0;
    };
    const run = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (seen && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    io.observe(cv);
    document.addEventListener('visibilitychange', run);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', run);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div className="wl-river" aria-hidden="true">
        <canvas ref={canvas} className={drawn ? 'is-on' : undefined} width={RW} height={RH} />
        <span className="wl-grain" />
      </div>
      {moving && (
        <button type="button" className="wl-pause" aria-label={pauseLabel} aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
          {paused
            ? <svg viewBox="0 0 16 16" aria-hidden="true"><path className="is-play" d="M5 3.5v9l7.5-4.5z" /></svg>
            : <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5v9M10.5 3.5v9" /></svg>}
        </button>
      )}
    </>
  );
}
