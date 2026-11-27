# Trailbook

Personal adventure and travel OS — mobile-first PWA, responsive on
desktop. See `PROJECT_SPEC.md` for the full product spec,
`IMPLEMENTATION_PLAN.md` for milestone status, and `DECISIONS.md` for why
specific dependency versions and patterns were chosen.

**Status:** Milestone 2 (trips) complete. Sign in/up, a real Postgres
schema with RLS, profile settings, and the full trip lifecycle (create,
edit, archive/restore, filter/search/sort) are live against a real
Supabase project. No itinerary/budget/booking UI yet.

## Stack

React Router 7 (framework mode, SSR) · TypeScript · Tailwind CSS v4 ·
Supabase (Postgres, Auth, `@supabase/ssr`) · Zod · React Hook Form ·
Vite · Vitest + Testing Library · Playwright · ESLint + Prettier ·
lucide-react icons.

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

This builds the app and serves it on `:3000` automatically (see
`playwright.config.ts`), and runs against the Supabase project configured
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
    app-layout.tsx               # session gate + AppShell for everything else
    more/settings.tsx              # profile settings (reads/writes `profiles`)
    ...                               # one file per route; more/ is a nested layout
  components/
    layout/                  # app shell, nav, header, theme toggle, AuthShell
    ui/                        # Button, Card, EmptyState, Input, Label
  lib/
    utils/cn.ts                 # className helper
    theme.ts                      # light/dark theme logic
    supabase/                       # database.types.ts, browser.ts, server.ts, session.ts
    validation/                       # Zod schemas for actions (auth, profile)
supabase/
  migrations/                # hand-written SQL, applied via the Supabase MCP server
tests/
  unit/                            # Vitest
  e2e/                               # Playwright (global-setup.ts seeds an e2e test user)
public/                                # static assets, manifest, icons
```

Feature-specific folders (`app/features/`, `app/services/`, etc.) will be
added starting Milestone 2 — see `DECISIONS.md` M0-10.
