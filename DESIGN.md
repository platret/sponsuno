# DESIGN.md – Sponsuno visual system

## Colours on `draft/kohle` (2026-12-20, not live)

Brand book «Variante Kohle». Same page, same layout, new values. The token names stay; where this file says Tintenblau, Hafer or Bernstein, read Kohle, Warmweiss and Startorange.

| Token | Name | Value |
| --- | --- | --- |
| `--graphit` | Kohle | #18161B |
| `--graphit-2` | Kohle 2 | #2A2730 |
| `--kalk`, `--paper` | Warmweiss | #F8F3E7 |
| `--kalk-2` (`--bg-alt`) | Warmweiss 2 | #EAE3D3 |
| `--ink` | Graphitgrau | #4E4A56 |
| `--brass` | Startorange | #FF5A14 |
| `--brass-dark` | Startorange dunkel | #A63A0A |

Startorange is never text on Warmweiss (2.8:1), Warmweiss never text on Startorange: buttons carry Kohle (5.8:1). Text and links on light use Startorange dunkel (5.1:1 on Warmweiss 2). Not recoloured: `app/`, `emails/`, the parked demo. This version keeps the rounded corners, although the brand book asks for square ones.

## Current landing page (option 5, live since 2026-12-09) – read this first

**Changed on `draft/returns-scene` (2026-12-20, not live): two parts come from the owner's prototype and replace the option 5 versions described below. Everything else stays as it is.**

- **Opening** (`#top`, replaces «Hero»): on Papier, no panel and no dot field. Four rounded photos frame the centred text: runner (upper left, -9°) with musicians below (8°), team (upper right, 9°) with rowers below (-8°), cut off at the window edge; on phones they sit under the buttons, team in front, no rowers. H1 in Tintenblau, Unbounded 700, `min(6.5vw, 119px)`/1.04, -0.045em, 10.2vw on phones, with a hand-drawn Bernstein stroke under «Siege». First visit: the wordmark, the question and three stacked role buttons (Tintenblau, Hafer, Hafer; Bernstein on hover), no header. After the answer: lead, Bernstein «Auf die Warteliste», outlined «Beispiel ansehen», and the header. Motion, once: photos arrive 0.95 s (small pair 0.16 s later), text lifts 22 px in 0.68 s, the stroke draws in 0.65 s after 0.25 s; photo hover 1.045, button arrow 6 px.
- **«So funktioniert Sponsuno.»** (`#ablauf`, replaces «Mit Sponsuno»): no Tintenblau panel. Centred title, the drawing of the open step on a Hafer box (radius 28 px), beside it four steps with hairlines, one open at a time.

Option 5 (PR #43) is live on sponsuno.ch, with PRs #44 (header, one waitlist button at a time) and #46 (Gegenleistungen) on top. It combines option 2's light page with big rounded panels (after Construct Design's `furnace`), option 1's hero copy and «Punkte» field, and a team photo in place of the app window. It departs from the D1 handbook on purpose in four points: rounded corners, a warm-white page ground (Papier), a few soft shadows, and the warm glow at the foot of the waitlist. Everything else in D1 still holds (colours, fonts, logo, honesty). Where an older section disagrees, this section wins; sections under «History» are history only.

Tokens are CSS custom properties in [`src/styles/tokens.css`](src/styles/tokens.css) (raw names `--graphit`, `--kalk`, `--brass` … kept from design system v1.0, values from D1 and option 2); the base layer is [`src/styles/site.css`](src/styles/site.css); each section has its own stylesheet in `src/styles/sections/`. If the code and this file disagree, fix one of them in the same change.

**Surfaces.** The page ground is Papier `--paper` #F7F4EE (`--bg`, `--surface`). Soft panels and tiles are Hafer `--kalk` #ECE6DA (`--bg-alt`). Three Tintenblau `--graphit` #1A2B40 panels (hero, «Mit Sponsuno», waitlist) are inset from the window edge by `--panel-gap` (`clamp(.5rem, 1.6vw, 1.75rem)`), have `--panel-r` corners (`clamp(24px, 1rem + 2.2vw, 48px)`) and carry `data-header-dark`. Problem and FAQ sit on Hafer panels of the same shape.

**Order** (`src/App.tsx`):

1. **Header**: a fixed pill, inset by the gutter. Wordmark left, three anchors centred (So funktioniert es `#ablauf`, Über uns `#team`, Fragen `#fragen`), Warteliste pill right. At the top there is no bar: ink text, the dark wordmark and a Tintenblau CTA on Papier. From the first pixels of scroll it is a Papier pill with a `--line` hairline (`.is-solid`). While a Tintenblau panel lies behind the pill's middle it is a Tinte 2 pill with a `--card-dark-line` border, the light wordmark and a Bernstein CTA (`.is-dark`). Without JS it is the Papier pill. Never glass. Since 2026-12-12 the pill takes its height from its 44 px controls (`min-height`, not `height`: on phones the fixed 48 px pill let the button stick out below it; `--header-h` is 72 px, 68 px at 760 px and below), and since 2026-12-20 the strip around it belongs to the surface below, not to the header (a Papier strip on the header showed as a cream bar over the Tintenblau and Hafer panels): a fixed Papier strip under the panels (`.header-cover`) and a sticky `::before` in each panel's own colour, clipped by the panel (`header.css` → Covers). Content never shows in the gap above and beside the pill. A new inset panel joins the selector lists there and uses `overflow: clip`, never `hidden`. Pill, wordmarks, links and CTA cross over together in .2s. The CTA steps aside while the waitlist is on screen (`.cta-away`) or the sticky bar is up. At 960 px and below: the Warteliste button, a menu button inside the pill and a modal sheet on the page surface. IntersectionObservers only, no scroll handler; no scroll-spy.
2. **Hero** (`#top`): a rounded Tintenblau panel. Behind it the WebGL «Punkte» field (`lib/heroField.ts`: dots in Hafer, a slow diagonal wave, dots swell around the pointer), loaded after hydration; a still frame under reduced motion; plain Tintenblau without JS or WebGL. In front: a centred launch pill «Bald verfügbar in der Deutschschweiz» (hairline pill, Bernstein dot), then the H1 «Gemeinsam / Siege feiern.» in Unbounded 700, `clamp(2.3rem, .3rem + 7vw, 6.25rem)` / 1, -0.035em. «Siege» is Bernstein and runs one letter wave after load and on hover (`html.motion`). Then the lead, the Bernstein pill «Als Sponsor vormerken» (selects the sponsor role) and the ghost pill «So funktioniert es» (jumps to `#ablauf`). Then the team photo (`hero-team.jpg`, AVIF 960/1440/1920w; 21:9, 4:3 at 760 px and below; radius `clamp(16px, 1.8vw, 28px)`; one soft shadow). It opens from a slit on load and scales .96 → 1 on scroll. A round 44 px toggle on the photo (`.hero-pause`) stops the field (WCAG 2.2.2). The copy recedes on scroll.
3. **Impact** «Erfolge, die man teilt.» (`#fuer-wen`, `Impact.tsx`): centred head with the kick «Engagement vor Ort», then three stock photos (athlete, sport club, culture club; AVIF 480/640w; radius `--radius` × 1.7, about 24 px) with title and text below them, no card box. Three columns; one at 720 px and below. Credits in the Impressum; nobody pictured is shown as a user or partner.
4. **ProofLine**: one large centred statement in Unbounded 500 (up to 3.5rem) with «passt» in Bernstein dunkel; under `scroll-fx` it fills in word by word from .6 opacity (keeps 3:1 for large text). Then three proof points as Hafer pills with a Bernstein dot.
5. **Problem** «Was passt zu Ihrer Firma?» (`#problem`): a Hafer panel with a centred head and three Papier cards (radius × 2, soft shadow; one column at 900 px and below). Each card has a small Tintenblau example screen that plays once in view (`html.motion`), then the number, the question and the answer. One «Beispieldaten» label under the trio (copy rule 6).
6. **«Mit Sponsuno»** (`#ablauf`): a Tintenblau panel with a left-aligned head and four Hafer cards (4 columns, 2 at 1100 px and below, 1 at 640 px and below). Each card has a drawing on Hafer 2 (`featuresArt.tsx`, animated by Motion after hydration), the number in Bernstein dunkel, a title and text. Cards lift 4 px on hover. Illustration system (redrawn by a designer pass 2026-11-25, rules at the top of `featuresArt.tsx`): soft rounded blocks and curved lines in Tintenblau, Bernstein, Bernstein tint #F7BE93, Tinte tint #9FB1C6 and Hafer only; 4-unit grid, 32-unit margin, 40-unit module, radii 8 and 4, two line weights (2 connectors, 3 marks), Tintenblau carries, Bernstein marks the one meaningful thing, connectors run centre to centre behind their shapes. Motion: entry once in view (lines draw, shapes fade and scale from 0.9 from their own centre, 0.6 s, no springs); hover only where it adds meaning and nothing attached moves (Bernstein traces along the wires, the ball rolling on the pitch).
7. **Gegenleistungen** «Was Ihre Firma zurückbekommt.» (`#gegenleistungen`, `Returns.tsx`, `returns.css`, 2026-12-12): plain Papier section. Left-aligned head (kick «Gegenleistungen», Unbounded title, intro), a «Zum Beispiel:» lead, then six examples under hairlines (no card boxes; three columns, two below 960 px, one below 600 px): a 44 px Hafer tile with a Lucide icon in Bernstein dunkel (Shirt, Newspaper, CalendarDays, Mic, Globe, Ticket), title, text. A Hafer note (`after`, max 48rem) closes it. The title shrinks with the screen below about 350 px (`min(var(--fs-h2), 8.6vw)`) instead of a soft hyphen.
8. **TeamStrip** (`#team`): centred head, four Hafer tiles (radius × 1.7) in the fixed order Aurel, Alex, Maurice, Dozie. Each tile has a round Tintenblau initials disc, the name and a LinkedIn link; disc and link open the profile in a new tab.
9. **HomeFaq** (`#fragen`): a Hafer panel with the head on the left (sticky above 960 px) and the questions as Papier rows (radius × 1.4, min 56 px target) with a round plus that turns into a minus; an open row gets a soft shadow. An answer can end in an optional `.hf-more` link (`link-arrow`, Bernstein dunkel).
10. **Waitlist** (`#warteliste`): a Tintenblau panel with a centred title for both sides («Von Anfang an dabei.», 2026-12-12) and an intro that follows the chosen role (sponsor preselected). The roles are pill radios (legend `.label`). The e-mail field and the Bernstein submit button are pills in one row (stacked at 640 px and below), then the hint. The success box is Tinte 2. At its foot is Construct's `flow-card` river retuned to Tintenblau and Bernstein (`design/FlowRiver.tsx`: 52 × 50 canvas, blurred, grain on top, masked up into the panel), with its pause toggle `.wl-pause` and a still radial glow without JS.
11. **Footer**: Papier with the dark wordmark on every page (since 2026-12-12 on the static pages too, where `.ft-standalone` only adds a hairline above it; see Layout → Footer).
12. **StickyCta** (760 px and below): a Papier bar with a hairline and the primary pill, shown whenever none of the hero, `#problem`, the waitlist and the footer is in view.

The static pages (legal pages, 404, `/warteliste/bestaetigt/`) share the look since 2026-12-12: the same header pill in its light state, the page head on a rounded Tintenblau panel, the light footer (see Layout).

**Share image** (`public/og-image.png`, source `scripts/og/og-image.html`, 2026-12-09): the hero in small. Tintenblau with the dot grid, wordmark, launch pill, H1 with «Siege» in Bernstein and the domain on the left; the team photo in a rounded frame on the right. PNG with a 256-colour palette (sharp) to stay under 200 KB (171.6 KB). One line with the launch signal ("Bald verfügbar in der Deutschschweiz"); no numbers.

**Live references**: Construct Design `furnace` (rounded panels, kick labels, feature trio, insight panel, closing panel), Construct `flow-card` (waitlist river), tobiadonadon.com (option 1 hero, centred H1).

## Brand handbook «Entwurf D1» (since 2026-11-24)

The brand handbook **«Sponsuno CI CD – Entwurf D1»** (November 2026, for team review, not final) sets the colours, fonts and logo. The live landing page (option 5, see «Current landing page») departs from it on purpose in corners, page ground, a few shadows and the waitlist glow. Where they disagree, «Current landing page» wins.

- **Colours** (raw token names kept from v1.0, values replaced in `tokens.css`): Tintenblau `#1A2B40` (`--graphit`, 60 %: hero, «Mit Sponsuno», waitlist, the static pages' page head panel, the header over them, text on light), Bernstein `#F2873A` (`--brass`, 10 %: the loop, the one main button per screen, at most one word per title). Light grounds: Papier #F7F4EE (`--paper` = `--bg`/`--surface`, option 2: page ground), Hafer #ECE6DA (`--kalk` = `--bg-alt`: soft panels, tiles, pills on Papier; light text on Tintenblau), Hafer 2 #DCD3C3 (`--kalk-2`: drawing fields in «Mit Sponsuno»). Supporting: Tinte 2 `#2A3E57` (header pill and boxes on Tintenblau), Schiefer for secondary text (`--ink`, `#4A596D`: the handbook's `#53647A` one step darker so it passes 4.5:1 on Hafer 2), Bernstein dunkel for text and links on light (`--brass-dark`, `#904513`: the handbook's `#9A4A15` one step darker, same reason). Never Bernstein text on Hafer/Papier, never Hafer text on Bernstein.
- **Type**: Unbounded 700 for H1 (hero up to 100 px); since option 2 H2 and H3 are Unbounded 500; never Unbounded for running text; DM Sans 400 text, 600 emphasis and UI; labels DM Sans 600, 12 px, caps, +12 %.
- **Shapes**: D1 handbook: square corners. Live since option 2/5 (owner's choice): rounded, see Layout → Radii. To go back, set `--radius`, `--radius-sm` and `--panel-r` to 0. The static pages follow since 2026-12-12 (pill header, rounded page head panel).
- **Pitch lines** (Spielfeldlinien): thin Hafer lines at about 16 % on Tintenblau (`--pitch-line`). In use only on the 404 page (centre circle as the 0 of «4 ◯ 4», the rule above the contact line). Never behind text, never the main motif.
- **Logo**: `scripts/logo.mjs` draws it: «spons» and «o» from Unbounded Bold, the «un» replaced by the loop, built geometrically (2026-11-24, second version after the owner found the font-based u+n ugly): one point-symmetric ribbon, a U-bowl flowing through the shared middle stem into an n-arch, superelliptic bowls (exponent 2.4), stems 204 and bowls 172 units, flat cut ends at x-height 571 and the baseline, round overshoot like the o. On Tintenblau Hafer letters with a Bernstein loop (`wordmark-light.svg`); on light Tintenblau letters with the same Bernstein loop (`wordmark-dark.svg`; owner's call 2026-12-01, the handbook allowed the Bernstein loop on Hafer only from 200 px, but the one-colour version read as a different logo next to the Tintenblau header; a logo is exempt from the text contrast rule). Symbol: the loop in Bernstein on a Tintenblau square.
- **Calm first** (owner, 2026-11-18 and 2026-11-24): playful only as a small layer; no stickers, no photo grids in the hero.

## Principles

1. **Calm, clear, credible.** The page must work for a 22-year-old athlete, a volunteer club board and an SME owner. Clarity first, then atmosphere.
2. **Calm motion that leads into the content.** Sections rise in, the hero photo opens once and the copy recedes; every movement is scroll-linked or tied to entering view, small and finished by the time an element is comfortably in view. Nothing spins or types (the few documented exceptions under Motion → Rules aside, nothing bounces).
3. **Papier and Hafer carry the page, three Tintenblau panels frame it** (hero, «Mit Sponsuno», waitlist), Bernstein stays small: one accent word, dots, the primary pill on Tintenblau. Never Bernstein as text on light.
4. **Laut ist nur die Schlaufe.** Type and colour stay quiet; the loop of the wordmark carries the identity. Sport comes through images and content, not through loud colour.
5. **Show the product where it helps** (the example screens in `#problem`, the drawings in «Mit Sponsuno»); the hero shows people celebrating (option 5).
6. **Honest content in honest form, without meta-clutter.** Since 2026-11-10 (owner's direction) the site looks and reads like a real SaaS page before its launch: one discreet "Beispieldaten" label per illustration with example people or companies, one launch signal per page, AI images labelled as AI-generated, stock photos named as Symbolbilder once in the landing page footer and the Impressum. No fake logos, numbers or testimonials (copy rules in AGENTS.md).

What we removed and should not bring back: WebGL (except the hero «Punkte» field, owner 2026-11-24), the 3D emblem, tilted marquees, gold liquid sections, magnetic buttons, card tilt and glare, shine sweeps, rotating borders, scroll hijacking (Lenis), smooth-scroll overrides, glass navigation.

## Colour

Raw tokens in `tokens.css` (v1.0 names, D1 and option 2 values; contrast measured from the tokens):

| Token | Hex | Name | Use |
| --- | --- | --- | --- |
| `--graphit` | `#1A2B40` | Tintenblau | Panels, headings and text on light, primary button on light (13.1:1 on Papier) |
| `--graphit-2` | `#2A3E57` | Tinte 2 | Header pill over Tintenblau, fields and boxes on Tintenblau |
| `--kalk` | `#ECE6DA` | Hafer | Soft panels and tiles, light text on Tintenblau |
| `--kalk-2` | `#DCD3C3` | Hafer 2 | Drawing fields |
| `--paper` | `#F7F4EE` | Papier | Page ground |
| `--ink` | `#4A596D` | Schiefer | Body text (6.5:1 Papier, 5.75:1 Hafer, 4.8:1 Hafer 2) |
| `--steel` | `#C2C1BB` | | Body text on Tintenblau (7.95:1, 6.05:1 on Tinte 2) |
| `--brass` | `#F2873A` | Bernstein | Accent and fills on Tintenblau (5.67:1); never as text on light (2.3:1 on Papier) |
| `--brass-light` | `#F59650` | Bernstein hell | Hover |
| `--brass-dark` | `#904513` | Bernstein dunkel | Text and icons on light (6.3:1 Papier, 5.55:1 Hafer, 4.64:1 Hafer 2) |
| `--rule` | `#CFC5B2` | | Hairlines on light |
| `--card-dark-line` | `#344A63` | | Borders on Tintenblau |
| `--pitch-line` | Hafer at 16 % | Spielfeldlinien | 404 page |
| `--error-on-dark` | `#F7B9A0` | | Form errors on Tintenblau (8.5:1) |

`--card-dark-b` (`#22354C`) is used only by the parked `ai.css`.

No gradients (D1); `--grad-dark`/`-light`/`-brass` are flat colours kept for older CSS. One exception since option 5 (owner, 2026-12-09): the warm glow at the foot of the waitlist panel (`.wl-river` radial gradient, `design/FlowRiver.tsx` canvas), masked into the Tintenblau.

Role tokens (`tokens.css`, see Theme below): section CSS paints page surfaces and their text with these, never with the raw tokens above. Tintenblau-by-design surfaces use the raw tokens (the page head band sets these roles locally).

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | Papier | Page surface, header pill once solid, sticky bar, menu sheet |
| `--bg-alt` | Hafer | Soft panels, tiles, proof pills, icon tiles |
| `--surface` | Papier | Cards and FAQ rows on Hafer |
| `--heading` | Tintenblau | H1–H3, link text |
| `--text` | Schiefer | Body and secondary text |
| `--line` | `--rule` #CFC5B2 | Hairlines, borders |
| `--accent-text` | Bernstein dunkel | Bernstein text, labels and icons on light |
| `--btn-bg` / `--btn-fg` / `--btn-bg-hover` | Tintenblau / Hafer / Tinte 2 | `.btn-graphit`, header CTA on light |
| `--focus` | Bernstein dunkel | Focus ring on light (Tintenblau panels set `--brass`) |

Rules:
- Bernstein as text on light only as `--brass-dark` (#F2873A on Papier is 2.3:1). Labels on Bernstein fills are Tintenblau.
- Small text at least 4.5:1, checked by axe in CI (`e2e/a11y.spec.ts`).
- No glass, no coloured side stripes. Shadows: only the four soft ones of option 2/5 (hero photo, Problem cards, «Mit Sponsuno» cards on hover, open FAQ rows); add no others.
- The demo adds its own few colours, listed under "Demo app".

## Theme

One light theme, the designed default (since 2026-11-17, owner's direction: the light/dark switch of 2026-11-10 is gone). There is no switch, no theme script and no dark palette; a dark system setting changes nothing.

- Papier page ground with Hafer panels; Tintenblau by design: the hero, «Mit Sponsuno» and waitlist panels, the static pages' page head panel and the 404 panel. These are part of the light theme, not a dark mode.
- Every page opens on Papier with a Tintenblau panel right under the header pill: the hero panel on the landing page, the page head panel (or the 404 panel) on the others.
- Wordmarks: dark (Tintenblau letters, Bernstein loop) on light: the landing header on the light page, the static header pill and every footer; light (Hafer letters, Bernstein loop) on the Tinte 2 pill over the Tintenblau panels.
- `theme-color` is Tintenblau `#1A2B40`. `color-scheme` is `light` (meta in every page entry and `:root` in `tokens.css`), so form controls and scrollbars stay light; `<meta name="darkreader-lock">` keeps dark-mode extensions off the CD colours.

## Typography

Two families (D1): **Unbounded** (titles; never running text) and **DM Sans** (text, UI), self-hosted subsets (`src/assets/fonts/`, cut from `@fontsource/unbounded` and `@fontsource/dm-sans` "latin" by `npm run fonts`), metric-matched fallbacks «Unbounded Fallback» / «DM Sans Fallback» in `tokens.css`; preloaded: DM Sans 400, 600 and Unbounded 700. A character outside the core subset still renders in the brand font from an extra file loaded on demand.

| Role | Face | Notes |
| --- | --- | --- |
| H1 | Unbounded 700 | `--fs-h1` `clamp(2.25rem, 1.4rem + 3.2vw, 3.25rem)` / 1.02; the hero sets `clamp(2.3rem, .3rem + 7vw, 6.25rem)` / 1, -0.035em |
| H2 | Unbounded 500 (option 2) | `--fs-h2` `clamp(1.9rem, 1.2rem + 2.4vw, 3.4rem)` / 1.1 |
| H3 | Unbounded 500 | 1.25rem / 1.25, -0.01em |
| Proof statement | Unbounded 500 | up to 3.5rem |
| Body | DM Sans 400 | 1.0625rem / 1.6; lead up to 1.25rem; small .875rem |
| UI, emphasis | DM Sans 600 | |

Tracking `--display-tracking` -0.02em. Kick (`.kick`, option 2): DM Sans 600 .9375rem with an 8 px Bernstein dot, above section titles (no caps). Label (`.label`): DM Sans 600 12 px caps +0.12em (`--label-tracking`) in `--accent-text`, for the waitlist legend, footer heads and the «Beispieldaten» note. Lining figures, `tnum` for numbers.

## Layout

- Container 1200 px, gutter `clamp(1rem, 4vw, 2.5rem)`, section padding `clamp(4.5rem, 3rem + 6vw, 8.5rem)`.
- Section order: see «Current landing page».
- Radii: `--radius-sm` 10 px (skip link, icon tiles), `--radius` 14 px (drawing fields), `--radius` × 1.4 (FAQ rows, notes, success box), × 1.7 (photos, cards, team tiles), × 2 (Problem cards), `--panel-r` `clamp(24px, 1rem + 2.2vw, 48px)` (hero, Problem, «Mit Sponsuno», FAQ, waitlist panels), `--radius-pill` 999 px (every button, chip, input, header pill, proof pill); round 44 px toggles. Card padding `--card-pad` (24 → 40 px).
- Header: see «Current landing page» → Header.
- Phones: the hero copy, then the photo at 4:3 (part of it below the fold on short phones); the sticky waitlist bar appears outside the hero, `#problem`, the waitlist and the footer.
- Arrow links whose label can wrap use `link-arrow link-arrow-wrap` with `LinkArrowLabel`: inline text, the last word and the arrow kept together, so the arrow follows the text on the second line instead of sitting at the far edge.
- Static page header (`PageHeader`, every page except the landing page): since 2026-12-12 the landing page's rounded pill in its light state (geometry shared in `site.css`: inset by the gutter, max 1200 px, `min-height: calc(var(--header-h) - 16px)`, 6 px padding, `--radius-pill`), on the page surface with a `--line` hairline, not fixed: dark wordmark (128 px, to the landing page), the nav centred (ink text, heading colour with a 7 % tint on hover and for the current page), the ink Warteliste button (short label at 420 px and below). Below 961 px the nav moves into a native `<details>` menu (no JS): a 44 px bars button that turns into a cross, and a rounded panel (radius 28 px, hairline, soft shadow) on the page surface under the pill, as wide as the pill, with the links in Unbounded 700 between hairlines.
- Page head band (`PageBand`, `.lg-band` > `.lg-band-panel` in `legal.css`): the first block of `<main>` on every static page, since 2026-12-12 a rounded Tintenblau panel inset like the landing hero panel (`--panel-r`, `--panel-gap`, 8 px under the pill): the H1 in Kalk, the intro in steel at lead size, links Kalk with a Bernstein hell underline; padding `clamp(2.5rem, 1.5rem + 3.5vw, 5rem)` on top, `clamp(3rem, 2rem + 4vw, 6rem)` below; the faint loop on its right from 1200 px. On reading-column pages it lines up with the 42rem column, on topic pages it is left-aligned in the container (max 46rem). `/warteliste/bestaetigt/` adds a 56 px Bernstein disc with a Tintenblau Lucide check above the H1 (aria-hidden). No motion.
- Legal pages (Impressum, Datenschutz): the static page header and the page head band (H1, intro, date), one centred column of max 42rem on the page surface, a Hafer (`--bg-alt`) table of contents as a rounded panel without a border, sections divided by hairlines, H2 in Unbounded at 28–36 px, then the light footer (`.ft-standalone`: a hairline above it). Missing contact data is shown in Bernstein dunkel with a short Bernstein rule, never hidden. No motion.
- 404 (`NotFound`, `notfound.css`, 2026-11-25): one rounded Tintenblau panel (inset like the hero panel, its halfway line clipped to it; since 2026-12-12) under the static header pill, «4 ◯ 4» in Unbounded 700 where the 0 is the centre circle (`--pitch-line`), the ball and the linesman's flag animate once without reduced motion, H1 «Abseits.», one sentence, «Zurück zum Anstoss» and the waitlist, three anchors (So funktioniert es, Über uns, Fragen), the contact line. The light footer follows without a hairline.
- `/warteliste/bestaetigt/` (`NoticePage.tsx`): the page head panel with a 56 px Bernstein check disc above the H1 (aria-hidden), then «Bis dahin» (a `.kick` label) as a rounded Hafer panel (radius 28 px) of rounded Papier rows (`gd-related`, also the parked guides' «Weiterlesen»): So funktioniert es, Über uns, Fragen, each with one small line and a round Hafer arrow disc that turns Bernstein on hover; under it the contact line (`nf-contact`). No motion.
- Waitlist confirmation (in the form): a Tinte 2 box with a Bernstein icon (check when stored; envelope on the e-mail route, with the Bernstein "E-Mail schreiben" button and the address as text beside it), no further link. Links on Tintenblau are Hafer with a Bernstein underline.
- Footer columns: Sponsuno (So funktioniert es, Über uns, Fragen, Warteliste, Nach oben; one column of landing page anchors since 2026-11-25), Rechtliches, Kontakt (the e-mail address as a link in the column's link style, the LinkedIn page, the town as plain text at the same size and 44 px row height). Below 1200 px the claim sits above them instead of beside them; they wrap on narrow screens; at 520 px and below they form a two-column grid (Kontakt alone in the last row). Then the full-width wordmark and the bottom row: the copyright and, on the landing page only, "Fotos: Symbolbilder, Bildnachweise" (the link in the row's colour, underlined). Every page (landing page since option 2, sub-pages since 2026-12-12): Papier, dark wordmark, column heads in Bernstein dunkel, links in Schiefer (Tintenblau on hover), bottom hairline `--line`; on sub-pages (`.ft-standalone`) a hairline above it too, left out on the 404 page. The claim (`footer.sub`) speaks to both sides. No programme line.
- Parked since 2026-11-25 (not built; AGENTS.md → Parked). Topic pages (`InfoPage.tsx`, `page.css`, prefix `pg-`): `/kosten/` (one overview card, max 52rem, then Nicht nur Geld), `/fragen/` (the FAQ rows in one column, max 50rem), `/ueber-uns/` (Team), each under the static page header and the page head band, which holds the first section's title as the H1 at `clamp(2.375rem, 1.5rem + 2.8vw, 3.75rem)` and its intro; the first section then starts with the legal pages' top space (`clamp(3rem, 2rem + 4vw, 5.5rem)`). Each ends with a closing block on the page surface (after a page-surface section: a hairline at container width instead of a second band): H2 (the waitlist title), one lead sentence, an optional small line (Kosten links to Fragen) and the Tintenblau waitlist button; then the standalone footer. No motion on them, except `/ki-manager/` (see Motion → Parked topic pages). Team (`team-`, on `/ueber-uns/`): four founders as cards (two columns below 961 px), each with a round portrait (88 px): the initials in Hafer on Tintenblau, then the full name (an H2 styled as H3); under them "Stand des Projekts" as one Tintenblau card with uppercase labels per step.
- Parked since 2026-11-16: `/ki-manager/` (KI-Manager bento) and `/fuer-firmen/`, which uses the guide layout (42rem column, the launch note "Bald verfügbar in der Deutschschweiz." in the Bernstein-ruled note style inside the page head band, hairline sections, numbered steps, closing row with the Tintenblau button and the Sponsor-Cockpit demo link) plus, first under the band, a Hafer box (rule border, like "Weiterlesen") with the cockpit link as a `link-arrow` (44 px) and one small ink line, and under the closing row, above a hairline, the invitation to a talk with the address as a link (`pg-cockpit`, `pg-talk`, in `guide.css`, so the page loads only the guide styles).
- Guide pages (Ratgeber, parked, not built; `guide.css`, prefix `gd-`, whose "Weiterlesen" box also styles the confirmation link list): the legal-page layout (header, page head band with the byline ("Team Sponsuno · Stand") under the intro, 42rem column, Hafer table of contents, hairline sections, standalone footer) plus: no note about Sponsuno at the top (the note style, a 2 px Bernstein rule on the left, is used by `/fuer-firmen/`), numbered steps with Bernstein dunkel numerals, a letter template as a bordered Hafer block (`figure` with a caption, `pre` in DM Sans that keeps line breaks, selectable, no copy button; under a hairline at its foot a quiet underlined "Als Word-Datei herunterladen" link with a small Bernstein dunkel download icon and the file type and size in small ink text, 44 px tall; on phones the size wraps under the label), a closing row with the Tintenblau primary button (Warteliste) and a quiet underlined product preview link (no note), and a Hafer "Weiterlesen" box listing the other guides with their descriptions. No motion, no JavaScript.

## Motion

Plan agreed on 2026-11-03 (replaces the old "one signature moment" budget). CSS scroll-driven animations (`animation-timeline: view()`) as progressive enhancement; no animation or scroll library (Motion only for the «Mit Sponsuno» drawings, AGENTS.md), no scroll hijacking, no smooth-scroll override, no JS per scroll frame.

**Gate.** `index.html` sets `html.motion` unless the visitor prefers reduced motion, and `html.scroll-fx` when motion is on and the browser supports `animation-timeline: view()` (Chrome, Edge, Safari 26). The primitives in `site.css` are additionally wrapped in `@supports` and `prefers-reduced-motion: no-preference`. Section-specific scroll rules are written under `.scroll-fx`. The parked topic page `/ki-manager/` (no app, no `.motion`; not built) sets only `.scroll-fx`, with an inline script in its head under the same conditions; the other static pages get neither.
- Without `.scroll-fx` but with `.motion` (Firefox): elements keep the `data-reveal` fade (IntersectionObserver, opacity + 12 px, 0.6 s, once). Frames, photos and lines are simply static.
- Reduced motion, no JS, prerendered HTML: final state, nothing moves. Reduced motion switched on mid-visit also drops all `.scroll-fx` animations.

**Rules.** Animate only `opacity`, `translate`, `scale` (individual transform properties) and `clip-path`; no colour, size, blur or filter animation. Exceptions (option 2/5, flagged to the owner): the Problem screens' switch slides with a slight overshoot and its knob tints, the ticks pop with an overshoot (once, in view, `html.motion`); the «Siege» wave tints to Bernstein hell; «Mit Sponsuno» cards lift with a `transform` and a shadow on hover; the waitlist's invalid e-mail shake and success fade use `transform`. No others. Scroll-linked progress is linear; time-based motion uses `--ease-out`. UI scales at most 0.92 → 1 (icons and portraits down to 0.86); photos 1.18 → 1 inside their frame. Dark surfaces and things inside a block that already fades scale without their own fade (`sfx-scale`): stacked or partial opacity turns Tintenblau into grey. Opacity reaches 1 at 60 % of an element's range, the motion ends after `--scroll-dist` (40 vh, 32 vh on phones) of scroll from the moment its top enters, i.e. when its top sits at about 60 % of the viewport. Nothing above the fold at scroll 0 is hidden (the hero only recedes on the way out; the proof statement starts at .6, never below 3:1). Pinned budget: at most two, each at most one extra viewport, none below 600 px. Used: none while `/ki-manager/` is parked (its KI-Manager bento was the one). No layout shift: only transforms, opacity and clips change. `will-change` only if profiling asks for it.

**Stroke drawing**: only the «Mit Sponsuno» drawings, through Motion's `pathLength` (stroke-dasharray/-offset), once on entry and in the hover traces; no CSS stroke animation.

**Details that keep it honest.**
- Timelines are measured against the real viewport: the default is `view(block 0px)` and every named `view-timeline` sets `view-timeline-inset: 0px` (the `auto` inset would take `scroll-padding`, i.e. the header on top and the sticky bar on phones, and shift every range).
- Focus guard (`site.css`): `.scroll-fx [data-scroll]:focus-within { animation-name: none }`. A block holding focus shows its final state at once, so keyboard focus never lands on half-faded text or a faded focus ring.
- Tall viewports: where a section can be in view at scroll 0 (portrait tablets and monitors), it must not start hidden; switch its scroll animations off with `min-height` media queries if needed.
- Forced colours: drawn hairlines (`::before` in the parked Nicht nur Geld and Team) are hidden, the real border shows.
- Compositing: `opacity`, `translate` and `scale` run on the compositor; never put them on an SVG element (Chrome does not composite individual transforms on SVG), wrap it in a `span`. `clip-path` animations (the hero photo's opening) repaint on the main thread by design; keep them few and short.

### Primitives (`site.css`, tokens in `tokens.css`)

Put `data-scroll="…"` on an element; keep `data-reveal=""` next to it where a fallback fade is wanted. One value per element, never on an element with its own CSS animation (wrap it). All primitive selectors have zero specificity, so a section class overrides them. The live landing page uses rise, fade, zoom-in (footer wordmark) and recede (hero copy) only.

| `data-scroll` | Does | Default range | Tune with |
| --- | --- | --- | --- |
| `rise` | opacity 0 → 1, `translate` from (`--scroll-x`, `--scroll-y`) to 0 | `cover 0` → `cover --scroll-dist` | `--scroll-x` (0), `--scroll-y` (40 px, 24 px on phones) |
| `fade` | opacity 0 → 1 | same | |
| `zoom-in` | opacity 0 → 1, `scale` `--scroll-zoom-from` → 1, `translate` `--scroll-zoom-y` → 0, origin 50 % 60 % | same | `--scroll-zoom-from` (.92), `--scroll-zoom-y` (16 px) |
| `draw-x` / `draw-y` | a line grows: `scale` 0 → 1 from the left / top | same | |
| `photo` | on the frame around an `img`/`picture`/`video` (a `picture` needs `display: block`, as `.hero-picture`): frame clip `inset(--scroll-photo-inset round r)` → `inset(0 round r)`, image `scale` `--scroll-photo-from` → 1; sets `overflow: clip` and the radius | `cover 0` → `cover --scroll-dist-long` | `--scroll-photo-from` (1.18, 1.12 on phones), `--scroll-photo-inset` (4 %; any `inset()` offsets, e.g. `6% 8%`), `--scroll-photo-radius` (`var(--radius)`, 14 px) |
| `frame` | a surface opens: `clip-path: inset(--scroll-frame-inset round --scroll-frame-radius)` → `inset(0 round --scroll-frame-radius-end)` | `entry 0%` → `entry min(100%, --scroll-dist-long)` (final once fully in view) | `--scroll-frame-inset` (`0 clamp(.5rem, 3vw, 3rem)`, always smaller than the gutter), `--scroll-frame-radius` (0), `--scroll-frame-radius-end` (0) |
| `recede` | to opacity `--scroll-recede-opacity`, `translate` `--scroll-recede-y`, `scale` `--scroll-recede-scale` while scrolling out; rest state = start | `exit 0%` → `exit 100%` | `--scroll-recede-y` (−6 vh), `--scroll-recede-scale` (1), `--scroll-recede-opacity` (.4) |
| `group` | no animation; under `.scroll-fx` its `data-reveal` fade is switched off because its children animate | – | |

Shared knobs: `--scroll-timeline` (default `view()`; set it to a named `view-timeline` to drive children from a section), `--scroll-range-start` / `--scroll-range-end` (any `animation-range` value; they inherit, so set them on the element unless the whole container should share them), `--scroll-i` (stagger index; each step adds `--scroll-stagger`, 4 vh, 0 on phones). `data-scroll-stagger` on a parent numbers its children 0–5. Keyframes `sfx-rise`, `sfx-fade`, `sfx-zoom`, `sfx-scale` (zoom without the fade, same knobs), `sfx-photo`, `sfx-photo-frame`, `sfx-frame`, `sfx-draw-x`, `sfx-draw-y`, `sfx-recede` may be reused in section CSS with own timelines (for pseudo-elements: name a `view-timeline` on the element and point the pseudo-element at it).

### Per section

| Section | Motion |
| --- | --- |
| Hero | Copy (kick, H1, lead, buttons) fades up 18 px once, 0.6 s, staggered; the H1 and lead start at opacity 0 too (check LCP). The photo opens from a slit (clip-path inset 46 % → 0, 0.8 s from 0.15 s). Under `scroll-fx` the stage scales .96 → 1 over 0–70vh (`scroll(root)`) and the copy recedes (`data-scroll="recede"`). «Siege» waves once (letters translate −.1em, 30 ms apart) and again on hover. Field: see `lib/heroField.ts`; paused off screen, by the toggle and under reduced motion (still frame). |
| Header | Pill from the first pixels of scroll (IntersectionObserver sentinel), dark or light by the surface behind its middle (a one-pixel observer band), .2s crossfade, no scroll handler. |
| Impact | Head and cards rise (stagger); photo hover scale 1.03. |
| ProofLine | Statement words fill .6 → 1 (view-timeline `--proof-stmt`); proof pills fade. |
| Problem | Head and cards rise; the example screens play once on `.is-in` (`html.motion`). |
| «Mit Sponsuno» | Head and cards rise; drawings by Motion (`FeaturesLive.tsx`, `LazyMotion`, `reducedMotion="user"`); card lift 4 px on hover. |
| Gegenleistungen | Head and items rise (column by column), lead fades (at most two stagger steps); the still state is the static layout. |
| TeamStrip, HomeFaq | Head and items rise; FAQ rows open natively. |
| Waitlist | Head and card rise; FlowRiver 2D canvas (stops off screen and when the tab is hidden, still frame under reduced motion, `.wl-pause`); an invalid e-mail shakes the row; success fades in. |
| Footer | Top rises; the wordmark zooms in from .9; both end at `entry min(100%, --scroll-dist)`, final once fully in view or earlier (they sit at the end of the page). Static on every other page. |
| Sticky bar | Phones (≤ 760 px): shown whenever none of the hero (`#top`), `#problem`, the waitlist and the footer is in view (IntersectionObserver). One waitlist button at a time (2026-12-12): while the bar is up (`html.sticky-cta-on`, set by `StickyCta.tsx`) and, at every width, while any part of the waitlist is on screen (`.cta-away`, set by `Header.tsx`), the header's waitlist button fades out (opacity, then `visibility: hidden`, so it leaves the tab order but keeps its space). |
| Hover | Colour and underline changes, plus the few lifts and scales named above (cards, impact photos, team discs). |

### Parked topic pages (rules for their return)

| Section | Motion |
| --- | --- |
| KI-Manager (parked `/ki-manager/`, the only topic page with `.scroll-fx`; pinned moment) | The Tintenblau device frame zooms from .8 to 1 without fading (a translucent frame reads as a grey slab); the draft sheet rises inside it; the two light cards slide in from the right (24 px, 2 vh stagger) and are final before the device. From 961 px wide and 700 px tall the bento sticks 2rem from the top for 50 vh of extra scroll (`.ai-pin`: sticky bento plus an empty hold block, under `.scroll-fx` and no-preference only); the device runs on the pin's timeline, waits at a still .86 at load (scaled from its top edge), zooms only once the bento's top has risen to 2rem + 12rem from the top, and settles at 60 % of the hold. The draft sheet, the cards, the caption and the footer are still at every width. Without the pin (short desktops, screens 2000 px tall or more, phones and tablets) the device is still too. |
| Nicht nur Geld (`/kosten/`) | Bernstein rule draws; head rises; the three kinds rise with stagger, their hairlines draw, icons scale in (.86 → 1, no own fade; the zoom sits on a `span` around the SVG). |
| Kosten (`/kosten/`) | The card zooms in (.96); the rows stay still; check marks wipe in from the left (clip-path), the open circle scales and fades in from its centre (.6 → 1); each marker is final once its top sits at about 75 % of the viewport; the note fades. |
| FAQ (`/fragen/`) | Rows rise one by one. Opening a row keeps its native height animation. |
| Team (`/ueber-uns/`) | Founders rise with stagger; hairlines draw; portraits scale in (.86 → 1, no own fade). The project status head and its steps rise; its hairline and markers are static. |

## Logo

The wordmark **«sponsuno»** in lowercase: Unbounded Bold «spons» and «o», the «un» replaced by the geometric loop (`scripts/logo.mjs`, see the D1 block; design system: "Im Wort teilen sich u und n einen Stamm und werden zur Schlaufe, so wie aus Verein und Firma eine Partnerschaft"). It is never set as text: no font has the loop. Files: `src/assets/wordmark-dark.svg` (Tintenblau letters, Bernstein loop; on light), `wordmark-light.svg` (Hafer letters, Bernstein loop; on Tintenblau); symbol: Bernstein loop on a Tintenblau square (`src/assets/Sponsuno_Icon.svg`, `public/favicon.svg`; PNG/ICO by `scripts/icons.mjs`); the loop alone (`src/assets/loop.svg`, `currentColor`). `Sponsuno_Logo_dunkel.svg` / `_hell.svg` are v1.0 files used only by the parked demo; redraw them before it returns. Clear space: the x-height of the wordmark all round. Minimum size: 16 px high on screen, 6 mm in print; below that the loop alone. Never: stretch, rotate, recolour, add shadows or outlines, type «sponsuno» with a normal u and n, or set the loop next to the word.

Share image: see «Current landing page» → Share image (option 5).

Open: test the loop's legibility with three to five people who do not know Sponsuno; trademark check of name and logo (IGE, DACH) before the launch; CMYK and Pantone for Tintenblau and Bernstein with the printer.

## Demo app

Parked since 2026-11-16 (not built, `/demo/` redirects to the homepage; AGENTS.md → "Parked (not built)"). The rules below hold when it comes back. Its stylesheets and these rules still use design system v1.0 (Graphit, Messing, Kalk; Schibsted Grotesk, which is no longer shipped). Before it returns: move it to D1 tokens and fonts and redraw `Sponsuno_Logo_dunkel/_hell.svg`.

The demo (`/demo/`) uses the same light design system in an app layout (its stylesheets write the few radii directly):

- Shell: Graphit sidebar (268 px, full height, the Kalk loop wordmark) with the role switch and navigation; a Graphit top bar with the banner ("Vorschau mit Beispieldaten", a small Messing dot) above the Kalk content column (max 1180 px). Below 900 px the sidebar becomes a Graphit bottom tab bar and the role switch moves into a row above the view.
- Way back to the waitlist: in the sidebar a short note and a full-width Messing pill ("Auf die Warteliste") above the account card; below 900 px a closing row under every view (hairline, note, graphit pill).
- Active navigation: Kalk text on a faint Kalk pill, Messing icon.
- Cards: 16 px radius, 1 px border, no shadow. Headings Schibsted Grotesk 700 (-0.025em), body 400 at 1 rem, figures tabular.
- Match criteria always appear in the same order with the same marks: Messing check (passt), half circle (teilweise), muted cross (passt nicht), each with a text equivalent.
- Status badges (pills): Anfrage and Im Gespräch Messing tint with Messing dunkel text, Vereinbart Graphit, Aktiv green (`#E3EDE4` / `#2E5A36`, demo only), Abgeschlossen and Abgesagt muted.
- Avatars: sponsors a Messing disc with Graphit initials, athletes and clubs a Graphit disc with Kalk initials (Schibsted 700). The AI-generated persona photo appears only where it is labelled "KI-generiertes Symbolbild".
- Selected tabs are Graphit pills with Kalk text; form fields have a Graphit focus border plus the standard focus outline.
- Kit classes are prefixed `ui-`; each view prefixes its own classes (`ov-`, `mt-`, `ps-`, `as-`, `pf-`, `sp-`). Each view's stylesheet loads with the view, after `demo.css`: to change a kit element inside a view, use a selector with one class more than the kit rule (AGENTS.md → The demo).
- Loading: the shell and the first view paint together; if a view is not loaded yet when someone switches to it, its area stays empty for that moment (no spinner, no skeleton).
- Without JavaScript: one Graphit line on the Kalk body (`demo-noscript`) with an underlined link to the landing page.

## Imagery

- Landing page: free stock photos (Pexels licence or Unsplash licence only), in `src/assets/photos/`: the hero team photo (`hero-team.jpg`, Pexels, Franco Monsalvo) and three Impact photos (athlete, sport club, culture club). They are named as Symbolbilder in the landing page footer ("Fotos: Symbolbilder, Bildnachweise") and in the Impressum, and they are never presented as Sponsuno users, partners or customers. Every one has an entry in `photoCredits` (content.ts), which the Impressum lists. `audience-firma.*` and `mtb-athlete-104.*` are unused leftovers (still encoded by `scripts/photos.mjs`; keep for the parked pages and demo, or delete).
- Choosing stock photos: real people in a Swiss, Alpine or plainly European setting, natural light, not posed-corporate. No legible brand logos or sponsor prints, no recognisable celebrities, no children as main subject. Prefer views where the people are not the point (backs, side views, hands at work).
- One grade for the set: after cropping, the Impact photos get one shared grade (saturation evened out, levels 3–98 %, a slight warm tint in the highlights and a cool blue-grey tint in the shadows) so they read as one series. Keep the grade when a photo is replaced.
- Preparing them: crop and resize with `sips` to at most twice the display size (Impact photos 640 × 480; hero: 1920 × 1080 master), JPEG quality about 58–78, strip metadata (`jpegtran -copy none -optimize -progressive`), aim for under 100 KB each (the hero master is larger). Originals stay outside the repo (`../photo-originals/`). The graded JPEG is the master: `npm run photos` encodes AVIF versions from it (Impact photos 480 and 640 px wide at quality 55; hero 960/1440/1920w at quality 50; visually equal at display size), served through `<picture>` with the JPEG as fallback, so crop and grade stay the same. Every `<img>` gets `width`/`height`, a German `alt` that describes the picture, `decoding="async"` and `loading="lazy"` below the fold (the hero photo: `fetchPriority="high"`, not lazy).
- Demo: the AI-generated persona portrait (`src/assets/symbolbild-mtb-192.jpg`) stays there, always labelled "KI-generiertes Symbolbild".
- Founders: initials on round Tintenblau discs (TeamStrip / `Portrait.tsx`; no photos since 2026-11-25, owner). Only real, consented photos of the four founders may replace them; never stock or generated faces.
- Next step: a consented photo day (athletes, a sport club, a culture club, a local business owner, the founders, two or three places in the region), graded consistently (warm highlights, Tintenblau-leaning shadows). Those photos then replace the stock Symbolbilder.
- Logo files come from `scripts/logo.mjs` (`src/assets`). Do not recolour, stretch or add effects.

## History

Earlier looks, kept for their dated decisions. Nothing here describes the live page.

- **Option 2** (2026-12-07, branch `redesign/option-2`, after Construct Design's `furnace`; the base of the live look): the light-page system option 5 builds on. Light page (Papier) with inset panels that have big rounded corners (`--panel-r`, `--panel-gap`): the hero in a Tintenblau panel with the Bernstein «Flutlicht» curtain (`src/lib/heroCurtain.ts`, 2D canvas; removed in option 5), the trio «Was passt zu Ihrer Firma?» with three small example screens on a Hafer panel, «Mit Sponsuno» as four Hafer cards on a Tintenblau panel, the FAQ as white rows on Hafer, and the waitlist as a closing Tintenblau panel with the Bernstein ribs glowing up from below (CSS only; removed in option 5). Pill buttons and chips, `.kick` labels (dot + text) instead of uppercase labels, Unbounded 500 for H2 and H3. The landing footer is light with the dark wordmark; sub-pages keep the Tintenblau footer. This departs from the D1 square-corner rule on purpose. To go back to square corners, set the radius tokens to 0.
- **Option 5 build notes** (2026-12-09, built on option 2 at `6fc2723`): owner: the hero of option 1 (#39, «Anpfiff») with the rounded elements of option 2 (#40, before its shader pass), and a photo of a team celebrating instead of the app window. `HeroBoard.tsx` and `lib/heroCurtain.ts` were removed with the board and the Bernstein curtain; the waitlist's Bernstein ribs gave way to the FlowRiver. Everything under the hero is option 2 as it was before its shader pass.
- **Option 1 «Anpfiff» with the match board** (2026-12-07 to 2026-12-09, branch `redesign/hero-cinematic`; after tobiadonadon.com and the Construct Design archetype «the product runs the first screen», ref. `rota`): Tintenblau, centred launch label, very large centred H1 «Sponsoring, das **zusammenpasst.**», then the match board (`HeroBoard.tsx`) on Hafer: a regional firm, five fictional projects, a 4/4 match card; it opened from a slit, ran by itself on one beat, settled, and had its own pause toggle (`.board-pause`) that also stopped the «Punkte» field behind it. Header: a floating, centred, solid bar inset from the window edge, square, never glass (pill since option 5). Second pass the same day (owner: header "looks a bit weird", start too slow, rest of the page "looks old"): logo / centred links / call to action in one bar; shorter hero load; the three questions in `#problem` as cards dealt in a loose hand (after `stage-cards`); the waitlist ending on the hero's match card beside the form (`WaitlistMatch.tsx`, `content.ts` → `waitlistMatch`). The hand of cards and WaitlistMatch were dropped with option 2/5; `WaitlistMatch.tsx` and `waitlistMatch` are unused leftovers.
- **Hero «Anstoss» with the «Punkte» field** (owner's choice 2026-11-24, after mock-ups in `../hero-concepts/ci-d1/`; replaced 2026-12-07): very large H1 «Sponsoring, das **zusammenpasst.**» in two lines, halfway line and centre circle, lead and buttons at the foot; behind it the WebGL dot grid (`lib/heroField.ts`), a pause button, a quiet zone behind the lead. This replaced the line in «What we removed» about WebGL shaders for this one use.
- **D1 homepage** (2026-11-24 to 2026-12-07; second pass 2026-11-24 after «still looks the same»: fewer boxes, more air): hero → one large statement with the proof points under a rule (soda.today; the Hafer sheet widened out of the Tintenblau, `data-scroll="frame"`) → «Heute» in two columns (Beside, Linear) → «Mit Sponsuno» on Tintenblau as a horizontally scrolling, snapping row of four Hafer cards with square arrow buttons (fifth form 2026-11-25, owner: horizontal row with arrows, drawings like Fruitful's) → «Für wen» on Hafer 2 (redrawn 2026-11-25; Mobbin: Mural, Maze): four cards with drawings (`audienceArt.tsx`), no photos («So funktioniert es» with its segmented switch was removed the same day: it repeated «Mit Sponsuno», which then took the id `#ablauf`) → team row (small square initials) → FAQ on Hafer 2 → waitlist centred on Tintenblau, roles as one segmented row (Gumroad) → footer with the large wordmark. Since 2026-11-25 the header and footer link only the landing page anchors; the topic pages are parked. Square corners everywhere.
- **Sponsor focus** (December 2026): the hero line «Gemeinsam Siege feiern.» first sat in the «Anpfiff» hero with the board showing the sponsor's side; «Erfolge, die man teilt.» follows the hero; the decision prompts, process and home FAQ address sponsors, while all waitlist roles, shared anchors and queued sign-up links remain available.
- **Design system v1.0** (Graphit, Messing, Kalk; Schibsted Grotesk 400/600/700; Alex's design-system artifact), live 2026-11-16 to 2026-11-24 (PR #23), replaced by D1. It had replaced the navy/gold/Cormorant look of the CD manual. Its values: Graphit `#1D2125`, Graphit hell `#2E343A`, Kalk `#F5F3EE`, Kalk dunkel `#E6E1D6`, Textgrau `#5A6068`, Messing `#C9A15B` (dunkel `#74592A`), 135° gradients between neighbouring tones, 16 px card radii, no shadows. The parked demo still uses it.
- **November 2026 landing page** (before D1): Hero (graphit) → Scroll story → Proof line → Für wen (four photo cards) → So funktioniert es (two track cards, one per side of the market) → waitlist and footer as one graphit block, whose surface opened from an inset rounded card to full bleed (signature 2). Kosten, Nicht nur Geld, FAQ and Team then moved to topic pages, the KI-Manager to `/ki-manager/`. The hero carried a start frame (input tiles, hairline wires into one node, a product window with pairs), with brass pulses along the wires (`stroke-dashoffset`).
- **Scroll story** (2026-11-03 to 2026-11-24): sticky stage beside text steps, Harvey reference; removed in the D1 redesign; sources in git history (`Story.tsx`).
- **References for the November 2026 redesign** (Mobbin unless named): Attio, Plane, incident.io, Railway (three-layer hero next to a product visual); SchoolAI, Later, Sweatpals (audience-named CTAs for a two-sided marketplace); Copilot Money (dark hero with one soft glow); Klaviyo, Calendly, Mintlify (one framed product card as the hero visual); Dovetail, Customer.io, Clay (input tiles merging into one node, the old start frame); Oyster (two-track "how it works"); Sana, Claude (bento with one dark product card); Fresha (fee rows instead of plan cards); Hims (two-column FAQ with a sticky title); Telescope (minimal waitlist block); Oryzo, Justin Jefferson (Awwwards: one signature idea, strict two-colour discipline).
- **Unused leftovers** (not imported by any built page; owner or team decision: delete them, or list them as parked): `Audience.tsx` / `audienceArt.tsx` / `audience.css` (D1 «Für wen», replaced by Impact on 2026-12-07; `features.css` still styles `.aud-art` with the drawings), `WaitlistMatch.tsx` and `waitlistMatch` (option 1), `heroBoard` (option 1), `match` (scroll story match card), photos `audience-firma` and `mtb-athlete-104`.
