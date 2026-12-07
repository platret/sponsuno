import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { features } from '../content';
import { motionEnabled } from '../lib/motion';
import '../styles/sections/features.css';

const STEPS = features.items;
const N = STEPS.length;
// Per stage: how long it runs, then how long the line takes to the next one (the whole run stays under 5 s, WCAG 2.2.2)
const RUN_MS = 620;
const HOP_MS = 460;

type Hop = string; // an SVG path from one stop to the next
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * «So funktioniert es» (option 3, #ablauf), after Construct's routed-line taste (the process is the picture): one
 * hairline runs through four pills that alternate between two rows, joined by rounded right-angle steps, and ends on a
 * finished card. Each pill has three states with three shapes: waiting (outline, dim ring), running (Bernstein fill,
 * spinner), done (outline, tick). Under each pill its step in words. Once in view the run plays once by itself
 * (about 4.3 s); «Nochmals zeigen» plays it again. Without JS and under reduced motion every step is done and the
 * whole line drawn. The line is measured from the pills (it follows the layout: two rows on wide screens, one column on
 * narrow ones).
 */
export function Features() {
  const box = useRef<HTMLDivElement>(null);
  const pills = useRef<(HTMLSpanElement | null)[]>([]);
  const finish = useRef<HTMLDivElement>(null);
  const [hops, setHops] = useState<{ d: Hop[]; w: number; h: number }>({ d: [], w: 0, h: 0 });
  // stage: how far the run is. 2k = stage k running, 2k+1 = stage k done and the line on its way to k+1.
  // 2N = all done. Starts all done (the server's and the still picture).
  const [stage, setStage] = useState(2 * N);
  const timers = useRef<number[]>([]);

  const measure = useCallback(() => {
    const root = box.current;
    if (!root) return;
    const o = root.getBoundingClientRect();
    const rects = [...pills.current, finish.current].map((el) => el!.getBoundingClientRect());
    const r = 14;
    const d = rects.slice(0, -1).map((a, i) => {
      const b = rects[i + 1];
      const across = b.left >= a.right - 1;
      if (across) {
        // right edge of A to left edge of B, one step down or up halfway
        const x1 = a.right - o.left, y1 = a.top + a.height / 2 - o.top;
        const x2 = b.left - o.left, y2 = b.top + b.height / 2 - o.top;
        if (Math.abs(y2 - y1) < 2) return `M${x1} ${y1} H${x2}`;
        const mx = (x1 + x2) / 2, s = y2 > y1 ? 1 : -1, rr = Math.min(r, Math.abs(y2 - y1) / 2, (x2 - x1) / 2);
        return `M${x1} ${y1} H${mx - rr} Q${mx} ${y1} ${mx} ${y1 + s * rr} V${y2 - s * rr} Q${mx} ${y2} ${mx + rr} ${y2} H${x2}`;
      }
      // stacked: straight down from the pill's dot
      const x = a.left + 20 - o.left;
      return `M${x} ${a.bottom - o.top} V${b.top - o.top}`;
    });
    setHops({ d, w: o.width, h: o.height });
  }, []);

  useIsoLayout(() => {
    measure();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (box.current) ro?.observe(box.current);
    document.fonts?.ready.then(measure);
    return () => ro?.disconnect();
  }, [measure]);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const play = useCallback(() => {
    clear();
    if (!motionEnabled()) { setStage(2 * N); return; }
    setStage(0);
    let t = 0;
    for (let s = 1; s <= 2 * N; s++) {
      t += s % 2 ? RUN_MS : HOP_MS;
      timers.current.push(window.setTimeout(() => setStage(s), t));
    }
  }, []);

  // Wait (steps shown as waiting) until the section is in view, then play once
  useEffect(() => {
    const root = box.current;
    if (!root || !motionEnabled() || typeof IntersectionObserver === 'undefined') return;
    setStage(-1);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      play();
    }, { rootMargin: '0px 0px -35% 0px' });
    io.observe(root);
    return () => { io.disconnect(); clear(); };
  }, [play]);

  const state = (i: number) => (stage >= 2 * i + 1 ? 'done' : stage === 2 * i ? 'running' : 'waiting');
  const hopDrawn = (i: number) => stage >= 2 * i + 1;

  return (
    <section className="section fx" id="ablauf" aria-labelledby="fx-title" data-header-dark="">
      <div className="container fx-top">
        <div className="fx-head" data-reveal="" data-scroll="rise">
          <p className="label">{features.label}</p>
          <h2 id="fx-title">{features.title}</h2>
          <p className="section-intro">{features.intro}</p>
        </div>
        <button type="button" className="fx-replay" onClick={play}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3 2.5v2.8h2.8" /></svg>
          {features.replay}
        </button>
      </div>
      <div className="container">
        <div className="fx-route" ref={box}>
          <svg className="fx-lines" width={hops.w} height={hops.h} viewBox={`0 0 ${hops.w || 1} ${hops.h || 1}`} aria-hidden="true">
            {hops.d.map((d, i) => <path key={'b' + i} className="fx-base" d={d} />)}
            {hops.d.map((d, i) => (
              <path key={'a' + i} className={`fx-lit${hopDrawn(i) ? ' is-on' : ''}`} d={d} pathLength={1} style={{ transitionDuration: `${HOP_MS}ms` }} />
            ))}
          </svg>
          <ol className="fx-steps" role="list">
            {STEPS.map((step, i) => {
              const s = state(i);
              return (
                <li className={`fx-step is-${s}`} key={step.title}>
                  <span className="fx-pill" ref={(el) => { pills.current[i] = el; }}>
                    <span className="fx-dot" aria-hidden="true">
                      {s === 'running' ? <i className="fx-spin" /> : s === 'done'
                        ? <svg viewBox="0 0 16 16"><path d="M4.5 8.4l2.3 2.2 4.7-4.9" /></svg>
                        : String(i + 1)}
                    </span>
                    <span className="fx-pill-t">{features.stages[i]}</span>
                  </span>
                  <h3 className="fx-title">{step.title}</h3>
                  <p className="fx-text">{step.text}</p>
                </li>
              );
            })}
          </ol>
          <div className={`fx-finish${stage >= 2 * N ? ' is-on' : ''}`} ref={finish}>
            <span className="fx-finish-tag">{features.finish.tag}</span>
            <b>{features.finish.title}</b>
            <span>{features.finish.text}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
