# Deploying Trailbook

This is documentation only — no deployment has been performed as part of
writing it. It describes what's actually true about this build today,
not an untested claim about any specific platform.

## What this app actually is

`npm run build` produces a standard React Router 7 SSR build: a client
bundle (`build/client/`) and a Node server bundle (`build/server/`).
`npm start` runs that server bundle with `@react-router/serve` — a
long-running Node HTTP server, not a set of serverless functions. That
shape deploys as-is to any host that runs a persistent Node process.

PROJECT_SPEC.md names "Vercel or another compatible platform." This repo
has no Vercel-specific adapter installed (`@vercel/react-router` or
similar) or `vercel.json`, so the zero-config path today is a plain Node
host, not Vercel specifically — see below for what Vercel would need.

## Recommended: a plain Node host

Railway, Render, Fly.io, or any VPS/App Platform that runs a Node
process all work the same way here:

1. **Build:** `npm run build`
2. **Start:** `npm start` (runs `node --env-file-if-exists=.env.local ./node_modules/.bin/react-router-serve ./build/server/index.js` — in production, env vars should come from the platform's own secret/env store, not a `.env.local` file; that flag is a documented no-op when the file doesn't exist, see `DECISIONS.md`)
3. **Node version:** >=22.12.0 (see `package.json`'s `engines` field)
4. **Port:** the server reads `PORT` from the environment (React Router's default via `@react-router/serve`); most platforms set this automatically

### Required environment variables

Copy the shape of `.env.example`. All of these must be set on the
hosting platform (not committed anywhere):

| Variable                   | Where it's used                                           | Safe in the client bundle?              |
| -------------------------- | --------------------------------------------------------- | --------------------------------------- |
| `SUPABASE_URL`             | Supabase client (browser + server)                        | Yes — by design (`DECISIONS.md` M0-12)  |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase client (browser + server)                        | Yes                                     |
| `SUPABASE_SECRET_KEY`      | Server-only Supabase admin operations                     | **No — server-only, never expose this** |
| `MAPBOX_PUBLIC_TOKEN`      | Map rendering (`app/lib/maps/`)                           | Yes — it's a Mapbox _public_ token      |
| `AI_PROVIDER_API_KEY`      | AI assistant (`app/lib/ai/provider.ts`, an Anthropic key) | **No — server-only, never expose this** |

The app degrades gracefully, not fake-functionally, if `MAPBOX_PUBLIC_TOKEN`
is unset: map views show a real "not configured" message instead of a
broken or fake map (`app/lib/maps/MapView.tsx`). The same holds for
`AI_PROVIDER_API_KEY`: unset, `/more/assistant` shows a real "isn't
configured" message instead of a broken chat UI
(`app/lib/ai/provider.ts`'s `isAiConfigured()`).

### Supabase project setup

The app expects a Supabase project with this repo's migrations already
applied (`supabase/migrations/`, hand-written SQL — see the `supabase`
skill's workflow in this repo's `.claude/skills/`). There is no
automatic migration-on-deploy step; migrations are applied to the
Supabase project directly (via the Supabase MCP server or CLI) as part
of development, independent of when the app itself is deployed. Before
pointing a deployment at a Supabase project, confirm:

- All migrations in `supabase/migrations/` have been applied (`supabase migration list` or the MCP `list_migrations` tool, compared against the files in that folder).
- RLS is enabled on every table (it is, as of this milestone — re-run `get_advisors(type="security")` after any future schema change).
- The Storage buckets this app uses (`documents`, `receipts`) exist with their policies applied.
- Auth email settings (confirm-email on/off, SMTP if not using Supabase's limited built-in sender) are configured deliberately, not left on defaults — this changes what a real signed-up user sees (see `tests/e2e/auth.spec.ts`'s sign-up test for the two outcomes this code already handles).

### Service worker / PWA notes

`public/sw.js` registers at the site root and is scope-limited by design
(`DECISIONS.md` M7-04) — it doesn't need any platform-specific
configuration, but it does need to be served over HTTPS (every
platform above does this by default) since service workers refuse to
register over plain HTTP (localhost is exempted for development).

## If deploying to Vercel specifically

Vercel's zero-config path for React Router 7 expects the framework's
Vercel preset (`@vercel/react-router`, added to `react-router.config.ts`
as a `presets` entry) so the build output maps to Vercel's serverless
function format instead of a long-running Node server. That preset is
not installed in this repo — adding it is a dependency decision for
whoever deploys this, not made here. Without it, Vercel can still run
this as a persistent Node process under its "Other Framework" setting
with a custom build/start command (same as the plain Node host section
above), but that forgoes Vercel's edge/serverless-specific features.
