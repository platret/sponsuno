# Sponsuno App – prototype v1

The first clickable version of the Sponsuno platform, live at **https://app.sponsuno.ch**. It runs entirely in the browser
on **fictional sample data** (`src/data/`): no backend, no accounts, nothing is sent, no tracker (no Umami). What a
visitor does (saved firms, sent drafts, ticked tasks, profile edits) is kept in their browser's `localStorage` (key
`sponsuno-app-v2`; the photo choices under `sponsuno-ki-photos` and `sponsuno-prof-photos`, all three defined in
`src/lib/store.tsx`) and can be reset in the sidebar or the phone account menu ("Beispieldaten zurücksetzen", which
clears all three). The website's Datenschutzerklärung describes this in its section "App-Prototyp" (`../src/content.ts`
→ `legal.datenschutz`, id `app`): a new storage key, a tracker or anything that leaves the browser needs that section
changed first. Supabase replaces the data layer later (see "Next steps").

It is a separate package and a separate Cloudflare Worker (`sponsuno-app`, static assets only) next to the website in
the repo root. The website's rules in `../AGENTS.md` (copy, honesty) and the brand in `../DESIGN.md` (Markenhandbuch
«Entwurf D1») apply here too.

## Commands

```bash
cd app
npm install
npm run dev        # http://localhost:5174/
npm run build      # app tests, typecheck, build into dist/, then scripts/headers.mjs writes the cache rules into dist/_headers
npm run preview    # serve dist/ at http://localhost:4174/
npm test           # node --test test/*.test.ts: the stored-state check (Node 22.18+, type stripping, no build step)
```

CI (`.github/workflows/deploy.yml`, job `app`) runs `npm run build` (app tests, typecheck, build) and a `wrangler deploy --dry-run` on every PR and push. PRs get a preview at
`https://pr-<n>-sponsuno-app.platret-alex.workers.dev`; `main` deploys the Worker to **https://app.sponsuno.ch**
(custom domain in `wrangler.jsonc`, connected with the owner's OK on 2026-12-01; Cloudflare manages only that one DNS
record, the Infomaniak mail records stay untouched). Every response carries `X-Robots-Tag: noindex` (`public/_headers`)
and `robots.txt` disallows all: the prototype is reachable but not listed in search engines.

Caching: one year `immutable` only for the hashed files that exist. `scripts/headers.mjs` (run by `npm run build`)
writes one exact-path rule per file in `dist/assets/` into `dist/_headers`, in place of the `#assets-cache-rules`
marker in `public/_headers`, and fails above Cloudflare's 100 rules (48 on 2026-12-12) or if an `/assets/*` splat
comes back. Why: the Worker uses `not_found_handling: "single-page-application"`, so a missing `/assets/` URL (an old
chunk hash after a deploy) gets `index.html` with status 200, and Cloudflare applies `_headers` rules by request path,
so a splat made that `index.html` immutable for a year. Now it keeps Cloudflare's default (`max-age=0,
must-revalidate`). It is still a 200 with HTML, not a 404 (that would need a Worker script for `/assets/*`); the lazy
import of a view then fails and the view's error screen offers a reload.

## Robustness

- **Stored state** (`src/lib/validate.ts`): `load()` in `store.tsx` accepts the stored value only if it fits the
  current shape: every field the reducer and the views read (types, enum values that lookup tables are keyed by,
  arrays), and every id a view resolves without a fallback (the two personas, the club and firm of each partnership,
  the firm and partnership of each draft, the partnership of each appointment). Otherwise it drops the value and starts
  from the seed. Stale ids in the saved and hidden lists are filtered out. The state is written as
  `{ version: 2, ...state }` (`STATE_VERSION`); another version is dropped, a value without one (written before
  2026-12-12) is still checked. When the data model changes, bump `STATE_VERSION` or the key, and extend the check
  and `test/validate.test.ts` (which also proves the seed passes).
- **Error screens** (`src/components/ErrorBoundary.tsx`, `src/styles/error.css`): one boundary at the root
  (`main.tsx`, full screen in Tintenblau) and one around the routed views (`App.tsx`, inside the shell, cleared when the
  path changes). Both show «Etwas ist schiefgelaufen.», a Bernstein button that resets the Beispieldaten (drops every
  stored key) and reloads, and a link to the start.
- **Legal links** (`src/components/Legal.tsx`): Impressum and Datenschutz on sponsuno.ch, on the start screen, in the
  sidebar foot and in the phone account menu; they open in a new tab with a visually hidden "(öffnet in neuem Tab)",
  like the website's external links.

## Two sides, one prototype

The start screen asks "Ich suche Sponsoren" or "Ich möchte sponsern" and opens one fixed persona each. The account
menu in the sidebar switches sides. `?as=seeker` or `?as=sponsor` on any link signs in directly (handy for sharing a
screen).

| Club side (persona VC Talwind Winterthur) | Firm side (persona Brunner Haustechnik AG) |
| --- | --- |
| `/uebersicht` greeting, KPIs, KI weekly brief (max. 3 items), tasks, pipeline, dates, suggestions | `/firma/uebersicht` budget, new requests, visible return, dates |
| `/sponsoren`, `/sponsoren/:id` find firms with transparent matching on four criteria, request dialog | `/firma/entdecken`, `/firma/entdecken/:id` discover clubs and athletes, their dossier |
| `/partnerschaften`, `/partnerschaften/:id` board and list, counter-services with proof, history | `/firma/anfragen`, `/firma/anfragen/:id` request inbox: accept, propose a talk, decline |
| `/ki-manager`, `/ki-manager/:id` drafts with reason and sources, edit, send only after a tap | `/firma/partnerschaften`, `/firma/partnerschaften/:id` the same partnerships from the firm's view |
| `/profil` the club's dossier and sponsoring packages | `/firma/profil` sponsoring criteria and budget |

The prototype runs on a fixed "today" (`TODAY` in `src/data/seed.ts`, 1 December 2026) so deadlines stay consistent.

## Structure

```
src/
  data/       types.ts (the model, close to future tables), sponsors.ts, seekers.ts, seed.ts (partnerships, drafts,
              tasks, dates, notifications for the two personas)
  lib/        store.tsx (one reducer, localStorage), validate.ts (shape check of the stored state), match.ts (four criteria, every result explains itself),
              router.ts (History API, ~60 lines), format.ts (CHF, Swiss German dates)
  components/ Shell (sidebar, top bar, tab bar), ui.tsx (Link, Avatar, StagePill, MatchMeter, Loop, Dialog, toasts …),
              ErrorBoundary.tsx (error screens), Legal.tsx (Impressum and Datenschutz links),
              RequestDialog.tsx («Anfrage vorbereiten» dialog), KiDraft.tsx (a KI-Manager draft in its editor), KiLoop.tsx
              (the KI-Manager's loop face), KiWriter.ts (template texts and rewrites, no model), DealShared.tsx (parts
              shared by the partnership views), FirmKit.tsx (firm-side helpers)
  views/      one file per screen
  styles/     tokens.css, base.css (primitives), shell.css, error.css, one file per view with its own class prefix
test/         validate.test.ts (node --test, not part of the build or the typecheck)
scripts/      headers.mjs (post-build: exact-path cache rules in dist/_headers)
```

## Design notes

D1 as on the website: Tintenblau carries (sidebar, dark cards), Hafer is the ground, Bernstein marks the one main
action per screen; Unbounded for titles, DM Sans for text; square corners. App extras, not in the handbook:
`--card` (Hafer hell `#F6F2EA`) for cards on Hafer, the four illustration tints for avatar tiles, state colours for
success/warning/danger, and one soft shadow for floating layers (menus, dialogs, toasts). The loop of the logo is the
KI-Manager's only face. Pattern references from Mobbin are named at the top of each view.

## Next steps

1. Supabase (EU region): tables from `src/data/types.ts`, row-level security per club/firm, auth (magic link).
2. Replace the reducer actions with API calls (the action names already match).
3. KI-Manager: drafts from the Claude API in a Worker route, with the rules already shown in the UI (reason, sources,
   nothing leaves without a tap).
4. Real sponsor data (opt-in profiles) and e-mail via Brevo.
