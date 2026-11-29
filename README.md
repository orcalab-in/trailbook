# Trailbook

Personal adventure and travel OS — mobile-first PWA, responsive on
desktop. See `PROJECT_SPEC.md` for the full product spec,
`IMPLEMENTATION_PLAN.md` for milestone status, `DECISIONS.md` for why
specific dependency versions and patterns were chosen, and
`DEPLOYMENT.md` for how to run this in production.

**Status:** Milestone 9 (AI assistant) complete. Sign in/up, a real Postgres
schema with RLS, profile settings, the full trip lifecycle, a
day-based itinerary, a global/trip-scoped places library with a real
Mapbox map, a must-try list, budget tracking (per-trip allocations,
multi-currency expenses, receipts via Supabase Storage, charts, CSV
export), a booking vault (flights, stays, tickets — all with a
chronological timeline), a document vault (standalone, trip-scoped, or
booking-scoped attachments), a per-trip checklist and packing list
(with seeded, read-only checklist templates, and the user's own fully
editable, reusable packing templates), a global bucket list
(filters, map view, convert-to-trip/link-to-trip), offline support
(installable manifest, a hand-written service worker, an offline view
cache for the trip overview/itinerary/checklist/packing pages, and an
offline mutation queue for checklist toggles and expense creation),
a polish pass (nested error boundaries, popover keyboard/focus
handling, WCAG-computed contrast fixes, per-trip and full-account
JSON export/backup with a signed-link file list, and deployment docs),
and an AI trip-planning assistant (`/more/assistant` — read-only tools
scoped to the signed-in user's own data, draft-and-confirm writes,
daily usage limits, provider-neutral behind LangChain's `BaseChatModel`
so a second provider can be added later) are all live against a real
Supabase project.

## Stack

React Router 7 (framework mode, SSR) · TypeScript · Tailwind CSS v4 ·
Supabase (Postgres, Auth, `@supabase/ssr`, Storage) · Zod · React Hook
Form · Mapbox GL JS · Recharts · LangChain (`langchain` +
`@langchain/anthropic`) · Vite · Vitest + Testing Library · Playwright ·
ESLint + Prettier · lucide-react icons. Offline support (service
worker, IndexedDB) is hand-written against native browser APIs — no
`vite-plugin-pwa`/Workbox or `idb` (see `DECISIONS.md`
M7-01).

## Requirements

- Node.js `>=22.12.0` (check with `node -v`)
- A Supabase project (see "Supabase setup" below)

## Setup

```bash
npm install
cp .env.example .env.local
```

### Supabase setup

1. Create a project at [supabase.com](https://supabase.com) (or use an
   existing one).
2. Fill in `.env.local`:
   - `SUPABASE_URL` — Project Settings → Data API → Project URL.
   - `SUPABASE_PUBLISHABLE_KEY` — Project Settings → API Keys →
     `sb_publishable_...` (safe to expose to the browser).
   - `SUPABASE_SECRET_KEY` — Project Settings → API Keys →
     `sb_secret_...` (server-only; used by `tests/e2e/global-setup.ts` to
     create the e2e test account — never exposed to the client).
3. Apply the migrations in `supabase/migrations/` to that project, in
   order (via the Supabase CLI, the SQL editor, or the Supabase MCP
   server's `apply_migration`/`execute_sql` tools — this project has no
   local Supabase CLI/Docker setup; see `DECISIONS.md` M1-09).
4. Regenerate `app/lib/supabase/database.types.ts` after any schema
   change (`supabase gen types typescript` or the MCP
   `generate_typescript_types` tool).

`.env.local` is gitignored and never committed.

### Map setup (optional)

The places map view needs a Mapbox public token:

- `MAPBOX_PUBLIC_TOKEN` — create a token at
  [account.mapbox.com](https://account.mapbox.com/access-tokens/) and
  set it in `.env.local`. It's a Mapbox _public_ token, meant for
  client-side use (see `DECISIONS.md` M3-05).

Without it, the map view shows a plain "not configured" message
instead of a map — everything else works normally.

## Run

```bash
npm run dev             # start the dev server at http://localhost:3000
```

```bash
npm run build            # production build (client + server bundles)
npm run start             # serve the production build at :3000
```

`npm run start` loads `.env.local` if present (via Node's
`--env-file-if-exists`, see `DECISIONS.md` M1-10) — in a real deployment,
set `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY`/`SUPABASE_SECRET_KEY` as
actual environment variables instead; no `.env.local` is needed there.

## Quality checks

```bash
npm run typecheck         # react-router typegen + tsc --noEmit
npm run lint              # eslint .
npm run lint:fix          # eslint . --fix
npm run format             # prettier --write .
npm run format:check       # prettier --check .
npm run test                # vitest run (unit tests, jsdom)
npm run test:watch           # vitest (watch mode)
```

## End-to-end tests

Playwright needs its browser binaries installed once per machine (not run
automatically on `npm install` — see `DECISIONS.md` M0-09):

```bash
npx playwright install chromium webkit
npm run test:e2e
```

This builds the app and serves it on `:3100` automatically (see
`playwright.config.ts` — a dedicated port, not the common default 3000,
so it can't silently reuse an unrelated project's dev server; see
`DECISIONS.md` M3-07), and runs against the Supabase project configured
in `.env.local` — a global setup step ensures a fixed e2e test account
exists before the suite runs.

## Project structure

```text
app/
  routes.ts                # route config (React Router framework mode)
  root.tsx                  # document shell, error boundary, theme script, env loader
  app.css                    # Tailwind import + design tokens (@theme)
  routes/
    auth/                      # sign-up, sign-in, sign-out — outside the app shell
    app-layout.tsx               # session gate + AppShell, exposes userId (Milestone 7)
    trips/                         # list, new, overview, edit, itinerary, budget, bookings, documents, checklist, packing (M2–6)
    explore/                         # places + must-try CRUD (Milestone 3)
    bucket-list/                       # index, new, item detail, edit (Milestone 6)
    more/settings.tsx                 # profile settings (reads/writes `profiles`)
    more/templates.tsx                  # read-only checklist template preview (Milestone 6)
    ...                                  # one file per route; more/ is a nested layout
  features/
    trips/, places/, itinerary/, must-try/, budget/, bookings/, documents/,
    checklist/, packing/, bucket-list/   # Zod schemas, forms, helpers
    checklist/ChecklistToggle.tsx                        # offline-aware toggle (Milestone 7)
    shared/location-category.ts                         # category domain shared by places/itinerary
  components/
    layout/                  # app shell, nav, header, theme toggle, AuthShell
    layout/SyncStatus.tsx, OfflineBanner.tsx    # pending-sync panel, cached-data banner (M7)
    ui/                        # Button, Card, EmptyState, Input, Label, Select, ...
  lib/
    utils/cn.ts                 # className helper
    theme.ts                      # light/dark theme logic
    datetime/zoned.ts               # IANA timezone <-> UTC conversion (no date library)
    maps/                             # map provider abstraction + Mapbox implementation
    supabase/                           # database.types.ts, browser.ts, server.ts, session.ts
    validation/                           # Zod schemas for actions (auth, profile)
    offline/                              # IndexedDB, mutation queue, view cache, SW registration (M7)
supabase/
  migrations/                # hand-written SQL, applied via the Supabase MCP server
tests/
  unit/                            # Vitest
  e2e/                               # Playwright (global-setup.ts seeds an e2e test user)
public/                                # static assets, manifest, icons, sw.js, offline.html (M7)
```
