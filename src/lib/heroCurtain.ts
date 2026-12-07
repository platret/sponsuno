// Option 2 hero glow «Flutlicht» (2026-12-07, after Construct Design's `furnace`): a curtain of vertical ribs lit in
// Bernstein that fades down into Tintenblau, like floodlights over a pitch at dusk. Drawn tiny (320 x 100 pixels per
// frame, well under a millisecond) and stretched soft by CSS, so the ribs read as fabric without a blur filter. Each
// column has its own brightness (three slow sines and two soft light bands that slide across) and its own depth, so
// the glow ends in a ragged, breathing hem. Started from an effect (never during render: SSR-safe).
// Still (reduced motion): one frame, no loop. Off screen, in a hidden tab or paused: no frames are drawn.

const CW = 320;
const CH = 100;
const TAU = Math.PI * 2;

type RGB = [number, number, number];
const INK: RGB = [26, 43, 64]; // Tintenblau #1A2B40, the panel: the darkest step equals it, so the fade has no seam
const DEEP: RGB = [144, 69, 19]; // Bernstein dunkel #904513
const BRASS: RGB = [242, 135, 58]; // Bernstein #F2873A
const HOT: RGB = [255, 196, 130];

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const sm = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** 256 colours from Tintenblau through Bernstein dunkel to Bernstein and a hot light. */
function buildLut() {
  const stops: [number, RGB][] = [
    [0, INK],
    [0.26, mix(INK, DEEP, 0.45)],
    [0.48, DEEP],
    [0.7, BRASS],
    [0.88, mix(BRASS, HOT, 0.5)],
    [1, HOT],
  ];
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k];
    const [t1, c1] = stops[k + 1];
    const c = mix(c0, c1, clamp((t - t0) / (t1 - t0)));
    lut[i * 3] = c[0];
    lut[i * 3 + 1] = c[1];
    lut[i * 3 + 2] = c[2];
  }
  return lut;
}

function drawCurtain(ctx: CanvasRenderingContext2D, img: ImageData, lut: Uint8ClampedArray, t: number, col: Float32Array, dep: Float32Array) {
  const d = img.data;
  const s1 = ((t * 0.042) % 1.7) - 0.35;
  const s2 = ((t * 0.027 + 0.9) % 1.9) - 0.45;
  for (let x = 0; x < CW; x++) {
    const xn = x / (CW - 1);
    let r =
      0.62 +
      0.1 * Math.sin(xn * TAU * 9 + t * 0.33 + 0.8 * Math.sin(xn * 3 + t * 0.11)) +
      0.075 * Math.sin(xn * TAU * 17.3 - t * 0.52) +
      0.045 * Math.sin(xn * TAU * 31.7 + t * 0.9);
    r += 0.22 * Math.exp(-((xn - s1) ** 2) / 0.01) + 0.15 * Math.exp(-((xn - s2) ** 2) / 0.014);
    col[x] = r;
    dep[x] = 0.6 + 0.09 * Math.sin(xn * TAU * 6.5 + t * 0.24) + 0.05 * Math.sin(xn * TAU * 14 - t * 0.41) + 0.16 * (r - 0.6);
  }
  let o = 0;
  for (let y = 0; y < CH; y++) {
    const yn = y / (CH - 1);
    const top = 1.08 - yn * 0.42;
    for (let x = 0; x < CW; x++) {
      const f = 1 - sm((yn - (dep[x] - 0.36)) / 0.44);
      const i = Math.min(255, Math.max(0, (col[x] * top * f * 232) | 0)) * 3;
      d[o] = lut[i];
      d[o + 1] = lut[i + 1];
      d[o + 2] = lut[i + 2];
      d[o + 3] = 255;
      o += 4;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export type HeroCurtain = { setPaused: (paused: boolean) => void; destroy: () => void };

export function startHeroCurtain(canvas: HTMLCanvasElement, still: boolean, phase = 4): HeroCurtain | null {
  canvas.width = CW;
  canvas.height = CH;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  const img = ctx.createImageData(CW, CH);
  const lut = buildLut();
  const col = new Float32Array(CW);
  const dep = new Float32Array(CW);

  let clock = phase;
  let last = 0;
  let frame = 0;
  let visible = true;
  let paused = false;

  drawCurtain(ctx, img, lut, clock, col, dep);

  const running = () => !still && !paused && visible && !document.hidden;
  const loop = (now: number) => {
    frame = 0;
    if (!running()) return;
    clock += Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    drawCurtain(ctx, img, lut, clock, col, dep);
    frame = requestAnimationFrame(loop);
  };
  const kick = () => {
    if (running() && !frame) { last = 0; frame = requestAnimationFrame(loop); }
  };

  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; kick(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', kick);
  kick();

  return {
    setPaused(value) { paused = value; kick(); },
    destroy() {
      cancelAnimationFrame(frame);
      io.disconnect();
      document.removeEventListener('visibilitychange', kick);
    },
  };
}
