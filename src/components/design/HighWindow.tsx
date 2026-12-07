// Construct Design · high-window (installed 2026-12-07 for the option 2 landing page; only change: the optional
// pointerTarget prop, so the light follows the pointer over the whole panel and not only over the bare background).
// Construct Design · high-window. Its motion is tuned by hand: leave the physics. https://www.tobiadonadon.com/projects/construct/design?block=high-window

/**
 * HIGH WINDOW
 *
 * Light rays: shafts of daylight falling into a dark room from a window you
 * cannot see, somewhere above the frame. The shafts open and close as the
 * air moves, and dust turns in them, bright only where a shaft passes. Move
 * the pointer and the window slides with it: the whole fan of light swings
 * to follow you, and the dust near your hand lights up.
 *
 * It is a background: it fills its parent (width and height 100%), and
 * anything you pass as children sits on top of it.
 *
 * One file, React only. Paste it anywhere in a React 18+ project.
 *
 *   <section style={{ position: "relative", height: 560 }}>
 *     <HighWindow tone="#ffd9a3">
 *       <h1>Your headline</h1>
 *     </HighWindow>
 *   </section>
 *
 * Props
 *   tone      the colour of the light                     "#ffd9a3"
 *   ground    the dark of the room                        "#090c10"
 *   spread    how wide each shaft is; smaller = more,     1
 *             thinner shafts
 *   speed     how fast the air moves; 0 holds it still    1
 *   label     if given, it is announced as an image; without it the
 *             background is hidden from screen readers (it is decoration)
 *   children  what sits on top
 *
 * Drawn with one WebGL fragment shader (no library). 30 frames a second,
 * 1.5× pixel density at most, paused off screen and in a hidden tab. If
 * WebGL is refused, a still CSS gradient in the same colours stays.
 * Reduced motion: one still frame; the window still slides with the
 * pointer, without easing.
 */

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";

type Props = {
  tone?: string;
  ground?: string;
  spread?: number;
  speed?: number;
  label?: string;
  children?: ReactNode;
  /** Sponsuno: the element whose pointer moves the light (default: the box itself) */
  pointerTarget?: RefObject<HTMLElement | null>;
};

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_t;
uniform vec3 u_ptr;   // pointer x, y (0..1) and how present it is
uniform float u_dpr;
uniform vec3 u_tone, u_ground;
uniform float u_spread;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float n1(float x) { return noise(vec2(x, 3.7)); }

void main() {
  float asp = u_res.x / u_res.y;
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = vec2((uv.x - .5) * asp, uv.y);       // y: 0 at the floor, 1 at the top
  float t = u_t * .22;

  // The window sits above the frame. Left alone it drifts a little; with a
  // pointer in the room, it slides to stand over it.
  vec2 m = vec2((u_ptr.x - .5) * asp, u_ptr.y);
  float home = -.42 * asp + .08 * sin(t * .5);
  vec2 src = vec2(mix(home, m.x * 1.25, u_ptr.z), 1.42);

  vec2 d = p - src;
  float ang = atan(d.x, -d.y);                  // 0 is straight down
  float dist = length(d);

  // Shafts: three layers of noise read along the angle, each drifting at its
  // own pace, so gaps open and close.
  float k = 1. / max(.25, u_spread);
  float shaft = .58 * n1(ang * 13. * k + t * .35) + .30 * n1(ang * 31. * k - t * .5 + 9.) + .12 * n1(ang * 77. * k + t * .9 + 4.);
  shaft = smoothstep(.42, .70, shaft);

  // The fan leans toward the middle of the room, and thins with distance.
  float lean = clamp(-src.x * .55, -.6, .6);
  float fan = exp(-pow((ang - lean) / .46, 2.));
  float fall = exp(-dist * .62) * 1.75;
  float lum = shaft * fan * fall;
  lum = lum * lum * 1.15 + lum * .25;           // bright cores, dark between
  lum += .7 * exp(-dist * dist / .1) * fan;    // the glare of the window itself

  // Dust: specks adrift on a loose grid, lit only inside a shaft; the ones
  // near the pointer catch more of it.
  vec2 g = p * 16. + vec2(t * .45, -t * .7);
  vec2 id = floor(g);
  vec2 o = (vec2(hash(id), hash(id + 7.3)) - .5) * .7;
  float px = length(fract(g) - .5 - o) / 16. * u_res.y / u_dpr;   // distance to the speck, in px
  float speck = smoothstep(1.1 + 1.2 * hash(id + 5.9), .2, px) * step(.5, hash(id + 3.1));
  speck *= .55 + .45 * sin(u_t * 1.3 + hash(id + 1.7) * 40.);
  float near = u_ptr.z * exp(-dot(p - m, p - m) / .05);
  lum += speck * (shaft * fan * fall * 1.6 + near * 1.1);
  lum += near * .1 * shaft;

  vec3 col = u_ground + u_tone * lum + vec3(1.) * max(0., lum - .75) * .35;
  col += u_tone * .05 * (1. - uv.y) * (1. - uv.y); // a breath of it reaching the floor
  col = 1. - exp(-col * 1.3);
  col += (hash(gl_FragCoord.xy) - .5) * .018;
  gl_FragColor = vec4(col, 1.);
}
`;

export default function HighWindow({ tone = "#ffd9a3", ground = "#090c10", spread = 1, speed = 1, label, children, pointerTarget }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // What the loop reads on every frame, so a prop change never restarts it.
  const live = useRef<Frame>({ speed, uniforms: {} });
  live.current = { speed, uniforms: { u_tone: rgb(tone, "#ffd9a3"), u_ground: rgb(ground, "#090c10"), u_spread: spread } };
  const scene = useRef<ReturnType<typeof run> | null>(null);

  useEffect(() => {
    if (!box.current || !canvas.current) return;
    const s = (scene.current = run(box.current, canvas.current, FRAG, () => live.current, pointerTarget?.current ?? box.current, 11));
    return () => {
      scene.current = null;
      s.stop();
    };
  }, []);
  useEffect(() => scene.current?.redraw());

  // The still picture behind the canvas: what shows before the first frame,
  // and for good if WebGL is refused.
  const still = `conic-gradient(from 148deg at 18% -30%, transparent 0deg, color-mix(in srgb, ${tone} 34%, transparent) 9deg, transparent 15deg, color-mix(in srgb, ${tone} 22%, transparent) 24deg, transparent 31deg, color-mix(in srgb, ${tone} 30%, transparent) 40deg, transparent 52deg), ${ground}`;

  return (
    <>
      <style>{css}</style>
      <div
        ref={box}
        className="hw"
        style={{ "--hw-still": still } as CSSProperties}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label || children ? undefined : true}
      >
        <canvas ref={canvas} className="hw-canvas" aria-hidden />
        {children ? <div className="hw-over">{children}</div> : null}
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- runtime
   The small WebGL loop this background runs on: one triangle that covers the
   box, one fragment shader. It draws 30 frames a second at no more than 1.5×
   pixel density, only while the box is on screen and the tab is visible;
   holds one still frame under reduced motion; leaves the CSS gradient behind
   the canvas showing if WebGL is refused or lost; and gives its context back
   when the component unmounts. The context is only asked for the first time
   the box is actually seen. */
type Uniform = number | readonly number[];
// Canvases whose context was handed back, and the handle that can ask for it again.
const released = new WeakMap<HTMLCanvasElement, WEBGL_lose_context>();
type Frame = { speed: number; uniforms: Record<string, Uniform> };

function run(el: HTMLElement, cv: HTMLCanvasElement, frag: string, read: () => Frame, target: HTMLElement, still: number) {
  let gl: WebGLRenderingContext | null = null;
  let prog: WebGLProgram | null = null;
  let buf: WebGLBuffer | null = null;
  const loc = new Map<string, WebGLUniformLocation | null>();
  let raf = 0;
  let last = 0;
  let clock = still; // seconds of motion; only advances while running
  let seen = false;
  let refused = false;
  // The pointer in 0…1 of the box (y up), eased. `on` is how present it is.
  const p = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0, on: 0, onT: 0 };
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const build = () => {
    try {
      gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power" });
    } catch {
      gl = null;
    }
    const g = gl;
    if (!g) return false;
    if (g.isContextLost()) {
      // This canvas was used before and gave its context back (React re-ran
      // the effect on the same element): ask for it again and wait.
      gl = null;
      try {
        const ext = released.get(cv);
        if (!ext) return false;
        released.delete(cv);
        ext.restoreContext(); // "webglcontextrestored" brings us back here
        return null;
      } catch {
        return false;
      }
    }
    const compile = (type: number, src: string) => {
      const s = g.createShader(type);
      if (!s) return null;
      g.shaderSource(s, src);
      g.compileShader(s);
      if (g.getShaderParameter(s, g.COMPILE_STATUS)) return s;
      console.warn(g.getShaderInfoLog(s));
      return null;
    };
    const vs = compile(g.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}");
    const fs = compile(g.FRAGMENT_SHADER, frag);
    prog = g.createProgram();
    if (!vs || !fs || !prog) return false;
    g.attachShader(prog, vs);
    g.attachShader(prog, fs);
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return false;
    g.useProgram(prog);
    buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const a = g.getAttribLocation(prog, "a");
    g.enableVertexAttribArray(a);
    g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    loc.clear();
    return true;
  };

  const set = (name: string, v: Uniform) => {
    if (!gl || !prog) return;
    let l = loc.get(name);
    if (l === undefined) loc.set(name, (l = gl.getUniformLocation(prog, name)));
    if (!l) return;
    if (typeof v === "number") gl.uniform1f(l, v);
    else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
    else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
  };

  const draw = () => {
    if (!gl) return;
    const f = read();
    set("u_res", [cv.width, cv.height]);
    set("u_t", clock);
    set("u_ptr", [p.x, p.y, p.on]);
    set("u_vel", [p.vx, p.vy]);
    set("u_dpr", cv.width / Math.max(1, el.clientWidth));
    for (const k in f.uniforms) set(k, f.uniforms[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cv.dataset.on = "1";
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (now - last < 31) return; // 30 frames a second is plenty for a background
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock += dt * read().speed;
    const e = 1 - Math.exp(-dt * 7);
    const x0 = p.x;
    const y0 = p.y;
    p.x += (p.tx - p.x) * e;
    p.y += (p.ty - p.y) * e;
    p.vx += ((p.x - x0) / dt - p.vx) * e;
    p.vy += ((p.y - y0) / dt - p.vy) * e;
    p.on += (p.onT - p.on) * (1 - Math.exp(-dt * (p.onT > p.on ? 6 : 2.2)));
    draw();
  };

  const size = () => {
    const d = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(el.clientWidth * d));
    const h = Math.max(1, Math.round(el.clientHeight * d));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    gl?.viewport(0, 0, w, h);
    if (!raf) draw();
  };

  // Run only when it can be seen; with reduced motion, draw on demand.
  const sync = () => {
    if (seen && !gl && !refused) {
      const ok = build();
      if (ok) size();
      else {
        if (ok === false) refused = true; // the CSS gradient stays
        gl = null;
      }
    }
    const go = seen && !document.hidden && !motion.matches && !!gl;
    if (go && !raf) {
      last = performance.now() - 34;
      raf = requestAnimationFrame(frame);
    } else if (!go && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!raf) draw();
  };

  const aim = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    p.tx = (e.clientX - r.left) / Math.max(1, r.width);
    p.ty = 1 - (e.clientY - r.top) / Math.max(1, r.height);
    if (p.on < 0.02 || !raf) {
      p.x = p.tx; // arrive where the pointer is, not from the middle
      p.y = p.ty;
    }
    p.onT = 1;
    if (!raf) {
      p.on = 1;
      draw();
    }
  };
  const away = () => {
    p.onT = 0;
    if (!raf) {
      p.on = 0;
      draw();
    }
  };
  const up = (e: PointerEvent) => e.pointerType === "touch" && away();
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
    gl = null;
    delete cv.dataset.on;
  };
  const back = () => sync();

  const ro = new ResizeObserver(size);
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    sync();
  });
  io.observe(el);
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  target.addEventListener("pointermove", aim);
  target.addEventListener("pointerdown", aim);
  target.addEventListener("pointerup", up);
  target.addEventListener("pointerleave", away);
  target.addEventListener("pointercancel", away);
  cv.addEventListener("webglcontextlost", lost);
  cv.addEventListener("webglcontextrestored", back);

  return {
    /** Repaint once (a prop changed while it is holding still). */
    redraw: () => {
      if (!raf) draw();
    },
    stop: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      target.removeEventListener("pointermove", aim);
      target.removeEventListener("pointerdown", aim);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointerleave", away);
      target.removeEventListener("pointercancel", away);
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("webglcontextrestored", back);
      if (gl) {
        gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
        // Hand the context back now, not at garbage collection. (Accepting
        // the loss is what lets a later mount on this element restore it.)
        cv.addEventListener("webglcontextlost", (e) => e.preventDefault(), { once: true });
        const ext = gl.getExtension("WEBGL_lose_context");
        if (ext) {
          released.set(cv, ext);
          ext.loseContext();
        }
        gl = null;
        delete cv.dataset.on;
      }
    },
  };
}

/** "#1fb89a" → [r, g, b] in 0…1. Anything unreadable becomes the fallback. */
function rgb(hex: string, fallback: string): [number, number, number] {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim()) ?? /^#?([0-9a-f]{6})$/i.exec(fallback);
  let s = m ? m[1] : "ffffff";
  if (s.length === 3) s = s.replace(/./g, "$&$&");
  const n = parseInt(s, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const css = `
.hw {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 120px;
  overflow: hidden;
  isolation: isolate;
  background: var(--hw-still);
}
.hw-canvas {
  position: absolute; inset: 0;
  width: 100%; height: 100%;
  display: block;
  opacity: 0;
  transition: opacity .5s ease;
}
.hw-canvas[data-on="1"] { opacity: 1; }
.hw-over { position: relative; z-index: 1; width: 100%; height: 100%; }
@media (prefers-reduced-motion: reduce) { .hw-canvas { transition: none; } }
`;
