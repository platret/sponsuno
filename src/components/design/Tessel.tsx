// Construct Design · tessel (installed 2026-12-07 for Sponsuno's option 3 landing page). Made Sponsuno's, the
// physics untouched: German copy and a sponsoring match in the window (fictional, labelled «Beispieldaten»), Bernstein
// as the accent, Tintenblau grounds, the photographs graded from lilac to Tintenblau dusk with a Bernstein horizon,
// the site's own fonts (Unbounded, DM Sans; no Google Fonts), the site header instead of the built-in nav, no sound,
// a pause toggle for the self-running flow (WCAG 2.2.2), links instead of buttons for the calls to action.
// Construct Design · tessel. Its motion is tuned by hand: leave the physics. https://www.tobiadonadon.com/projects/construct/design?block=tessel

/**
 * TESSEL · website hero
 *
 * The first screen of a workflow automation platform for operations teams.
 * A real photograph at dusk: rolling hills covered in lilac and peach
 * blossom under a dim violet sky. A light, tight serif headline sits centred
 * in the sky over a small sans line, a white pill button and a star rating.
 * Below it the product's own window (a dark sidebar, a breadcrumb, the
 * editor bar, a workflow canvas and an inspector) rises out of the
 * landscape: the near treeline is a cut-out layer IN FRONT of the window,
 * so the app looks planted between the far hills and the trees.
 *
 * The signature: the workflow runs itself. A token of light travels the
 * connectors from node to node (Trigger, Validate, If / else, then one of
 * two actions, taking the other branch on the next run), each node lights
 * as it is reached and gets a tick when it is done, the inspector follows
 * the running step, and at the end the status spins "Saving…" and ticks
 * back to "Saved just now". A collaborator's cursor drifts over the canvas.
 * On a desktop the pointer parts the three planes (sky, window, trees) a
 * little. Click a node to select it (the inspector shows it); Publish runs
 * publishing, then published with a tick.
 *
 * One file, React only. Typefaces: the site's own (var(--display) for the
 * headline, var(--sans) for everything else), self-hosted, nothing loaded here.
 *
 *   <Tessel />
 *   <Tessel accent="#2bb673" speed={1.4} onStart={() => router.push("/signup")} />
 *
 * Props
 *   brand     the wordmark                                  "Tessel"
 *   headline  two lines, split by "\n"                      "Turn messy handoffs into\nflows that run themselves"
 *   accent    the running token and the selected node       "#f2994a"
 *   speed     how fast the workflow runs, 1 = normal        1
 *   hills     the photograph: sky and far hills             "/design/websites/tessel/hills.webp"
 *   treeline  the near trees, a transparent cut-out         "/design/websites/tessel/treeline.webp"
 *   autoplay  the workflow runs by itself                   true
 *   onStart   called when "Start building" is pressed
 *
 * Fills its container's width; height is var(--design-h, 100svh), never
 * under 640px. On a phone the headline is sized by the width and the window
 * is cropped to the editor bar and the canvas, still rising from the trees.
 * Keyboard: every nav item, button and node is a real button; Enter or
 * Space on a node selects it.
 * Depth: the sky, the window and the trees are three planes; under a mouse they
 * part (the sky one way, the trees the other, three times as far).
 * Self-play: the run loops on its own and the inspector follows it; a click
 * pins your selection for six seconds. Everything pauses off screen and in
 * a hidden tab.
 * Reduced motion: one finished frame (Validate running, the first connector
 * lit), no parallax, no drift; selecting and publishing still work.
 */

import { useEffect, useRef, useState, type CSSProperties } from "react";

type Props = {
  brand?: string;
  headline?: string;
  accent?: string;
  speed?: number;
  hills?: string;
  treeline?: string;
  autoplay?: boolean;
  onStart?: () => void;
  /** Sponsuno: the copy around the window */
  pill?: string;
  lead?: string;
  cta?: { label: string; href: string };
  ctaSecondary?: { label: string; href: string };
  proof?: string[];
  pauseLabel?: string;
  sampleLabel?: string;
  /** Sponsuno: the wordmark in the window's sidebar */
  logo?: string;
  /** Sponsuno: the near trees in front of the window (off: the window rises out of a soft fade instead) */
  trees?: boolean;
};


/* ------------------------------------------------------------ the canvas
   Everything on the canvas lives in one coordinate system (design px); the
   nodes are HTML placed with left/top, the connectors one SVG on top. */
type Kind = "trigger" | "check" | "branch" | "action" | "stop" | "log";
type Node = { x: number; y: number; w: number; kind: Kind; title: string; sub: string; chips?: string[]; next: string };
const NODES: Node[] = [
  { x: 28, y: 50, w: 172, kind: "trigger", title: "Neues Projekt", sub: "Theaterverein, Uster", next: "Kriterien prüfen" },
  { x: 28, y: 142, w: 172, kind: "check", title: "Kriterien prüfen", sub: "Passt es zu Ihrer Firma?", chips: ["Region", "Unterstützung", "Branche", "Budget"], next: "Passt es?" },
  { x: 236, y: 153, w: 132, kind: "branch", title: "Passt es?", sub: "4 von 4 Kriterien", next: "Anfrage vorbereiten" },
  { x: 404, y: 92, w: 144, kind: "action", title: "Anfrage vorbereiten", sub: "Material und Beitrag", next: "Ihnen vorlegen" },
  { x: 404, y: 214, w: 144, kind: "action", title: "Auf die Merkliste", sub: "Später ansehen", next: "Erinnern" },
  { x: 236, y: 60, w: 168, kind: "stop", title: "Nicht in Ihrer Region", sub: "", next: "Ende" },
  { x: 28, y: 256, w: 172, kind: "log", title: "Verlauf festhalten", sub: "Jeder Schritt nachvollziehbar", next: "Ende" },
];
/* run edges first: 0 trigger→validate, 1 validate→branch, 2 branch→accounts, 3 branch→contract */
const EDGES = [
  "M114 104 V142",
  "M200 180 H236",
  "M368 180 H380 Q386 180 386 174 V125 Q386 119 392 119 H404",
  "M368 180 H380 Q386 180 386 186 V235 Q386 241 392 241 H404",
  "M200 158 H210 Q218 158 218 150 V83 Q218 75 226 75 H236",
  "M114 218 V256",
];
const LABELS: [number, number, string][] = [[218, 118, "nein"], [386, 150, "passt"], [386, 211, "teilweise"]];
type Step = { k: "node"; n: number; d: number } | { k: "edge"; e: number; d: number } | { k: "save"; d: number } | { k: "rest"; d: number };
const runOf = (b: number): Step[] => [
  { k: "node", n: 0, d: 650 },
  { k: "edge", e: 0, d: 420 },
  { k: "node", n: 1, d: 950 },
  { k: "edge", e: 1, d: 420 },
  { k: "node", n: 2, d: 700 },
  { k: "edge", e: b ? 3 : 2, d: 780 },
  { k: "node", n: b ? 4 : 3, d: 950 },
  { k: "save", d: 950 },
  { k: "rest", d: 1500 },
];
const r2 = (n: number) => Math.round(n * 100) / 100;
const W = (n: number) => `calc(${n} * var(--w))`;
const U = (n: number) => `calc(${n} * var(--u))`;

function Glyph({ kind }: { kind: Kind }) {
  switch (kind) {
    case "trigger":
      return <svg viewBox="0 0 16 16" aria-hidden><path d="M9.2 2.5L4.6 9h3.3l-1 4.5L11.4 7H8.1z" fill="#fff" /></svg>;
    case "check":
      return <svg viewBox="0 0 16 16" aria-hidden><path d="M4.6 8.3l2.2 2.2 4.6-4.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case "branch":
      return <svg viewBox="0 0 16 16" aria-hidden><path d="M4 8h3.5M7.5 8c1.5 0 1.6-3 3.4-3H12M7.5 8c1.5 0 1.6 3 3.4 3H12" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></svg>;
    case "action":
      return <svg viewBox="0 0 16 16" aria-hidden><path d="M6 4.6v6.8L11.4 8z" fill="#fff" /></svg>;
    case "stop":
      return <svg viewBox="0 0 16 16" aria-hidden><rect x="5.2" y="5.2" width="5.6" height="5.6" rx="1.2" fill="#fff" /></svg>;
    default:
      return <svg viewBox="0 0 16 16" aria-hidden><path d="M4.5 5.5h7M4.5 8h7M4.5 10.5h4.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" /></svg>;
  }
}

const Ico = {
  home: "M3 7.5L8 3.5l5 4V13H9.5V9.8h-3V13H3z",
  flow: "M4 3.5h3v3H4zM9 9.5h3v3H9zM5.5 6.5v2.2c0 1 .5 1.8 1.8 1.8H9",
  key: "M10 3.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5zM8.2 7.8L3.5 12.5M5 11l1.4 1.4",
  table: "M3 4h10v8H3zM3 7h10M7 4v8",
  chart: "M3.5 12.5h9M5 10.5V8M8 10.5V5M11 10.5V7",
};

export default function Tessel({
  brand = "Sponsuno",
  headline = "Gemeinsam\nSiege feiern.",
  accent = "#F2873A",
  speed = 1,
  hills = "/design/websites/tessel/hills.webp",
  treeline = "/design/websites/tessel/treeline.webp",
  autoplay = true,
  onStart,
  pill = "Bald verfügbar in der Deutschschweiz",
  lead = "",
  cta = { label: "Als Sponsor vormerken", href: "#warteliste" },
  ctaSecondary,
  proof = [],
  pauseLabel = "Animation anhalten",
  sampleLabel = "Beispieldaten",
  logo,
  trees = true,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const fills = useRef<(SVGPathElement | null)[]>([]);
  const guides = useRef<(SVGPathElement | null)[]>([]);
  const token = useRef<SVGGElement>(null);
  const lit = useRef<SVGGElement>(null);
  const mate = useRef<HTMLDivElement>(null);

  /* the first painted frame: Validate running, the first connector lit */
  const [active, setActive] = useState(1);
  const [done, setDone] = useState(1);
  const [selected, setSelected] = useState(1);
  const [saving, setSaving] = useState(false);
  const [pub, setPub] = useState<"idle" | "busy" | "done">("idle");
  // Sponsuno: the flow and the drift run longer than 5 s by themselves, so they can be paused (WCAG 2.2.2)
  const [paused, setPaused] = useState(false);
  const kickRef = useRef<() => void>(() => {});
  const live = useRef({ speed, autoplay, pinnedUntil: 0, lastTouch: -1e9, paused });
  live.current.speed = speed;
  live.current.autoplay = autoplay;
  live.current.paused = paused;
  useEffect(() => kickRef.current(), [paused]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(pointer: fine)");
    let seen = true, raf = 0, prev = 0, T = 0;
    const ptr = { x: 0, y: 0, on: false }, cam = { x: 0, y: 0 };

    /* ---- the run ---- */
    let branch = 0, steps = runOf(branch), si = 2, st = 0, doneMask = 1;
    const lens = guides.current.map((p) => { try { return p?.getTotalLength() ?? 1; } catch { return 1; } });
    const setFill = (e: number, p: number) => {
      const f = fills.current[e];
      if (f) f.style.strokeDashoffset = String(r2(1 - p));
    };
    const showToken = (on: boolean) => { if (token.current) token.current.style.opacity = on ? "1" : "0"; };
    const place = (e: number, p: number) => {
      const g = guides.current[e], tk = token.current;
      if (!g || !tk) return;
      try {
        const pt = g.getPointAtLength(lens[e] * p);
        tk.setAttribute("transform", `translate(${r2(pt.x)} ${r2(pt.y)})`);
      } catch { /* not laid out */ }
    };
    const enter = (s: Step) => {
      if (s.k === "node") {
        setActive(s.n);
        showToken(false);
        if (performance.now() > live.current.pinnedUntil) setSelected(s.n);
      } else if (s.k === "edge") {
        const from = steps[si - 1];
        if (from && from.k === "node") { doneMask |= 1 << from.n; setDone(doneMask); }
        setActive(-1);
        showToken(true);
      } else if (s.k === "save") {
        const from = steps[si - 1];
        if (from && from.k === "node") { doneMask |= 1 << from.n; setDone(doneMask); }
        setActive(-1);
        setSaving(true);
      } else {
        setSaving(false);
      }
    };
    const restart = () => {
      branch = 1 - branch;
      steps = runOf(branch);
      si = 0; st = 0; doneMask = 0;
      setDone(0);
      if (lit.current) lit.current.style.opacity = "1";
      for (let e = 0; e < 4; e++) setFill(e, 0);
      enter(steps[0]);
    };
    const tick = (dt: number) => {
      const s = steps[si];
      st += dt * Math.max(0.3, live.current.speed);
      const p = Math.min(1, st / s.d);
      if (s.k === "edge") {
        const q = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        setFill(s.e, q);
        place(s.e, q);
      }
      if (s.k === "rest" && lit.current) lit.current.style.opacity = p > 0.62 ? "0" : "1";
      if (st >= s.d) {
        if (s.k === "edge") showToken(false);
        st = 0;
        si++;
        if (si >= steps.length) restart();
        else enter(steps[si]);
      }
    };

    const frame = (dt: number, now: number) => {
      T += dt / 1000;
      if (live.current.autoplay) tick(dt);
      // a collaborator's cursor drifts round the Validate node
      if (mate.current) {
        const mx = Math.sin(T * 0.42) * 14 + Math.sin(T * 0.97) * 4, my = Math.cos(T * 0.31) * 8 + Math.sin(T * 1.3) * 2;
        mate.current.style.translate = `calc(${r2(mx)} * var(--w)) calc(${r2(my)} * var(--w))`;
      }
      // three planes part a little: on their own, and under a mouse
      const useP = ptr.on && fine.matches;
      const gx = useP ? ptr.x : Math.sin(T * 0.19) * 0.3, gy = useP ? ptr.y : Math.sin(T * 0.13 + 1) * 0.25;
      const k = 1 - Math.exp(-dt / (useP ? 380 : 1100));
      cam.x += (gx - cam.x) * k; cam.y += (gy - cam.y) * k;
      el.style.setProperty("--px", cam.x.toFixed(3));
      el.style.setProperty("--py", cam.y.toFixed(3));
      void now;
    };
    const loop = (now: number) => {
      raf = 0;
      const dt = Math.min(50, now - (prev || now));
      prev = now;
      frame(dt, now);
      if (seen && !document.hidden && !reduced.matches && !live.current.paused) raf = requestAnimationFrame(loop);
      else prev = 0;
    };
    const kick = () => {
      el.dataset.off = seen && !document.hidden ? "0" : "1";
      if (!raf && seen && !document.hidden && !reduced.matches && !live.current.paused) raf = requestAnimationFrame(loop);
    };
    kickRef.current = kick;
    const move = (e: PointerEvent) => {
      live.current.lastTouch = performance.now();
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1; ptr.on = true;
    };
    const leave = () => { ptr.on = false; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); });
    io.observe(el);
    document.addEventListener("visibilitychange", kick);
    reduced.addEventListener?.("change", kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", kick);
      reduced.removeEventListener?.("change", kick);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  /* publish: publishing → published with a tick → back to the draft (demo reset) */
  useEffect(() => {
    if (pub === "idle") return;
    const id = window.setTimeout(() => setPub(pub === "busy" ? "done" : "idle"), pub === "busy" ? 950 : 2000);
    return () => window.clearTimeout(id);
  }, [pub]);

  const pick = (i: number) => {
    live.current.pinnedUntil = performance.now() + 6000;
    setSelected(i);
  };
  const publish = () => {
    if (pub !== "idle") return;
    setPub("busy");
  };

  const [l1, l2] = headline.split("\n");
  const sel = NODES[selected] ?? NODES[1];

  return (
    <div ref={root} className={`tsl-root${trees ? "" : " tsl-notrees"}`} style={{ "--acc": accent } as CSSProperties}>
      <style>{css}</style>
      <div className="tsl-in">
        <div className="tsl-sky" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={hills} alt="" draggable={false} />
          <i className="tsl-glow" />
        </div>

        <section className="tsl-copy">
          {pill && <p className="tsl-pill"><i aria-hidden />{pill}</p>}
          <h1 className="tsl-h1" id="hero-title"><span>{l1}</span> <span>{l2}</span></h1>
          {lead && <p className="tsl-sub">{lead}</p>}
          <div className="tsl-row">
            <a className="tsl-cta" href={cta.href} onClick={onStart}>{cta.label}</a>
            {ctaSecondary && <a className="tsl-cta2" href={ctaSecondary.href}>{ctaSecondary.label}</a>}
          </div>
        </section>

        {/* the product's window, rising out of the landscape */}
        <div className="tsl-win" role="group" aria-label={`${brand}, ${sampleLabel}: ein Projekt wird mit Ihren Kriterien verglichen`}>
          <aside className="tsl-side" aria-hidden>
            <div className="tsl-side-top">
              {logo ? <img className="tsl-logo-img" src={logo} alt="" draggable={false} /> : <><i className="tsl-mark" /><b>{brand}</b></>}
              <i className="tsl-col" />
            </div>
            <div className="tsl-search"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4" /><path d="M10 10l3 3" /></svg>Suchen<kbd>⌘K</kbd></div>
            <p className="tsl-h">Übersicht</p>
            {([["home", "Start"], ["flow", "Vorschläge"], ["key", "Anfragen"], ["table", "Partnerschaften"], ["chart", "Auswertung"]] as const).map(([k, l]) => (
              <p key={k} className="tsl-it"><svg viewBox="0 0 16 16"><path d={Ico[k]} /></svg>{l}</p>
            ))}
            <p className="tsl-h">Engagements <i className="tsl-plus">+</i></p>
            {([["Kultur", "#F2873A"], ["Nachwuchs", "#6C819B"], ["Ausdauersport", "#C9B79C"], ["Vereine", "#904513"]] as const).map(([l, c], i) => (
              <p key={l} className={`tsl-it tsl-proj${i === 0 ? " tsl-on" : ""}`}><i style={{ background: c }} />{l}<svg viewBox="0 0 16 16"><path d="M5.5 6.5L8 9l2.5-2.5" /></svg></p>
            ))}
          </aside>

          <div className="tsl-main">
            <div className="tsl-top">
              <p className="tsl-crumb">Engagements <i>/</i> Kultur <i>/</i> <b>Neue Vorschläge</b></p>
              <div className="tsl-top-r">
                <span className="tsl-sample">{sampleLabel}</span>
                <button type="button" className="tsl-ib tsl-pause" aria-label={pauseLabel} aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
                  <svg viewBox="0 0 16 16" aria-hidden>{paused ? <path className="tsl-play" d="M5.5 4v8l6-4z" /> : <path d="M6 4.5v7M10 4.5v7" />}</svg>
                </button>
                <span className="tsl-me" aria-hidden>VW</span>
              </div>
            </div>

            <div className="tsl-bar">
              <span className="tsl-back" aria-hidden><svg viewBox="0 0 16 16"><path d="M12.5 8h-9M7 4.5L3.5 8 7 11.5" /></svg></span>
              <b className="tsl-name">Velogeschäft Wetzikon</b>
              <span className={`tsl-tag${pub === "done" ? " tsl-live" : ""}`}>{pub === "done" ? "Gesendet" : "Entwurf"}</span>
              <span className="tsl-sp" />
              <span className={`tsl-saved${saving ? " tsl-busy" : ""}`} aria-live="polite">
                <svg viewBox="0 0 16 16" aria-hidden><path d="M12.6 6.4A4.8 4.8 0 0 0 3.7 5.6M3.4 9.6a4.8 4.8 0 0 0 8.9.8M3.6 3.2v2.6h2.6M12.4 12.8v-2.6H9.8" /></svg>
                <span>{saving ? "Speichert …" : <>Gespeichert<span className="tsl-jn"> gerade eben</span></>}</span>
              </span>
              <span className="tsl-avs" aria-hidden><i style={{ background: "#C9D3DF" }}>SM</i><i style={{ background: "#F6C9A4" }}>LB</i></span>
              <span className="tsl-div" aria-hidden />
              <button type="button" className="tsl-draft">Merken</button>
              <button type="button" className={`tsl-pub tsl-pub-${pub}`} onClick={publish} aria-live="polite">
                {pub === "busy" && <i className="tsl-spin" aria-hidden />}
                {pub === "done" && <svg viewBox="0 0 16 16" aria-hidden><path d="M4 8.4l2.6 2.5L12 5.5" /></svg>}
                {pub === "idle" ? "Anfrage senden" : pub === "busy" ? "Wird gesendet" : "Gesendet"}
              </button>
            </div>

            <div className="tsl-canvas">
              <div className="tsl-tools" aria-hidden><span><svg viewBox="0 0 16 16"><path d="M6 4L3 7l3 3M3.5 7H10a3 3 0 0 1 0 6H8" /></svg></span><span><svg viewBox="0 0 16 16"><path d="M10 4l3 3-3 3M12.5 7H6a3 3 0 0 0 0 6h2" /></svg></span></div>
              <div className="tsl-zoom" aria-hidden><span>-</span>80%<span>+</span></div>
              <div className="tsl-plane">
                <svg className="tsl-wires" viewBox="0 0 560 330" aria-hidden>
                  {EDGES.map((d, i) => (
                    <path key={i} ref={(p) => { guides.current[i] = p; }} d={d} className={`tsl-wire${i >= 4 ? " tsl-dash" : ""}`} />
                  ))}
                  <g ref={lit}>
                    {EDGES.slice(0, 4).map((d, i) => (
                      <path key={i} ref={(p) => { fills.current[i] = p; }} d={d} pathLength={1} className="tsl-fill" style={{ strokeDashoffset: i === 0 ? 0 : 1 }} />
                    ))}
                  </g>
                  {LABELS.map(([x, y, t]) => (
                    <g key={t} transform={`translate(${x} ${y})`}>
                      <rect x={-t.length * 2.3 - 4} y={-6.5} width={t.length * 4.6 + 8} height={13} rx={6.5} className="tsl-lab" />
                      <text textAnchor="middle" y={2.6}>{t}</text>
                    </g>
                  ))}
                  <g ref={token} className="tsl-token" style={{ opacity: 0 }} transform="translate(114 104)">
                    <circle r="9" className="tsl-halo" />
                    <circle r="3.6" />
                  </g>
                </svg>
                {NODES.map((n, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`tsl-node tsl-k-${n.kind}${active === i ? " tsl-act" : ""}${done & (1 << i) ? " tsl-done" : ""}${selected === i ? " tsl-sel" : ""}`}
                    style={{ left: W(n.x), top: W(n.y), width: W(n.w) }}
                    aria-pressed={selected === i}
                    onClick={() => pick(i)}
                  >
                    <span className="tsl-nh">
                      <span className="tsl-gl"><Glyph kind={n.kind} /></span>
                      <b>{n.title}</b>
                      {n.kind !== "stop" && <span className="tsl-st" aria-hidden><svg viewBox="0 0 16 16"><path d="M4.5 8.4l2.3 2.2 4.7-4.9" /></svg></span>}
                    </span>
                    {n.sub && <span className="tsl-ns">{n.sub}</span>}
                    {n.chips && <span className="tsl-chips">{n.chips.map((c) => <i key={c}>{c}</i>)}</span>}
                  </button>
                ))}
                <div ref={mate} className="tsl-mate" aria-hidden style={{ left: W(214), top: W(226) }}>
                  <svg viewBox="0 0 16 16"><path d="M2.5 1.8l10 5.6-4.4 1.1-2 4.3z" /></svg>
                  <span>Passt gut</span>
                </div>
              </div>
            </div>

            <aside className="tsl-insp" aria-live="polite">
              <div className="tsl-ih">
                <span className={`tsl-gl tsl-k-${sel.kind}`}><Glyph kind={sel.kind} /></span>
                <b>{sel.title}</b>
                <span className="tsl-x" aria-hidden>×</span>
              </div>
              <p className="tsl-field">{sel.sub || "Projekt ausblenden"}<svg viewBox="0 0 16 16" aria-hidden><path d="M10.5 3.5l2 2-6.5 6.5H4v-2z" /></svg></p>
              <p className="tsl-ilab">Nächster Schritt<svg viewBox="0 0 16 16" aria-hidden><path d="M5.5 6.5L8 9l2.5-2.5" /></svg></p>
              <p className="tsl-ihint">Was danach passiert</p>
              <p className="tsl-sel-box"><span className="tsl-yy">&gt;</span>{sel.next}<svg viewBox="0 0 16 16" aria-hidden><path d="M5.5 6L8 3.5 10.5 6M5.5 10L8 12.5 10.5 10" /></svg></p>
              <p className="tsl-cond"><b>Ja</b><i />{sel.kind === "check" ? "wenn alles passt" : "wenn erledigt"}</p>
              <p className="tsl-cond tsl-cond2"><b>Sie</b>entscheiden, was rausgeht</p>
            </aside>
          </div>
        </div>

        {trees && (
          <div className="tsl-trees" aria-hidden>
            <img src={treeline} alt="" draggable={false} />
          </div>
        )}
        <i className="tsl-floor" aria-hidden />

        {proof.length > 0 && (
          <ul className="tsl-foot">
            {proof.map((p) => <li key={p}>{p}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

const css = `

.tsl-root { --acc: #f2994a; --px: 0; --py: 0; position: relative; width: 100%; height: var(--design-h, 100svh); min-height: 640px; overflow: hidden; isolation: isolate;
  container-type: size; background: #0F1722; color: #fff; font-family: var(--sans, "DM Sans", Arial, sans-serif); -webkit-font-smoothing: antialiased; }
.tsl-root *, .tsl-root *::before, .tsl-root *::after { box-sizing: border-box; }
.tsl-root[data-off="1"] * { animation-play-state: paused !important; }
.tsl-in { --u: min(calc(100cqw / 1440), calc(100cqh / 900)); --w: var(--u); --wy: ${U(458)}; position: absolute; inset: 0; }
.tsl-root :where(p, h1, ul) { margin: 0; padding: 0; }
.tsl-root button { font: inherit; color: inherit; }

/* the sky and the far hills */
.tsl-sky { position: absolute; inset: -3%; translate: calc(var(--px) * ${U(14)}) calc(var(--py) * ${U(7)}); }
.tsl-sky img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 58%; display: block;
  /* graded from lilac to Tintenblau dusk */
  filter: grayscale(.9) sepia(.35) hue-rotate(178deg) saturate(1.5) brightness(.78) contrast(1.06); }
.tsl-glow { position: absolute; inset: 0; background:
  radial-gradient(38% 14% at 50% 52%, rgba(242,135,58,.34), transparent 72%),
  radial-gradient(70% 30% at 50% 56%, rgba(242,135,58,.12), transparent 75%),
  linear-gradient(180deg, rgba(10,17,27,.72) 0%, rgba(15,23,34,.3) 34%, transparent 52%); }

/* nav */
.tsl-nav { position: absolute; left: 0; right: 0; top: ${U(26)}; z-index: 5; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 ${U(40)}; }
.tsl-logo { display: inline-flex; align-items: center; gap: ${U(9)}; color: #fff; text-decoration: none; font-size: ${U(19)}; font-weight: 600; letter-spacing: -.02em; justify-self: start; border-radius: 6px; }
.tsl-logo svg { width: ${U(21)}; height: ${U(21)}; fill: #fff; }
.tsl-links { display: flex; gap: ${U(34)}; }
.tsl-links a { color: rgba(255,255,255,.86); text-decoration: none; font-size: ${U(14)}; font-weight: 500; letter-spacing: -.005em; border-radius: 4px; transition: color .2s; }
.tsl-links a:hover { color: #fff; }
.tsl-acts { justify-self: end; display: flex; gap: ${U(8)}; align-items: center; }
.tsl-login, .tsl-get { display: inline-flex; align-items: center; height: ${U(38)}; padding: 0 ${U(19)}; border-radius: 999px; font-size: ${U(13.5)}; font-weight: 500; text-decoration: none; letter-spacing: -.005em; transition: transform .2s cubic-bezier(.3,1.4,.5,1), background .2s; }
.tsl-login { background: #fff; color: #141014; }
.tsl-get { background: rgba(22,15,20,.72); color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.tsl-login:active, .tsl-get:active, .tsl-cta:active { transform: scale(.97); }
.tsl-menu { display: none; }
.tsl-root a:focus-visible, .tsl-root button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }

/* headline block */
.tsl-copy { position: absolute; left: 0; right: 0; top: ${U(104)}; z-index: 4; display: flex; flex-direction: column; align-items: center; text-align: center; }
.tsl-pill i { width: ${U(7)}; height: ${U(7)}; margin-right: ${U(9)}; border-radius: 50%; background: var(--acc); }
.tsl-pill { display: inline-flex; align-items: center; height: ${U(31)}; padding: 0 ${U(16)}; border-radius: 999px; font-size: ${U(13)}; color: rgba(255,255,255,.84); letter-spacing: -.003em;
  background: rgba(15,23,34,.38); box-shadow: inset 0 0 0 1px rgba(255,255,255,.15); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
.tsl-h1 { margin-top: ${U(22)}; font-family: var(--display, "Unbounded"), sans-serif; font-weight: 500; font-style: normal; font-size: ${U(58)}; line-height: 1.02; letter-spacing: -.045em; color: #F4EFE6;
  text-shadow: 0 1px 30px rgba(10,17,27,.35); }
.tsl-h1 span { display: block; white-space: nowrap; }
.tsl-sub { text-wrap: balance; margin-top: ${U(16)}; max-width: ${U(640)}; font-size: max(15px, ${U(16.5)}); line-height: 1.45; color: rgba(236,230,218,.78); letter-spacing: -.004em; }
.tsl-row { margin-top: ${U(26)}; display: flex; align-items: center; gap: ${U(12)}; }
.tsl-cta, .tsl-cta2 { display: inline-flex; align-items: center; min-height: 44px; text-decoration: none; }
.tsl-cta2 { height: ${U(48)}; padding: 0 ${U(22)}; border-radius: 999px; color: #F4EFE6; font-size: max(14px, ${U(15)}); font-weight: 600; box-shadow: inset 0 0 0 1px rgba(255,255,255,.28); background: rgba(15,23,34,.3); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); transition: background .2s, box-shadow .2s; }
.tsl-cta2:hover { background: rgba(15,23,34,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.5); }
.tsl-cta { height: ${U(48)}; padding: 0 ${U(26)}; border: 0; border-radius: 999px; background: #F4EFE6; color: #1A2B40 !important; font-size: max(14px, ${U(15)}) !important; font-weight: 600; letter-spacing: -.008em; cursor: pointer;
  box-shadow: 0 10px 30px -12px rgba(0,0,0,.5); transition: transform .22s cubic-bezier(.3,1.4,.5,1); }
.tsl-cta:hover { transform: translateY(-1px); }
.tsl-rate { display: grid; text-align: left; gap: ${U(3)}; }
.tsl-rate span { display: inline-flex; align-items: center; gap: ${U(6)}; font-size: ${U(17)}; font-weight: 500; font-variant-numeric: tabular-nums; }
.tsl-rate svg { width: ${U(18)}; height: ${U(18)}; fill: #f7c14b; }
.tsl-rate small { font-size: ${U(11.5)}; color: rgba(236,226,236,.6); }

/* the window */
.tsl-win { position: absolute; z-index: 2; left: 50%; top: var(--wy); width: ${U(932)}; height: ${U(540)}; margin-left: ${U(-466)}; display: flex; padding: ${U(5)};
  border-radius: ${U(14)}; background: #101A27; box-shadow: 0 0 0 1px rgba(255,255,255,.1), 0 40px 90px -30px rgba(4,8,14,.75), 0 0 120px -20px rgba(242,135,58,.2);
  translate: calc(var(--px) * ${U(-11)}) calc(var(--py) * ${U(-6)}); color: #18161a; text-align: left; }
.tsl-side { width: ${U(172)}; flex: none; padding: ${U(10)} ${U(10)} 0 ${U(9)}; color: rgba(255,255,255,.78); font-size: ${U(11.5)}; }
.tsl-side-top { display: flex; align-items: center; gap: ${U(7)}; padding: ${U(3)} ${U(3)} ${U(12)}; color: #fff; font-size: ${U(13.5)}; }
.tsl-mark { width: ${U(15)}; height: ${U(15)}; border-radius: ${U(4)}; background: var(--acc); }
.tsl-side-top b { font-weight: 600; letter-spacing: -.01em; }
.tsl-logo-img { display: block; height: ${U(14)}; width: auto; margin: ${U(3)} 0 0 ${U(4)}; }
.tsl-col { margin-left: auto; width: ${U(11)}; height: ${U(10)}; border: 1px solid rgba(255,255,255,.35); border-radius: ${U(2.5)}; }
.tsl-search { display: flex; align-items: center; gap: ${U(6)}; height: ${U(26)}; padding: 0 ${U(7)}; border-radius: ${U(7)}; background: #fff; color: #9a979c; font-size: ${U(10.5)}; }
.tsl-search svg { width: ${U(11)}; fill: none; stroke: currentColor; stroke-width: 1.5; }
.tsl-search kbd { margin-left: auto; font: 600 ${U(9)} / 1 var(--sans, "DM Sans"), sans-serif; color: #222; }
.tsl-h { display: flex; align-items: center; margin: ${U(16)} 0 ${U(6)} ${U(3)} !important; font-size: ${U(9)}; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.38); }
.tsl-plus { margin-left: auto; width: ${U(15)}; height: ${U(15)}; border-radius: 50%; background: #fff; color: #141114; font: 600 ${U(11)} / ${U(15)} var(--sans, "DM Sans"), sans-serif; text-align: center; font-style: normal; }
.tsl-it { display: flex; align-items: center; gap: ${U(8)}; height: ${U(27)}; padding: 0 ${U(6)}; border-radius: ${U(6)}; }
.tsl-it svg { width: ${U(13)}; height: ${U(13)}; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linejoin: round; stroke-linecap: round; opacity: .85; }
.tsl-proj i { width: ${U(12)}; height: ${U(12)}; border-radius: ${U(3.5)}; }
.tsl-proj svg { margin-left: auto; width: ${U(11)}; opacity: .5; }
.tsl-on { background: rgba(255,255,255,.08); color: #fff; box-shadow: inset 2px 0 0 #fff; }

.tsl-main { position: relative; flex: 1; border-radius: ${U(10)}; background: #F7F4EE; overflow: hidden; }
.tsl-top { display: flex; align-items: center; height: ${U(38)}; padding: 0 ${U(12)} 0 ${U(14)}; border-bottom: 1px solid rgba(0,0,0,.06); background: #fff; }
.tsl-crumb { font-size: ${U(11)}; color: #9b989d; white-space: nowrap; }
.tsl-crumb i { font-style: normal; margin: 0 ${U(4)}; color: #c4c2c6; }
.tsl-crumb b { color: #19171b; font-weight: 600; }
.tsl-top-r { margin-left: auto; display: flex; align-items: center; gap: ${U(7)}; }
.tsl-ib { display: grid; place-items: center; width: ${U(24)}; height: ${U(24)}; border-radius: ${U(7)}; box-shadow: inset 0 0 0 1px rgba(0,0,0,.08); }
.tsl-ib svg { width: ${U(12)}; fill: none; stroke: #3b393d; stroke-width: 1.3; stroke-linejoin: round; }
.tsl-hist { height: ${U(24)}; padding: 0 ${U(10)}; display: inline-flex; align-items: center; border-radius: 999px; font-size: ${U(10.5)}; font-weight: 500; box-shadow: inset 0 0 0 1px rgba(0,0,0,.1); }
.tsl-sample { font-size: ${U(9)}; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: #4A596D; }
.tsl-pause { min-width: 24px; min-height: 24px; padding: 0; border: 0; background: #fff; cursor: pointer; color: #1A2B40; }
.tsl-pause svg { stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.tsl-pause .tsl-play { fill: currentColor; stroke: none; }
.tsl-pause:hover { box-shadow: inset 0 0 0 1px rgba(0,0,0,.3); }
.tsl-me { width: ${U(24)}; height: ${U(24)}; border-radius: 50%; display: grid; place-items: center; background: #1A2B40; color: #fff; font-size: ${U(9)}; font-weight: 600; }

.tsl-bar { position: relative; z-index: 3; display: flex; align-items: center; gap: ${U(8)}; height: ${U(42)}; margin: ${U(8)} ${U(8)} 0; padding: 0 ${U(8)} 0 ${U(12)}; border-radius: ${U(9)}; background: #fff;
  box-shadow: 0 0 0 1px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04); white-space: nowrap; }
.tsl-back svg, .tsl-saved svg, .tsl-pub svg { fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.tsl-back svg { width: ${U(13)}; display: block; }
.tsl-name { font-size: ${U(12.5)}; font-weight: 600; letter-spacing: -.01em; }
.tsl-tag { font-size: ${U(8.5)}; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #8d8a90; background: #f1f0ef; padding: ${U(3)} ${U(6)}; border-radius: ${U(4)}; transition: background .3s, color .3s; }
.tsl-live { background: #FCE6D4; color: #904513; }
.tsl-sp { flex: 1; }
.tsl-saved { display: inline-flex; align-items: center; gap: ${U(5)}; font-size: ${U(11)}; color: #2A3E57; transition: color .25s; }
.tsl-saved svg { width: ${U(12)}; }
.tsl-busy { color: #8d8a90; }
.tsl-busy svg { animation: tsl-spin .8s linear infinite; }
@keyframes tsl-spin { to { transform: rotate(360deg); } }
.tsl-avs { display: inline-flex; padding-left: ${U(6)}; }
.tsl-avs i { width: ${U(22)}; height: ${U(22)}; margin-left: ${U(-6)}; border-radius: 50%; display: grid; place-items: center; font: 600 ${U(8)} / 1 var(--sans, "DM Sans"), sans-serif; font-style: normal; color: #1c1a1e; box-shadow: 0 0 0 ${U(2)} #fff; }
.tsl-div { width: 1px; height: ${U(18)}; background: rgba(0,0,0,.1); }
.tsl-draft, .tsl-pub { height: ${U(26)}; padding: 0 ${U(11)}; border: 0; border-radius: ${U(7)}; font-size: ${U(11)} !important; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; gap: ${U(5)}; }
.tsl-draft { background: #fff; color: #19171b !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); }
.tsl-pub { background: #1A2B40; color: #fff !important; min-width: ${U(70)}; justify-content: center; transition: background .3s, transform .2s cubic-bezier(.3,1.4,.5,1); }
.tsl-pub:active, .tsl-draft:active { transform: scale(.96); }
.tsl-pub-done { background: #904513; }
.tsl-pub svg { width: ${U(11)}; stroke-width: 2; }
.tsl-spin { width: ${U(10)}; height: ${U(10)}; border-radius: 50%; border: 1.5px solid rgba(255,255,255,.3); border-top-color: #fff; animation: tsl-spin .7s linear infinite; }

.tsl-canvas { position: absolute; left: 0; right: 0; top: ${U(88)}; bottom: 0; background-color: #F7F4EE;
  background-image: radial-gradient(circle at 1px 1px, rgba(0,0,0,.09) 1px, transparent 1.2px); background-size: ${U(16)} ${U(16)}; }
.tsl-tools, .tsl-zoom { position: absolute; top: ${U(10)}; display: flex; align-items: center; gap: ${U(8)}; height: ${U(24)}; padding: 0 ${U(9)}; border-radius: 999px; background: #fff;
  box-shadow: 0 0 0 1px rgba(0,0,0,.07); font-size: ${U(10.5)}; color: #3b393d; }
.tsl-tools { left: ${U(14)}; } .tsl-tools span + span { opacity: .4; }
.tsl-tools span { display: grid; } .tsl-tools svg { width: ${U(12)}; height: ${U(12)}; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.tsl-zoom { left: ${U(470)}; font-variant-numeric: tabular-nums; }
.tsl-plane { position: absolute; left: 0; top: ${U(-14)}; width: ${W(560)}; height: ${W(330)}; }
.tsl-wires { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 2; }
.tsl-wire { fill: none; stroke: #d3cfcf; stroke-width: 1.3; }
.tsl-dash { stroke-dasharray: 3 3; }
.tsl-fill { fill: none; stroke: var(--acc); stroke-width: 1.8; stroke-linecap: round; stroke-dasharray: 1 1; }
.tsl-wires g:has(.tsl-fill) { transition: opacity .45s ease; }
.tsl-lab { fill: #F7F4EE; stroke: rgba(0,0,0,.08); stroke-width: .8; }
.tsl-wires text { font: 500 6.6px var(--sans, "DM Sans"), sans-serif; fill: #8d8a90; }
.tsl-token { transition: opacity .18s; }
.tsl-token circle { fill: var(--acc); }
.tsl-token .tsl-halo { opacity: .28; }

.tsl-node { position: absolute; z-index: 1; display: flex; flex-direction: column; align-items: stretch; gap: ${W(5)}; padding: ${W(9)} ${W(10)} ${W(10)}; border: 0; border-radius: ${W(9)}; background: #fff; text-align: left; cursor: pointer;
  box-shadow: 0 0 0 1px rgba(0,0,0,.07), 0 1px 3px rgba(0,0,0,.05); transition: box-shadow .3s ease, transform .3s cubic-bezier(.3,1.4,.5,1); }
.tsl-node:hover { transform: translateY(-1px); }
.tsl-node:active { transform: scale(.98); }
.tsl-nh { display: flex; align-items: center; gap: ${W(7)}; font-size: ${W(11.5)}; color: #18161a; }
.tsl-nh b { font-weight: 600; letter-spacing: -.01em; white-space: nowrap; }
.tsl-gl { flex: none; width: ${W(17)}; height: ${W(17)}; border-radius: ${W(5)}; display: grid; place-items: center; background: #1A2B40; }
.tsl-gl svg { width: 82%; height: 82%; }
.tsl-k-check .tsl-gl, .tsl-gl.tsl-k-check { background: #F2873A; border-radius: 50%; }
.tsl-k-branch .tsl-gl, .tsl-gl.tsl-k-branch { background: #6C819B; }
.tsl-k-action .tsl-gl, .tsl-gl.tsl-k-action { background: #2A3E57; }
.tsl-k-stop .tsl-gl, .tsl-gl.tsl-k-stop { background: #B4532A; border-radius: 50%; }
.tsl-k-log .tsl-gl, .tsl-gl.tsl-k-log { background: #8e8a92; }
.tsl-ns { font-size: ${W(10)}; color: #77737a; white-space: nowrap; }
.tsl-chips { display: flex; gap: ${W(4)}; }
.tsl-chips i { font-style: normal; font-size: ${W(8.5)}; color: #77737a; background: #f2f1f0; border-radius: ${W(4)}; padding: ${W(2)} ${W(5)}; }
.tsl-node.tsl-k-stop { flex-direction: row; padding: ${W(7)} ${W(10)}; border-radius: 999px; }
.tsl-k-stop .tsl-gl { width: ${W(14)}; height: ${W(14)}; }
.tsl-k-stop .tsl-nh { font-size: ${W(10.5)}; }
.tsl-k-stop .tsl-nh b { font-weight: 500; }
.tsl-k-log { opacity: .9; }
.tsl-st { margin-left: auto; width: ${W(14)}; height: ${W(14)}; border-radius: 50%; display: grid; place-items: center; background: #904513; transform: scale(0); transition: transform .38s cubic-bezier(.3,1.6,.5,1); }
.tsl-st svg { width: 80%; fill: none; stroke: #fff; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.tsl-done .tsl-st { transform: scale(1); }
.tsl-sel { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--acc) 70%, #fff), 0 4px 14px -6px color-mix(in srgb, var(--acc) 50%, transparent); background: color-mix(in srgb, var(--acc) 5%, #fff); }
.tsl-act { box-shadow: 0 0 0 2px var(--acc), 0 0 0 6px color-mix(in srgb, var(--acc) 18%, transparent), 0 8px 22px -8px color-mix(in srgb, var(--acc) 70%, transparent); }
.tsl-act .tsl-gl { animation: tsl-beat 1s ease-in-out infinite; }
@keyframes tsl-beat { 50% { transform: scale(1.12); } }

.tsl-mate { position: absolute; z-index: 3; display: flex; align-items: flex-start; pointer-events: none; }
.tsl-mate svg { width: ${W(15)}; height: ${W(15)}; fill: #1A2B40; stroke: #fff; stroke-width: 1.2; stroke-linejoin: round; filter: drop-shadow(0 1px 2px rgba(0,0,0,.25)); }
.tsl-mate span { margin: ${W(11)} 0 0 ${W(-3)}; padding: ${W(3)} ${W(8)} ${W(3)} ${W(7)}; border-radius: 999px; background: #904513; color: #fff; font-size: ${W(9.5)}; font-weight: 500; white-space: nowrap;
  box-shadow: 0 0 0 ${W(1.5)} #fff, 0 3px 8px -3px rgba(0,0,0,.3); }

.tsl-insp { position: absolute; z-index: 4; right: ${U(10)}; top: ${U(98)}; width: ${U(178)}; padding: ${U(10)}; border-radius: ${U(10)}; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.07), 0 10px 30px -14px rgba(0,0,0,.25);
  font-size: ${U(10.5)}; color: #18161a; }
.tsl-ih { display: flex; align-items: center; gap: ${U(7)}; font-size: ${U(12)}; }
.tsl-ih b { font-weight: 600; letter-spacing: -.01em; }
.tsl-ih .tsl-gl { width: ${U(18)}; height: ${U(18)}; }
.tsl-x { margin-left: auto; color: #9b989d; font-size: ${U(14)}; line-height: 1; }
.tsl-field { display: flex; align-items: center; margin-top: ${U(10)} !important; height: ${U(28)}; padding: 0 ${U(8)}; border-radius: ${U(7)}; box-shadow: inset 0 0 0 1px rgba(0,0,0,.1); color: #3b393d; white-space: nowrap; overflow: hidden; }
.tsl-field svg { margin-left: auto; flex: none; width: ${U(11)}; fill: none; stroke: #9b989d; stroke-width: 1.3; }
.tsl-ilab { display: flex; align-items: center; margin-top: ${U(12)} !important; font-weight: 600; font-size: ${U(11)}; }
.tsl-ilab svg { margin-left: auto; width: ${U(11)}; fill: none; stroke: #77737a; stroke-width: 1.4; }
.tsl-ihint { color: #a29fa5; font-size: ${U(9.5)}; margin-top: ${U(2)} !important; }
.tsl-sel-box { display: flex; align-items: center; gap: ${U(6)}; margin-top: ${U(8)} !important; height: ${U(26)}; padding: 0 ${U(7)}; border-radius: ${U(7)}; box-shadow: inset 0 0 0 1px rgba(0,0,0,.1); font-weight: 500; white-space: nowrap; }
.tsl-yy { display: grid; place-items: center; width: ${U(14)}; height: ${U(14)}; border-radius: ${U(4)}; background: #FCE6D4; color: #904513; font-size: ${U(8.5)}; font-weight: 700; }
.tsl-sel-box svg { margin-left: auto; width: ${U(10)}; fill: none; stroke: #77737a; stroke-width: 1.4; }
.tsl-cond { display: flex; align-items: center; gap: ${U(6)}; margin-top: ${U(8)} !important; color: #a29fa5; font-size: ${U(9.5)}; }
.tsl-cond b { color: #904513; font-weight: 600; }
.tsl-cond i { width: ${U(7)}; height: ${U(7)}; border-radius: 50%; background: #F2873A; }
.tsl-cond2 b { color: #3b393d; }

/* the near trees, in front of the window */
.tsl-trees { position: absolute; z-index: 3; left: 50%; top: calc(var(--wy) + ${U(-236)}); width: max(109cqw, ${U(1570)}); filter: grayscale(.9) sepia(.4) hue-rotate(180deg) saturate(1.35) brightness(.62) contrast(1.08); translate: calc(-50% + var(--px) * ${U(-46)}) calc(var(--py) * ${U(-18)}); pointer-events: none; }
.tsl-trees img { display: block; width: 100%; height: auto; }
.tsl-floor { position: absolute; z-index: 3; left: 0; right: 0; bottom: 0; height: 30%; pointer-events: none;
  background: linear-gradient(0deg, #0F1722 0%, rgba(15,23,34,.6) 38%, transparent 100%); }

/* the bottom line */
.tsl-foot { position: absolute; z-index: 4; left: ${U(40)}; right: ${U(40)}; bottom: ${U(30)}; display: flex; justify-content: center; gap: ${U(40)}; list-style: none; font-size: max(13px, ${U(14)}); color: rgba(236,230,218,.86); }
.tsl-foot li { display: inline-flex; align-items: center; gap: ${U(9)}; }
.tsl-foot li::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--acc); }

/* phone: the headline is sized by the width, the window shows its editor bar and canvas */
/* Sponsuno, without the trees: the window sinks into the ground, a soft fade instead of a cut-out */
.tsl-notrees .tsl-win { -webkit-mask-image: linear-gradient(180deg, #000 52%, transparent 96%); mask-image: linear-gradient(180deg, #000 52%, transparent 96%); }
.tsl-notrees .tsl-floor { height: 30%; }
@container (max-width: 640px) {
  .tsl-in { --u: calc(100cqw / 390); --w: calc(var(--u) * .74); --wy: ${U(446)}; }
  .tsl-nav { top: ${U(16)}; padding: 0 ${U(16)}; grid-template-columns: 1fr auto; }
  .tsl-logo { font-size: ${U(18)}; }
  .tsl-links, .tsl-login { display: none; }
  .tsl-get { height: ${U(34)}; padding: 0 ${U(14)}; font-size: ${U(13)}; }
  .tsl-menu { display: grid; align-content: center; gap: ${U(5)}; width: ${U(34)}; height: ${U(34)}; padding: 0 ${U(10)}; border: 0; border-radius: 50%; background: rgba(255,255,255,.12); cursor: pointer; }
  .tsl-menu i { display: block; height: 1.5px; background: #fff; border-radius: 1px; }
  .tsl-copy { top: ${U(92)}; padding: 0 ${U(16)}; }
  .tsl-pill { height: ${U(28)}; font-size: ${U(11.5)}; padding: 0 ${U(13)}; }
  .tsl-h1 { margin-top: ${U(18)}; font-size: ${U(40)}; line-height: 1.04; letter-spacing: -.035em; }
  .tsl-sub { margin-top: ${U(14)}; font-size: ${U(14.5)}; max-width: ${U(330)}; }
  .tsl-row { margin-top: ${U(20)}; gap: ${U(8)}; justify-content: center; }
  .tsl-cta, .tsl-cta2 { height: ${U(44)}; padding: 0 ${U(16)}; font-size: 14px !important; white-space: nowrap; }
  .tsl-rate span { font-size: ${U(15)}; }
  .tsl-rate small { font-size: ${U(10.5)}; }
  .tsl-win { left: ${U(14)}; right: ${U(14)}; width: auto; height: ${U(560)}; margin-left: 0; padding: ${U(4)}; border-radius: ${U(13)}; translate: none; }
  .tsl-side, .tsl-insp, .tsl-avs, .tsl-div, .tsl-draft, .tsl-zoom, .tsl-crumb, .tsl-me { display: none; }
  .tsl-bar { margin: ${U(6)} ${U(6)} 0; height: ${U(38)}; gap: ${U(6)}; padding: 0 ${U(6)} 0 ${U(10)}; }
  .tsl-name { font-size: ${U(12)}; }
  .tsl-saved { font-size: ${U(10.5)}; }
  .tsl-jn, .tsl-saved { display: none; }
  .tsl-pub { height: ${U(26)}; font-size: ${U(10.5)} !important; min-width: ${U(62)}; padding: 0 ${U(9)}; }
  .tsl-top { height: ${U(32)}; }
  .tsl-canvas { top: ${U(76)}; }
  .tsl-tools { left: auto; right: ${U(10)}; top: ${U(8)}; }
  .tsl-plane { left: ${U(-8)}; top: ${U(-6)}; }
  .tsl-trees { top: calc(var(--wy) + ${U(-110)}); width: ${U(980)}; translate: -50% 0; }
  .tsl-floor { height: 22%; }
  .tsl-foot { left: ${U(16)}; right: ${U(16)}; bottom: ${U(22)}; justify-content: center; }
  .tsl-foot { display: none; }
  .tsl-sample { font-size: ${U(8)}; }
}
@media (prefers-reduced-motion: reduce) {
  .tsl-sky, .tsl-win, .tsl-trees { translate: none; }
  .tsl-trees { translate: -50% 0; }
  .tsl-act .tsl-gl, .tsl-busy svg, .tsl-spin { animation: none !important; }
  .tsl-node, .tsl-st { transition: none; }
}
`;
