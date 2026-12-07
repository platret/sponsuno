// Construct Design · prism-footer (installed 2026-12-07 as the landing page footer of option 2). Its motion is tuned by
// hand: leave the physics. https://www.tobiadonadon.com/projects/construct/design?block=prism-footer
//
// Made Sponsuno's (nothing in the motion or timing changed): a «sponsuno» palette (Bernstein, Tintenblau, Tinte 2,
// Schiefer blue, Bernstein dunkel) and the sky in Papier to a warm Hafer instead of white to blush; Tintenblau ink and
// DM Sans; an optional `logo` (the wordmark SVG) in place of the Halden mark; links without href render as text,
// links can open in a new tab; `credit` is optional; text never smaller than 13 to 14 px in the wide layout; it
// stacks under 720 px instead of 520 px (with fit={false}).

/**
 * PRISM FOOTER
 *
 * A site footer on a pale sky that warms from white to blush, over a range of soft colour hills (magenta on
 * the left, a violet peak, a blue ridge on the right, an olive band with a yellow glint, a red and ember
 * base) printed with a coarse, living pixel grain. Top left: the Halden Labs mark and name, a two-line
 * tagline and four square social buttons (X, Instagram, LinkedIn, YouTube). Top right: four link columns
 * (Product, Company, Resources, Legal). Under a hairline: the copyright on the left, the credit on the right.
 *
 * The hills are one WebGL scene: their ridges breathe and their colours slowly flow along them, and the grain
 * reshuffles twelve times a second like film. Links underline with a line that slides in from the left and
 * out to the right; social buttons lift. Left alone, a soft underline walks through the links so a still
 * shows it alive (set autoplay={false} on a live site if you prefer it quiet).
 *
 * Built for a real page: it is full width and keeps the reference's 1200 x 740 picture, laid out in container
 * units, so the whole wide footer scales as one composition down to any width (fit, the default). With
 * fit={false} it stacks for phones (two link columns, the hills underneath).
 *
 * Props
 *   brand       the name beside the mark                                       "Halden Labs"
 *   logo        Sponsuno: shown in place of the mark and the name             none
 *   home        Sponsuno: where the logo links                                 "#"
 *   tagline     the line under the name                                        "Join thousands of teams..."
 *   columns     link columns, [{ title, links: [{ label, href, newTab }] }]    Product, Company, Resources, Legal
 *   socials     [{ kind: "x" | "instagram" | "linkedin" | "youtube", href }]   all four, href "#"
 *   copyright   bottom left                                                    "© 2026 Halden Labs, Inc. All rights reserved."
 *   credit      bottom right, { text, label, href }                            "Designed with" + "Construct"
 *   palette     the hills: "dawn" (magenta, red, violet), "tide", "ember", "sponsuno"   "dawn"
 *   grain       strength of the pixel grain, 0 to 2                            1
 *   speed       how fast the hills flow, 0 (still) to 2                        1
 *   layout      "auto", "wide" or "stacked"                                    "auto"
 *   fit         scale the wide composition to any width; false lets            true
 *               "auto" stack under 720px
 *   autoplay    the underline walks the links while nobody touches it          true
 *   sound       a soft tick on clicks (only after a first click)               true
 *   onNavigate  called with the label and href of a clicked link               none
 *
 * Keys: every link and button is a normal tab stop with a visible focus underline. Reduced motion: one still
 * frame of the hills, no walking underline, no lift.
 */
import { useEffect, useRef, type CSSProperties, type MouseEvent as RMouseEvent, type ReactNode } from "react";

type Social = "x" | "instagram" | "linkedin" | "youtube";
export type PrismFooterLink = { label: string; href?: string; newTab?: boolean; /** Sponsuno: extra words for screen readers only */ hint?: string };
export type PrismFooterColumn = { title: string; links: PrismFooterLink[] };

export type PrismFooterProps = {
  brand?: string;
  logo?: ReactNode;
  home?: string;
  tagline?: string;
  columns?: PrismFooterColumn[];
  socials?: { kind: Social; href?: string }[];
  copyright?: ReactNode;
  credit?: { text: string; label: string; href?: string } | null;
  palette?: "dawn" | "tide" | "ember" | "sponsuno";
  grain?: number;
  speed?: number;
  layout?: "auto" | "wide" | "stacked";
  fit?: boolean;
  autoplay?: boolean;
  sound?: boolean;
  onNavigate?: (label: string, href: string) => void;
};

const L = (...labels: string[]): PrismFooterLink[] => labels.map((label) => ({ label, href: "#" }));
const COLUMNS: PrismFooterColumn[] = [
  { title: "Product", links: L("Features", "Integrations", "Pricing", "Changelog", "Roadmap", "Security") },
  { title: "Company", links: L("About Us", "Careers", "Press Kit", "Partners", "Contact") },
  { title: "Resources", links: L("Journal", "Documentation", "API Reference", "Help Center", "Community", "Tutorials", "Live Sessions") },
  { title: "Legal", links: L("Privacy Policy", "Terms of Service", "Cookie Policy", "Compliance", "Sitemap") },
];
const SOCIALS: { kind: Social; href?: string }[] = [{ kind: "x" }, { kind: "instagram" }, { kind: "linkedin" }, { kind: "youtube" }];
const SOCIAL_NAME: Record<Social, string> = { x: "X", instagram: "Instagram", linkedin: "LinkedIn", youtube: "YouTube" };
const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

/** five hill colours: magenta, red, violet, blue, olive (by their place in the dawn palette) */
const PALETTES: Record<string, string[]> = {
  dawn: ["#ee2e9a", "#e8402a", "#7f63d6", "#4a5ad0", "#6b6a34"],
  tide: ["#2fa7c9", "#1f6fd1", "#5b7be0", "#1aa38f", "#b9a23a"],
  ember: ["#f0607a", "#f06a1c", "#c2477e", "#9a3fb8", "#c99a2e"],
  // Sponsuno: Bernstein on the left, Tintenblau base, Tinte 2 peak, Schiefer blue ridge, Bernstein dunkel band
  sponsuno: ["#F2873A", "#1A2B40", "#2A3E57", "#6C819B", "#904513"],
};
const rgb = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

function Glyph({ k }: { k: Social }) {
  if (k === "x")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.6 2.4h3.3l7.5 11.2h-3.3z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M13 2.4 8.9 7M7.1 9 3 13.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  if (k === "instagram")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="2.5" y="2.5" width="11" height="11" rx="3.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="8" cy="8" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="11.4" cy="4.7" r=".8" fill="currentColor" />
      </svg>
    );
  if (k === "linkedin")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="3.6" cy="3.6" r="1.1" fill="currentColor" />
        <path d="M3.6 6.4v7M7 13.4V6.4M7 9.6c0-1.9 1.1-3.3 2.9-3.3 1.6 0 2.6 1 2.6 3v4.1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1.6" y="3.4" width="12.8" height="9.2" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6.7 6v4l3.4-2z" fill="currentColor" />
    </svg>
  );
}

/** the Halden mark: two leaning shards that meet in a bar, like an H cut from a hillside */
function Mark() {
  return (
    <svg className="prf-mark" viewBox="0 0 28 24" aria-hidden="true">
      <path d="M2 22 8.6 2h5.2L7.2 22z" />
      <path d="M14.2 22 20.8 2H26l-6.6 20z" />
      <path d="M7.4 9.6h13.2l-1.5 4.6H5.9z" opacity=".55" />
    </svg>
  );
}

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
// Sponsuno: the sky runs from Papier (.969,.957,.933) to a warm Hafer (.953,.875,.788); the haze over the peak is
// warm Hafer too. Everything else is the original scene.
const FRAG = `precision mediump float;
uniform vec2 R;uniform float T,G,Z;uniform vec3 cA,cB,cC,cD,cE;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float g(float x,float c,float w){float d=(x-c)/w;return exp(-d*d);}
float lay(float y,float r,float s){return smoothstep(r-s,r+s,y);}
void main(){
  vec2 uv=gl_FragCoord.xy/R;uv.y=1.-uv.y;
  float ar=(R.y/R.x)/(740./1200.);
  float x=.5+(uv.x-.5)/Z;float y=1.-(1.-uv.y)*ar/Z;
  float t=T;
  vec3 sky=mix(vec3(.969,.957,.933),vec3(.953,.875,.788),smoothstep(.12,.6,y));
  vec3 col=sky;float hill=0.;
  float r1=.64-.13*g(x,.37,.15)-.05*g(x,.84,.2)+.012*sin(x*7.+t*.31);
  float m1=lay(y,r1,.035);
  vec3 c1=mix(cC,cD,smoothstep(.3,.85,x+.08*sin(t*.2+y*6.)));
  c1=mix(c1,vec3(.97,.9,.82),.35*(1.-smoothstep(r1,r1+.14,y)));
  col=mix(col,c1,m1*.92);hill=max(hill,m1);
  float r2=.655+.1*smoothstep(.05,.55,x)+.014*sin(x*5.+t*.27+1.);
  float m2=lay(y,r2,.03)*(1.-smoothstep(.32,.62,x+.05*sin(t*.23)));
  vec3 c2=mix(cA,mix(cA,cC,.5),smoothstep(.05,.45,x+.06*sin(t*.3+y*9.)));
  col=mix(col,c2,m2*.95);hill=max(hill,m2);
  float r3=.71-.02*g(x,.8,.15)+.012*sin(x*6.+t*.22+2.);
  float m3=lay(y,r3,.03)*smoothstep(.5,.66,x);
  vec3 c3=mix(cD,mix(cC,cA,.35),smoothstep(.72,.9,y));
  col=mix(col,c3,m3*.9);hill=max(hill,m3);
  float r4=.705+.06*smoothstep(.2,.9,x)+.012*sin(x*8.+t*.35+3.);
  float m4=lay(y,r4,.025)*g(x,.55+.03*sin(t*.17),.3)*(1.-lay(y,r4+.12,.035));
  vec3 c4=mix(cE,cE*.75,smoothstep(r4,r4+.08,y));
  col=mix(col,c4,m4*.9);
  col+=vec3(1.,.95,.55)*.35*exp(-pow((y-r4-.006)/.008,2.))*g(x,.45+.05*sin(t*.25),.14)*m4;
  float r5=.805-.035*g(x,.2,.18)+.06*smoothstep(.45,1.,x)+.012*sin(x*4.5+t*.24+4.);
  float m5=lay(y,r5,.035);
  vec3 c5=mix(cB,mix(cB,cA,.25),.5+.5*sin(x*3.+t*.21));
  c5=mix(c5,cB*.74,smoothstep(r5+.05,r5+.22,y));
  col=mix(col,c5,m5);hill=max(hill,m5);
  col+=vec3(1.,.9,.85)*.18*exp(-pow((y-r5-.01)/.012,2.))*m5;
  col=mix(col,vec3(1.),.13*hill);
  float f=floor(t*12.);
  vec2 q=floor(gl_FragCoord.xy);
  float n=h(q+f*vec2(17.3,31.7));float n2=h(q*1.3+f*vec2(5.1,9.7));
  vec3 rn=vec3(h(q+f+.1),h(q+f+.2),h(q+f+.3))-.5;
  float a=mix(.06,.2,hill)*G;
  col+=(n-.5)*a+rn*a*.35;
  col=mix(col,vec3(1.),step(.955,n2)*.32*hill*G);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;

export default function PrismFooter({
  brand = "Halden Labs",
  logo,
  home = "#",
  tagline = "Join thousands of teams already using Halden Labs to make their workflow simpler.",
  columns = COLUMNS,
  socials = SOCIALS,
  copyright = "© 2026 Halden Labs, Inc. All rights reserved.",
  credit = { text: "Designed with", label: "Construct", href: "#" },
  palette = "dawn",
  grain = 1,
  speed = 1,
  layout = "auto",
  fit = true,
  autoplay = true,
  sound = true,
  onNavigate,
}: PrismFooterProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canRef = useRef<HTMLCanvasElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const live = useRef({ palette, grain, speed, autoplay, sound });
  live.current = { palette, grain, speed, autoplay, sound };
  const touch = useRef(-1e9);
  const kick = useRef<() => void>(() => {});
  const mode = layout === "wide" ? "wide" : layout === "stacked" ? "stacked" : fit ? "wide" : "auto";

  const tick = (f = 1400) => {
    if (!live.current.sound || document.documentElement.dataset.cdMute === "1") return;
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (ua && !ua.hasBeenActive) return;
    try {
      const W = window as Window & { webkitAudioContext?: typeof AudioContext };
      const C = window.AudioContext ?? W.webkitAudioContext;
      if (!C) return;
      const ctx = audio.current ?? (audio.current = new C());
      if (ctx.state === "suspended") void ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = "triangle";
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.045);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.05);
    } catch {
      /* no sound, no problem */
    }
  };
  useEffect(() => () => void audio.current?.close(), []);
  useEffect(() => kick.current(), [palette, grain, speed]);

  useEffect(() => {
    const root = rootRef.current;
    const cv = canRef.current;
    if (!root || !cv) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    let raf = 0;
    let vis = false;
    let dead = false;
    let drawn = false;
    let zoom = 1;
    let clock = 0;
    let last = performance.now();
    let walk = -1;
    let walkAt = 0;
    const links = () => Array.from(root.querySelectorAll<HTMLElement>(".prf-a"));
    let prog: WebGLProgram | null = null;
    const U: Record<string, WebGLUniformLocation | null> = {};
    if (gl) {
      const sh = (type: number, src: string) => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const vs = sh(gl.VERTEX_SHADER, VERT);
      const fs = sh(gl.FRAGMENT_SHADER, FRAG);
      prog = gl.createProgram();
      if (prog && vs && fs) {
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) prog = null;
      }
      if (prog) {
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        for (const k of ["R", "T", "G", "Z", "cA", "cB", "cC", "cD", "cE"]) U[k] = gl.getUniformLocation(prog, k);
      }
    }
    const size = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      // coarse cells on purpose: at most 420 across, drawn pixelated, so the grain reads as print
      const w = Math.max(64, Math.min(420, Math.round(r.width * Math.min(1.5, window.devicePixelRatio || 1))));
      const h = Math.max(40, Math.round((w * r.height) / r.width));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      zoom = getComputedStyle(cv.parentElement ?? root).getPropertyValue("--prf-stk").trim() === "1" ? 1.7 : 1;
    };
    const draw = () => {
      if (!gl || !prog) return;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(U.R, cv.width, cv.height);
      gl.uniform1f(U.T, clock);
      gl.uniform1f(U.G, Math.max(0, Math.min(2, live.current.grain)));
      gl.uniform1f(U.Z, zoom);
      const pal = (PALETTES[live.current.palette] ?? PALETTES.dawn).map(rgb);
      (["cA", "cB", "cC", "cD", "cE"] as const).forEach((k, i) => gl.uniform3fv(U[k], pal[i]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!drawn) {
        drawn = true;
        root.setAttribute("data-gl", "");
      }
    };
    const frame = (now: number) => {
      raf = 0;
      if (dead) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!reduce) clock += dt * Math.max(0, Math.min(2, live.current.speed));
      draw();
      // the demo underline walks the links while nobody touches the footer
      if (live.current.autoplay && !reduce && now - touch.current > 6000) {
        if (now - walkAt > 1500) {
          const all = links();
          all[walk]?.removeAttribute("data-demo");
          walk = all.length ? (walk + 1 + Math.floor(Math.random() * 5)) % all.length : -1;
          all[walk]?.setAttribute("data-demo", "");
          walkAt = now;
        }
      } else if (walk >= 0) {
        links()[walk]?.removeAttribute("data-demo");
        walk = -1;
      }
      if (vis && !document.hidden && !reduce) raf = requestAnimationFrame(frame);
    };
    kick.current = () => {
      if (dead) return;
      if (reduce) {
        size();
        draw();
        return;
      }
      if (!raf && vis && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      vis = e.isIntersecting;
      if (vis) kick.current();
    });
    io.observe(root);
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(cv);
    const onVis = () => !document.hidden && kick.current();
    document.addEventListener("visibilitychange", onVis);
    size();
    draw();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const go = (e: RMouseEvent<HTMLAnchorElement>, label: string, href: string) => {
    tick(1500);
    if (href === "#") e.preventDefault();
    onNavigate?.(label, href);
  };
  const pal = PALETTES[palette] ?? PALETTES.dawn;

  return (
    <div
      ref={rootRef}
      className="prf-root"
      data-l={mode}
      style={{ "--c1": pal[0], "--c2": pal[1], "--c3": pal[2], "--c4": pal[3] } as CSSProperties}
      onPointerMove={() => (touch.current = performance.now())}
      onFocus={() => (touch.current = performance.now())}
    >
      <style>{CSS}</style>
      <footer className="prf-box">
        <div className="prf-hills" aria-hidden="true" />
        <canvas ref={canRef} className="prf-cv" aria-hidden="true" />
        <div className="prf-in">
          <div className="prf-top">
            <div className="prf-brand">
              <a className="prf-logo" href={home} aria-label={logo ? brand : `${brand}, home`} onClick={(e) => go(e, brand, home)}>
                {logo ?? (
                  <>
                    <Mark />
                    <span>{brand}</span>
                  </>
                )}
              </a>
              <p className="prf-tag">{tagline}</p>
              {socials.length > 0 && (
                <ul className="prf-soc" aria-label="Social">
                  {socials.map((s) => (
                    <li key={s.kind}>
                      <a href={s.href ?? "#"} aria-label={`${brand} on ${SOCIAL_NAME[s.kind]}`} {...(s.href && s.href !== "#" ? NEW_TAB : {})} onClick={(e) => go(e, SOCIAL_NAME[s.kind], s.href ?? "#")}>
                        <Glyph k={s.kind} />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {columns.map((c) => (
              <nav className="prf-col" key={c.title} aria-label={c.title}>
                <h3>{c.title}</h3>
                <ul>
                  {c.links.map((l) => (
                    <li key={l.label}>
                      {l.href === undefined ? (
                        <span className="prf-txt">{l.label}</span>
                      ) : (
                        <a className="prf-a" href={l.href} {...(l.newTab ? NEW_TAB : {})} onClick={(e) => go(e, l.label, l.href ?? "#")}>
                          {l.label}
                          {l.hint && <span className="prf-sr">{l.hint}</span>}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="prf-rule" />
          <div className="prf-bot">
            <span>{copyright}</span>
            {credit && (
              <span>
                {credit.text}{" "}
                <a className="prf-a prf-u" href={credit.href ?? "#"} onClick={(e) => go(e, credit.label, credit.href ?? "#")}>
                  {credit.label}
                </a>
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

/* the phone layout, written once and used for layout="stacked" and, under 720px, for layout="auto" */
const STACK = `
$S .prf-box{aspect-ratio:auto;min-height:150cqi;--prf-stk:1}
$S .prf-in{position:relative;padding:34px 22px 0;padding-bottom:56cqi}
$S .prf-top{display:grid;grid-template-columns:1fr 1fr;gap:30px 18px}
$S .prf-brand{grid-column:1 / -1}
$S .prf-logo{font-size:22px;gap:9px}
$S .prf-mark{width:24px;height:21px}
$S .prf-tag{font-size:15px;line-height:1.45;margin-top:12px;max-width:320px}
$S .prf-soc{gap:8px;margin-top:20px}
$S .prf-soc a{width:44px;height:44px;border-radius:9px}
$S .prf-soc svg{width:16px;height:16px}
$S .prf-col h3{font-size:15px;margin-bottom:12px}
$S .prf-col ul{gap:9px}
$S .prf-col ul{font-size:15px}
$S .prf-rule{margin-top:30px}
$S .prf-bot{flex-direction:column;align-items:flex-start;gap:8px;font-size:14px;margin-top:16px}
`;

/* Sponsuno: ink Tintenblau #1A2B40, secondary text Schiefer #4A596D (4.5:1 and more on the Papier and Hafer sky),
   DM Sans; sizes in the wide layout never below 13 to 14 px */
const CSS = `
.prf-root{width:100%;container-type:inline-size;container-name:prf;position:relative;color:#1A2B40;font-family:var(--sans,"DM Sans",ui-sans-serif,system-ui,sans-serif);-webkit-font-smoothing:antialiased}
.prf-root *,.prf-root ::before,.prf-root ::after{box-sizing:border-box}
.prf-box{position:relative;display:block;width:100%;aspect-ratio:1200/740;overflow:hidden;background:#F7F4EE}
.prf-hills{position:absolute;inset:0;background:
radial-gradient(60% 30% at 37% 66%,color-mix(in srgb,var(--c3) 75%,#fff) 0%,transparent 70%),
radial-gradient(40% 26% at 85% 72%,color-mix(in srgb,var(--c4) 80%,#fff) 0%,transparent 70%),
radial-gradient(40% 30% at 6% 78%,var(--c1) 0%,transparent 72%),
radial-gradient(90% 30% at 50% 102%,var(--c2) 0%,color-mix(in srgb,var(--c2) 60%,transparent) 55%,transparent 80%),
linear-gradient(180deg,#F7F4EE 0%,#F5EEE4 30%,#F3E3D0 52%,#F1DCC6 100%)}
.prf-cv{position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated;opacity:0;transition:opacity .5s ease}
.prf-root[data-gl] .prf-cv{opacity:1}
.prf-in{position:absolute;inset:0;padding:5.6cqi 5.58cqi 0}
.prf-top{display:grid;grid-template-columns:39.42cqi 13.25cqi 12.25cqi 15cqi 1fr;align-items:start}
.prf-root ul{list-style:none;margin:0;padding:0}
.prf-root a{color:inherit;text-decoration:none;outline:none}
.prf-logo{display:inline-flex;align-items:center;gap:.6cqi;font-size:2.08cqi;font-weight:600;letter-spacing:-.045em;line-height:1;color:#1A2B40}
.prf-logo img{display:block;width:max(10.5cqi,128px);height:auto}
.prf-logo:focus-visible{box-shadow:0 2px 0 #1A2B40}
.prf-mark{width:2.1cqi;height:1.8cqi;fill:#1A2B40;flex:none}
.prf-tag{margin:1.95cqi 0 0;font-size:max(1.2cqi,15px);line-height:1.42;color:#4A596D;max-width:max(27.5cqi,300px);letter-spacing:-.003em}
.prf-root .prf-soc{display:flex;gap:.65cqi;margin-top:2.85cqi;line-height:0}
.prf-soc a{display:grid;place-items:center;width:max(2.75cqi,44px);height:max(2.75cqi,44px);border-radius:.7cqi;border:1px solid rgba(26,43,64,.2);background:rgba(255,255,255,.42);color:#1A2B40;transition:transform .35s cubic-bezier(.2,.8,.2,1),background-color .25s,border-color .25s}
.prf-soc svg{width:max(1.3cqi,16px);height:max(1.3cqi,16px)}
.prf-soc a:hover,.prf-soc a:focus-visible{transform:translateY(-.22cqi);background:#fff;border-color:rgba(26,43,64,.38)}
.prf-soc a:focus-visible{box-shadow:0 0 0 2px #1A2B40}
.prf-col h3{margin:.25cqi 0 1.95cqi;font-family:var(--sans,inherit);font-size:max(1.25cqi,14px);font-weight:600;letter-spacing:-.012em;color:#1A2B40;line-height:1.2}
.prf-col ul{display:flex;flex-direction:column;gap:1.06cqi;font-size:max(1.14cqi,14px);line-height:1.2;letter-spacing:-.004em}
.prf-col li{white-space:nowrap}
.prf-col a,.prf-txt{color:#4A596D}
.prf-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.prf-a{position:relative;display:inline-block;transition:color .3s}
.prf-a::after{content:"";position:absolute;left:0;right:0;bottom:-.14em;height:1px;background:currentColor;transform:scaleX(0);transform-origin:100% 50%;transition:transform .5s cubic-bezier(.2,.75,.2,1)}
.prf-a:hover,.prf-a:focus-visible,.prf-a[data-demo]{color:#1A2B40}
.prf-a:hover::after,.prf-a:focus-visible::after,.prf-a[data-demo]::after{transform:scaleX(1);transform-origin:0 50%}
.prf-a:focus-visible::after{height:2px}
.prf-u::after{transform:scaleX(1);opacity:.55}
.prf-u:hover::after,.prf-u:focus-visible::after{opacity:1}
.prf-rule{height:1px;background:rgba(26,43,64,.22);margin-top:4.2cqi}
.prf-bot{display:flex;line-height:1.2;justify-content:space-between;align-items:center;margin-top:1.5cqi;font-size:max(1cqi,14px);color:#4A596D;letter-spacing:.004em}
.prf-bot .prf-a{color:#1A2B40}
${STACK.replaceAll("$S", ".prf-root[data-l=stacked]")}
@container prf (max-width:719px){${STACK.replaceAll("$S", ".prf-root[data-l=auto]")}}
@media (prefers-reduced-motion:reduce){.prf-root *{transition:none!important}.prf-soc a:hover{transform:none}}
`;
