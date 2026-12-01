# Sponsuno App – prototype v1

The first clickable version of the Sponsuno platform, live at **https://app.sponsuno.ch**. It runs entirely in the browser
on **fictional sample data** (`src/data/`): no backend, no accounts, nothing is sent. What a visitor does (saved firms,
sent drafts, ticked tasks) is kept in their browser's `localStorage` (key `sponsuno-app-v2`) and can be reset in the
sidebar ("Beispieldaten zurücksetzen"). Supabase replaces the data layer later (see "Next steps").

It is a separate package and a separate Cloudflare Worker (`sponsuno-app`, static assets only) next to the website in
the repo root. The website's rules in `../AGENTS.md` (copy, honesty) and the brand in `../DESIGN.md` (Markenhandbuch
«Entwurf D1») apply here too.

## Commands

```bash
cd app
npm install
npm run dev        # http://localhost:5174/
npm run build      # typecheck + build into dist/
npm run preview    # serve dist/ at http://localhost:4174/
```

CI (`.github/workflows/deploy.yml`, job `app`) typechecks and builds on every PR and push. PRs get a preview at
`https://pr-<n>-sponsuno-app.platret-alex.workers.dev`; `main` deploys the Worker to **https://app.sponsuno.ch**
(custom domain in `wrangler.jsonc`, connected with the owner's OK on 2026-12-01; Cloudflare manages only that one DNS
record, the Infomaniak mail records stay untouched). Every response carries `X-Robots-Tag: noindex` (`public/_headers`)
and `robots.txt` disallows all: the prototype is reachable but not listed in search engines.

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
  lib/        store.tsx (one reducer, localStorage), match.ts (four criteria, every result explains itself),
              router.ts (History API, ~60 lines), format.ts (CHF, Swiss German dates)
  components/ Shell (sidebar, top bar, tab bar), ui.tsx (Link, Avatar, StagePill, MatchMeter, Loop, Dialog, toasts …)
  views/      one file per screen
  styles/     tokens.css, base.css (primitives), shell.css, one file per view with its own class prefix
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
4. Real sponsor data (opt-in profiles), e-mail via Brevo, then app.sponsuno.ch.
