# Decisions

Technical decisions made during implementation, with the tradeoffs behind
them. Entries are append-only; superseding a decision gets a new entry that
references the old one rather than editing history.

## M0-01: React Router 7.18.7, not React Router 8

**Decision:** Pin `react-router` and the `@react-router/*` packages to
`7.18.7` (current end of the v7 line) rather than `8.5.3` (current latest,
released June 2026).

**Why:** `PROJECT_SPEC.md` names "React Router 7" as the stack. Verified
against the official docs and npm registry (2026-11-27):

- `react-router@8` requires Node `>=22.22.0`. This machine runs Node
  `22.14.0`. Upgrading Node is a reasonable ask later, but not a silent
  dependency bump to make in Milestone 0.
- v8's changes (middleware-on-by-default, route module splitting,
  `react-router-dom` removal) don't affect anything Milestone 0 needs —
  there are no loaders/actions/middleware yet.
- v7.18.7 already supports the v8 behaviors as opt-in `future.v8_*` flags
  (enabled in `react-router.config.ts`), so the eventual v7 → v8 upgrade
  (once a Node 22.22+/24+ baseline is acceptable) should be a dependency
  bump with no code changes.

**Reversible:** Yes — bump the four `react-router`/`@react-router/*`
versions to `^8` and remove the `future` block once Node is upgraded.

## M0-02: TypeScript 5.9.3, not TypeScript 7

**Decision:** Pin `typescript` to `5.9.3`, not the current `latest`
dist-tag (`7.0.2`).

**Why:** TypeScript 7.0 (released July 2026) is the new Go-based native
compiler. Per Microsoft's own announcement, it does not yet ship a stable
programmatic compiler API — `typescript-eslint` (and most editor/build
tooling that imports `typescript` as a library) cannot run on it until
7.1. Since Milestone 0 explicitly requires working lint + typecheck,
shipping on 7.0 would mean either no type-aware linting or a brittle
`@typescript/typescript6` alias workaround. 5.9.3 is the last fully
tooling-compatible release and is what `typescript-eslint@8.74.0` and
`@react-router/dev@7.18.7` both declare support for.

**Revisit when:** `typescript-eslint` ships support for TS 7's compiler
API (tracked upstream, expected around the 7.1 line).

## M0-03: jsdom pinned to 29.1.1, not latest (31.0.1)

**Decision:** `jsdom` (a Vitest peer, used for DOM-based unit tests) is
pinned to `29.1.1`.

**Why:** `jsdom@31` requires Node `^22.22.2 || ^24.15.0 || >=26.0.0`; this
machine's Node `22.14.0` doesn't satisfy that and `npm install` emitted
`EBADENGINE` warnings. `29.1.1` supports `^22.13.0`, which this machine
does satisfy, with no loss of functionality for the smoke-level unit
tests Milestone 0 needs.

**Revisit when:** The dev/deploy Node version moves to 22.22+/24.15+/26+.

## M0-04: Tailwind CSS v4, CSS-first configuration, no `tailwind.config.js`

**Decision:** Use `tailwindcss@4.3.5` with `@tailwindcss/vite`, defining
all design tokens in `app/app.css` via `@theme`, with no
`tailwind.config.js`.

**Why:** v4's documented, current configuration model is CSS-first. Design
tokens (color, radius, shadow, type) are defined as CSS variables once in
`@theme`/`:root`, so they're simultaneously real CSS variables (for
non-Tailwind contexts) and Tailwind utilities (`bg-primary`,
`rounded-lg`, `shadow-card`), with one source of truth. This matches the
spec's explicit requirement: "Use CSS variables and Tailwind mapping. Do
not hardcode colors throughout components."

## M0-05: Dark mode via `data-theme` attribute, not Tailwind's default media query

**Decision:** Override Tailwind's `dark:` variant with
`@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *))`
and drive it from a user-controlled toggle (`ThemeToggle`), persisted to
`localStorage`, with an inline anti-flash script in `app/root.tsx`'s
`<head>`.

**Why:** Spec section 16 (Settings) and section 5 both expect a user
setting, not just OS preference. Spec section 6 says to "prioritize a
polished light theme in MVP" — light is still the default for new
visitors (no stored preference → OS preference → light fallback), but
dark is fully implemented, not a stub, since it was cheap to do correctly
alongside the token system.

## M0-06: No `tailwind-merge`; `cn()` is a thin `clsx` wrapper

**Decision:** `app/lib/utils/cn.ts` only wraps `clsx`. No
`tailwind-merge`.

**Why:** `tailwind-merge` earns its keep when a component accepts a
`className` prop that must _override_ the component's own conflicting
utility classes (e.g. a consumer passing `bg-red-500` into a `<Card
className="bg-surface">`). Nothing in Milestone 0 does that yet. Adding
it preemptively would be exactly the unnecessary dependency the spec
warns against (rule 14, "Do not over-engineer the MVP"). Add it the first
time a component's `className` prop needs to win a conflict.

## M0-07: Integration libraries (Supabase, Mapbox, Recharts) not installed yet

**Decision:** `@supabase/supabase-js`, a Mapbox client, and `recharts`
are named in `PROJECT_SPEC.md`'s stack but are **not** added as
dependencies in Milestone 0.

**Why:** Milestone 0's scope is the app shell and tooling — no auth, no
map, no chart has anything to render yet. Installing them now would be
dead weight until Milestones 1, 3 and 4 respectively. `.env.example`
already reserves the environment variables each will need, with a
comment noting which milestone activates them.

## M0-08: `eslint-plugin-jsx-a11y` deferred

**Decision:** Not included in the Milestone 0 ESLint config.

**Why:** Its published `peerDependencies` cap `eslint` at `^9`; this
project is on `eslint@10.16.0` (current stable, required for
`typescript-eslint@8.74.0`'s flat-config API and
`eslint-plugin-react-refresh@0.5.8`). Accessibility in Milestone 0 is
handled manually instead (semantic landmarks, `aria-label`s on both nav
regions, `aria-hidden` on decorative icons, a global `:focus-visible`
ring, 44px+ touch targets). Revisit once `jsx-a11y` publishes ESLint 10
support.

## M0-09: Playwright browsers must be installed locally/in CI

**Decision:** `playwright.config.ts` targets `chromium` and a
`mobile-safari` (WebKit) project. Running `npm run test:e2e` requires
`npx playwright install chromium webkit` once per machine — this is not
automated as a `postinstall` hook.

**Why:** Browser binaries are a ~270MB download; running it
unconditionally on every `npm install` (including in contexts that never
run e2e tests) is wasteful and was something rule 5 ("ask before
introducing a paid service or non-trivial dependency") plus rule 14 argue
against doing silently. It's documented in README.md's setup steps
instead.

## M0-10: Repository structure adapted from the spec's suggested layout

**Decision:** Followed `PROJECT_SPEC.md` section 19's suggested structure
for what exists today (`app/routes`, `app/components/ui`,
`app/components/layout`, `app/lib`, `tests/unit`, `tests/e2e`), but did
not pre-create empty `app/features/`, `app/services/`, `app/types/`,
`supabase/`, or `docs/` subtrees.

**Why:** Git doesn't track empty directories, and empty placeholder
folders with no content would just be noise. Each will be created in the
milestone that first populates it (e.g. `supabase/migrations/` in
Milestone 1, `app/features/trips/` in Milestone 2).

## M0-11: "More" section is a nested pathless layout route

**Decision:** `/more/*` is implemented as a React Router `layout()` route
(`app/routes/more/layout.tsx`, currently a pass-through `<Outlet />`)
wrapping an index hub page and one route per sub-destination
(expenses/gear/journal/templates/settings/export), rather than six flat
top-level routes.

**Why:** Matches spec section 5 ("Within a trip, use a trip-specific
tab/navigation bar" — same nested-layout pattern will be reused for
`/trips/:tripId/*` in Milestone 2) and keeps room to add a shared
sub-header or breadcrumb to every "More" page later without touching each
page file.

## M0-12: `.env.example` uses Supabase's new publishable/secret keys

**Decision:** `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_SECRET_KEY`, not the
legacy `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`.

**Why:** Confirmed via Supabase's MCP server and docs
(`guides/getting-started/migrating-to-new-api-keys`): Supabase now issues
opaque `sb_publishable_...`/`sb_secret_...` keys alongside the legacy
anon/service_role JWTs. Same privilege level and RLS behavior as before,
but independently rotatable without touching the project's JWT signing
secret. The project this app connects to (`ordhxnjzzezgxteayacv`) already
has a `default` publishable key provisioned alongside its legacy `anon`
key. Legacy keys still work, so this is purely a naming/forward-compat
choice ahead of Milestone 1, not a functional one.

## M1-01: UUID primary keys for `trips`/`trip_destinations`, not `bigint identity`

**Decision:** `id uuid primary key default extensions.gen_random_uuid()`
on both tables, despite the Postgres best-practices skill's general
preference for sequential `bigint identity` (or UUIDv7) primary keys for
index locality.

**Why:** `PROJECT_SPEC.md` section 8 specifies UUID primary keys
explicitly. The product spec overrides generic performance advice here;
the dataset size for a personal trip-planning app (hundreds, not
billions, of rows per user) makes the B-tree-locality cost of random
UUIDv4 insertion immaterial in practice.

## M1-02: Denormalized `user_id` on `trip_destinations`

**Decision:** `trip_destinations.user_id` duplicates the owner already
reachable via `trip_destinations.trip_id → trips.user_id`, rather than
relying solely on a join.

**Why:** Lets the `select`/`delete` RLS policies check ownership with a
single indexed equality (`auth.uid() = user_id`) instead of a subquery
join to `trips` on every row read. `insert`/`update` policies still
additionally verify `trip_id` actually belongs to that same user (an
`exists` subquery against `trips`), so a user can't attach a destination
to someone else's trip by supplying their own `user_id` alongside a
`trip_id` they don't own.

## M1-03: `handle_new_user()`/`set_updated_at()` triggers use `security

definer`/`security invoker` deliberately, not interchangeably

**Decision:** `handle_new_user()` (creates a `profiles` row on signup) is
`security definer`; `set_updated_at()` (bumps `trips.updated_at`) is
`security invoker`. Both set `search_path = ''` explicitly.

**Why:** A brand-new `auth.users` row has no corresponding `profiles` row
yet, so the inserting principal can't satisfy `profiles`' own RLS via
`security invoker` — `security definer` is required, not a shortcut.
`set_updated_at()` has no such bootstrapping problem and runs fine as
`security invoker`, which is the safer default (doesn't bypass RLS) and
was kept that way. Per the Supabase security checklist, `security
definer` functions in `public` get `EXECUTE` granted to `PUBLIC` by
default; see M1-04.

## M1-04: Revoked public `EXECUTE` on `handle_new_user()`

**Decision:** Added migration `revoke_public_execute_handle_new_user`
revoking `execute` on `public.handle_new_user()` from `public`, `anon`,
`authenticated`.

**Why:** `get_advisors(type="security")` flagged it as externally
callable via `/rest/v1/rpc/handle_new_user`. In practice a trigger
function (`returns trigger`) can't be invoked that way — Postgres
restricts trigger functions to trigger-only invocation — but the fix
costs nothing and closes the advisor finding as defense in depth rather
than leaving a real warning unaddressed.

## M1-05: `rls_auto_enable()` advisor finding is pre-existing, out of scope

**Decision:** Left `public.rls_auto_enable()` alone despite the same
security-definer/public-EXECUTE advisor pattern as M1-04.

**Why:** `pg_get_functiondef` confirms it's a Supabase-platform-managed
`event trigger` function (not created by this project, not part of any
migration here) that auto-enables RLS on newly created `public` tables as
a safety net. Like a trigger function, an event-trigger function can't
actually be invoked as a direct RPC call regardless of the EXECUTE grant.
Modifying platform-managed infrastructure outside this project's
migration history is out of scope.

## M1-06: Explicit `GRANT`s to `authenticated` were required alongside RLS

**Decision:** Added migration `grant_authenticated_table_access` granting
`select, update` on `profiles` and `select, insert, update, delete` on
`trips`/`trip_destinations` to the `authenticated` role. Nothing granted
to `anon` (it has no policies on these tables, so it would see 0 rows
either way).

**Why:** Discovered empirically: the two-user RLS verification script
(below) initially failed every read/write with "permission denied for
table trips" even though RLS policies were correct. New tables don't
automatically get PostgREST-role grants — RLS controls _which rows_ a
role can see once it can reach the table at all; the table-level `GRANT`
controls whether it can reach the table in the first place. Both are
required; this project's migrations hadn't included the latter until
this was caught during verification.

## M1-07: RLS verified empirically with two real signed-up users, not just advisors

**Decision:** Beyond `get_advisors`, ran a throwaway script
(`@supabase/supabase-js` admin client to create/delete two test users,
publishable-key clients signed in as each) that: confirms each user's
`profiles` row is auto-created; confirms each can insert/read only their
own `trips`; confirms cross-user `select`/`update` on another user's trip
return zero rows/no error (not a thrown "access denied", matching
Postgres RLS semantics); confirms a user can't attach a `trip_destination`
to another user's trip even when supplying their own `user_id`. Test
users were deleted afterward (cascade removes their `profiles`/`trips`
rows too). Not committed to the repo — it was a one-off verification run
against the live project, not a maintained test suite.

**Why:** Spec rule 9 ("test RLS with multiple users or simulated
ownership") asks for this explicitly, and it's what caught M1-06 — the
advisor tooling alone would not have surfaced the missing `GRANT`s.

## M1-08: Auth forms use native React Router `<Form>` + server-side Zod, not React Hook Form

**Decision:** Sign-in/sign-up are plain progressive-enhancement `<Form
method="post">`s validated server-side with `zod` (`app/lib/validation/`).
React Hook Form (named in the spec's stack) is not used for these two
pages.

**Why:** Two fields (email/password) get full value from native HTML
validation attributes (`required`, `type="email"`, `minLength`) plus
server-side Zod parsing of `formData` (which is required regardless of
any client-side library, since client validation is never trustworthy on
its own). React Hook Form's value is in richer client-side UX for larger,
more dynamic forms — the create/edit-trip form (spec 7.4) is a better
first use of it. `zod` itself was added now since every action needs
server-side input validation starting with auth.

## M1-09: Migrations applied directly to the remote project via MCP, no local Supabase CLI/Docker

**Decision:** Every Milestone 1 migration was written by hand as SQL,
applied directly to the live project with `apply_migration`, then saved
as a matching local `.sql` file under `supabase/migrations/` using the
exact version timestamp `list_migrations` reports for it.

**Why:** No local Supabase CLI and no running Docker daemon on this
machine (`which supabase` empty, `docker info` fails), which rules out
the normally-preferred local-first workflow (`execute_sql` for fast
iteration, then `supabase db pull` to generate a clean migration file).
Applying straight to the remote project means each migration's SQL has to
be correct up front — acceptable here since each one is small and was
advisor-checked immediately after applying.

## M1-10: Production/`start` loads `.env.local` via Node's `--env-file-if-exists`, not a runtime dependency

**Decision:** `npm run start` and `npm run test:e2e` run as
`node --env-file-if-exists=.env.local <bin> ...` instead of adding
`dotenv`/`dotenv-cli` as a dependency.

**Why:** `npm run dev` already gets `process.env.*` populated from
`.env.local` for free (Vite's dev server loads env files into the dev
process). `npm run start` runs the built server via `react-router-serve`,
a plain Node process with no such loading — confirmed by testing it
directly: `process.env.SUPABASE_URL` was `undefined` and the root loader
threw. Node 22.9+ ships `--env-file-if-exists`, which loads the file only
if present and is silently a no-op otherwise — required, since a real
deployment has no `.env.local` and expects the hosting platform to inject
env vars directly into `process.env`. Verified both paths: locally with
`.env.local` present (curl against `/` and `/auth/sign-in` after `npm run
build && npm run start`, hitting the real Supabase project), and the
flag's documented no-op behavior covers the deployed case. Playwright's
`test:e2e` needs the same treatment since its `webServer` spawns `npm run
build && npm run start` as a child process, and its own global setup
(`tests/e2e/global-setup.ts`) needs `SUPABASE_SECRET_KEY` directly too.

## M2-01: `archived_at` is the one source of truth for "archived" — the `status` enum never includes it in the app

**Decision:** The trip list's "Archived" filter and the overview page's
archive/restore action key off `trips.archived_at` only. The app never
writes `status = 'archived'`, even though the M1 check constraint still
permits that string.

**Why:** The schema (M1) has both a `status` text column and a separate
nullable `archived_at` timestamp, which is redundant if both can mean
"archived." Resolving the ambiguity now, before any UI reads `status`: a
trip can be archived at any lifecycle stage (an abandoned `idea`, a
finished `completed` trip) without losing that stage's meaning, so
`archived_at` alone decides archived-ness and `status` always reflects
genuine lifecycle progress. The check constraint keeps `'archived'` as a
legal value for backward compatibility with the already-applied M1
migration rather than altering it, but nothing in the app sets it.

## M2-02: Editing a trip replaces all `trip_destinations` rather than diffing adds/removes/reorders

**Decision:** `trips/:tripId/edit`'s action deletes every existing
`trip_destinations` row for the trip and re-inserts the submitted list
(with fresh `sequence_order`s), instead of computing which destinations
were added, removed, or reordered.

**Why:** Destination lists are small (the form caps at 20) and have no
identity worth preserving across edits yet — nothing else references a
`trip_destinations.id` (no itinerary entries link to one until Milestone
3). A full diff would be meaningfully more code for no behavioral
difference today. Revisit once itinerary entries or places can link to a
specific destination row, where an edit silently swapping ids would
matter.

## M2-03: Trip create/edit form uses React Hook Form + Zod + JSON submission, not a plain `<Form>`

**Decision:** `TripForm` is driven by `react-hook-form` +
`@hookform/resolvers/zod`, and submits via `useSubmit(data, { encType:
"application/json" })` rather than native `FormData`.

**Why:** This is the form M1-08 already earmarked as RHF's first real
use case — a dynamic destinations array (`useFieldArray`, add/remove/
reorder), live per-field validation, and ~10 fields make the plain-HTML-
form approach (fine for the 2-field auth forms) a worse fit here. JSON
submission avoids hand-rolling bracket-notation `FormData` parsing for
the nested destinations array. Trade-off: unlike the auth forms, this
form has no no-JS fallback — accepted, since adding/removing destination
rows has no meaningful way to work without JS anyway.

**Pitfall hit and fixed:** the client submits `tripFormSchema`'s
_output_ (post-transform: `""` → `null`, numeric strings → numbers), so
the action must **not** re-run `tripFormSchema` itself — its fields
expect the pre-transform raw strings, and feeding them `null` fails with
"expected string, received null." A second schema, `tripPayloadSchema`,
validates the already-transformed JSON body server-side. Caught by an
e2e test, not by unit tests (the unit-level schema tests validated each
schema in isolation and both passed — only exercising the two together,
client output through server input, surfaced the mismatch).

## M2-04: Cover image upload deferred — no Supabase Storage bucket yet

**Decision:** The create/edit trip form has no cover image field, even
though `trips.cover_image_path` exists (M1) and spec 7.4 lists "Cover
image."

**Why:** No Storage bucket, upload policy, or image-handling code exists
yet, and building a fake "upload" control (or silently accepting a raw
URL into a column named `_path`, implying a Storage object) would be
exactly the "no fake functionality" violation the spec rules out. Trip
cards and the overview page show a plain icon placeholder instead.
Revisit once Storage is introduced (naturally pairs with Milestone 5's
document uploads).

## M2-05: Active/past trip bucketing is a heuristic, not derived from other milestones' data

**Decision:** `isPastTrip()` (`app/features/trips/trip-status.ts`) calls
a trip past once `status === "completed"`, or its last known date
(`end_date`, falling back to `start_date`) is before today.

**Why:** Spec 7.3 asks for "active/upcoming" vs. "past" filters now, but
the richer signal spec 7.5 describes for readiness ("based on real
checklist/booking/document completion") doesn't exist until Milestones
5–6. This heuristic is honest about being date/status-only — it will
likely need revisiting once real completion data exists, but doesn't
block the filter spec explicitly asks for in this milestone.

## M2-06: `service_role` also needs explicit table `GRANT`s — not just `authenticated`

**Decision:** Added migration `grant_service_role_table_access`,
granting `select, insert, update, delete` on `profiles`/`trips`/
`trip_destinations` to `service_role`, mirroring M1-06's grant to
`authenticated`.

**Why:** Found the same way as M1-06: an e2e test cleanup script using
the secret key (`service_role`) to delete a test trip failed with
"permission denied for table trips," even though `service_role` has
`bypassrls`. Bypassing RLS only matters once a role can reach the table
at all — the table-level `GRANT` is a separate, still-required gate. Any
future admin/service-role code (webhooks, cron jobs, scripts) would have
hit this same wall.

## M2-07: `tests/e2e/trips.spec.ts` deletes its own data via the admin client, no UI delete exists

**Decision:** The trip e2e spec creates a real trip under the shared e2e
test account and deletes it directly via a `service_role` Supabase client
in a `finally` block, since the app itself has no permanent-delete
feature (only archive/restore, per spec 7.3 — see M2-01).

**Why:** Keeps repeated e2e runs from accumulating trips under the
e2e test account indefinitely. Caught in the process: the first several
runs' cleanup silently failed (permission denied, M2-06) and left four
orphaned trips, which were removed by hand once the grant was fixed.

## M3-01: `itinerary_items.day_date` is a real column, not in `PROJECT_SPEC.md`'s schema sketch

**Decision:** Added a nullable `day_date date` column to `itinerary_items`,
separate from `start_at`/`end_at`, even though section 8's schema list for
this table only shows `start_at`/`end_at`/`timezone`.

**Why:** Section 7.6's prose asks for a day-based timeline with empty
days, moving items between days, and items that "can be unscheduled"
(section 10) — all at once. With only a timestamp column, an unscheduled
item would have nowhere to live and "move to day N" would mean
fabricating a time just to pick a date. `day_date` is the single source
of truth for which day (or the fixed "Unscheduled" bucket, `null`) an
item belongs to; `start_at`/`end_at` separately carry time-of-day when
it's actually known. The "move to a different day" action
(`app/routes/trips/itinerary.tsx`) re-anchors `start_at`/`end_at` onto
the new day using the item's own timezone (or clears them, moving to
Unscheduled) so the two never drift out of sync.

## M3-02: One shared category domain for `places` and `itinerary_items`; a separate one for `must_try_items`

**Decision:** `app/features/shared/location-category.ts` defines a
single `LOCATION_CATEGORIES` list (activity, transport, accommodation,
food, sightseeing, rest, shopping, nature, nightlife, other) used by
both `places.category` and `itinerary_items.category`.
`must_try_items.category` uses its own, spec-given domain (food/drink,
experience, place, shopping, photo spot, local culture, other).

**Why:** Section 7.6 gives itinerary categories explicitly; section 7.7
doesn't give place categories at all, and section 7.8 gives must-try
_types_ that are semantically about the kind of must-try thing, not a
place/activity category. Sharing one domain between places and itinerary
items means converting a place into an itinerary entry (or the reverse)
never needs a remapping step — the category value is already valid in
both. Must-try's domain stays separate since its values genuinely don't
correspond to activity/place categories (e.g. "photo spot" isn't a
place type, "experience" isn't an itinerary category).

## M3-03: Hand-rolled IANA timezone conversion (`app/lib/datetime/zoned.ts`), no new dependency

**Decision:** Added `zonedTimeToUtc`/`utcToZonedParts`, using the
`Intl.DateTimeFormat`-offset-correction idiom, instead of adding
`date-fns-tz`, `luxon`, or similar.

**Why:** Section 7.6 explicitly requires preserving date/time semantics
"correctly across timezone changes" for itinerary items — a day+time
entered in the trip's (or item's) timezone must round-trip through the
`timestamptz` column without drifting across a DST boundary. The
correction trick (format a UTC guess in the target zone, measure the
drift, undo it) is a well-known, single-pass-correct approach for every
real IANA offset, including DST transitions, and is tested directly
(`tests/unit/zoned.test.ts`) against India (fixed UTC+5:30) and New York
in both DST and non-DST months. Revisit if a future milestone needs
heavier calendar math (recurring events, cross-zone comparisons at
scale) that genuinely outgrows this.

## M3-04: Must-try → place/itinerary "conversion" reuses data, doesn't transfer ownership

**Decision:** Converting a must-try item to a place (`app/routes/
explore/must-try.tsx`'s `convert_to_place` action) creates a new
`places` row from the must-try item's fields and links it back via
`must_try_items.place_id` — the must-try item itself isn't deleted or
changed otherwise. Converting to an itinerary item instead _links_ to
`/trips/:tripId/itinerary/new?from_must_try=<id>`, which prefills the
new item's form from the must-try item's data and, only on successful
save, sets the must-try item's `status` to `planned`.

**Why:** Section 7.8 asks for must-try items to be "convertible into
itinerary items or places without duplicate data." Neither `places` nor
`itinerary_items` has a column linking back to the must-try item that
spawned them (not in section 8's schema, and adding one for a single
one-way action isn't justified), so "no duplicate data" is satisfied by
never asking the user to re-type what they already entered — the place
conversion is instant and reuses the fields directly; the itinerary
conversion needs a day/time decision a human has to make, so it opens a
prefilled form rather than guessing one. A must-try item keeps existing
after either conversion (spec doesn't say to remove it, and someone may
still want "want to try" visible as a standalone idea).

## M3-05: Map provider abstraction ships with a real Mapbox implementation, not a stub

**Decision:** `app/lib/maps/MapView.tsx` picks between `MapboxMapView`
(real `mapbox-gl` usage) and a plain "not configured" message based on
whether `MAPBOX_PUBLIC_TOKEN` is set, rather than deferring the whole
map feature. The user explicitly chose to obtain a Mapbox token for
this milestone rather than defer. `mapbox-gl` is loaded via a dynamic
`import()` inside a `useEffect` (never at module scope) since it touches
`window`/`document` on import and this app renders with SSR.

**Why:** Section 7.7 requires "map and list views" and an abstracted
map provider; faking a map (static image, placeholder pins) would be
exactly the kind of fake functionality the project rules disallow.
Mapbox is a paid-tier-capable third-party service needing an account —
asked about explicitly before adding it (see chat), rather than silently
assumed. The fallback still renders a clear, honest message instead of
a broken map on any deployment that hasn't set the token.

## M3-06: `service_role` and `authenticated` both granted in the Milestone 3 migration itself

**Decision:** `places_itinerary_items_must_try_items` grants
`authenticated` _and_ `service_role` on all three new tables in the same
migration that creates them, rather than two follow-up migrations.

**Why:** M1-06 and M2-06 both found the same class of gap — RLS and
`bypassrls` are orthogonal to table-level `GRANT`s, and missing one is
silent until something (a user request, an e2e cleanup script) actually
needs that role. Having now hit this twice, granting both roles up
front for every new table is cheaper than finding the gap a third time.

## M3-07: Dedicated Playwright port (3100), not the default 3000

**Decision:** `playwright.config.ts` runs Trailbook's e2e server on
port 3100 (`PORT=3100` passed to the spawned `webServer` command) rather
than the default 3000.

**Why:** `reuseExistingServer: true` (the non-CI default) means
Playwright silently reuses _whatever_ is already listening on the
target port — including an unrelated project's dev server left running
from something else entirely. That happened during this milestone: an
unrelated Next.js dev server was bound to :3000, and every single e2e
test (including previously-passing ones) failed with sign-in timeouts
until the mismatch was found. A dedicated, less commonly used port
makes that collision far less likely to recur silently.

## M4-01: `budget_allocations` is a new table, not in `PROJECT_SPEC.md`'s schema sketch

**Decision:** Added a `budget_allocations` table (one row per trip +
category, a nonnegative `amount`, unique on `(trip_id, category)`)
rather than a JSON column on `trips` or no table at all.

**Why:** Section 7.11's prose asks for "optional category allocations"
as part of a trip's budget, but section 8's schema list only shows
`trips.budget_amount`/`budget_currency` — a single total, no
per-category breakdown. A real table (rather than a JSON blob on
`trips`) keeps allocations queryable the same way everything else is
(RLS, indexes, a normal foreign key to `trips`), and a unique
constraint on `(trip_id, category)` makes "one allocation per category
per trip" a database guarantee rather than an application convention.
Allocations share `expenses.category`'s domain (`app/features/budget/
expense-category.ts`) so a category's planned amount and actual spend
are directly comparable without remapping — same reasoning as
`LOCATION_CATEGORIES` in M3-02.

## M4-02: No currency conversion API — original and "home currency" amounts are both just user input

**Decision:** `expenses.base_amount`/`base_currency`/`exchange_rate`/
`exchange_rate_date`/`exchange_rate_source` are all optional,
manually-entered fields. Nothing in the app calls an exchange-rate
service or computes a conversion; summaries that would need one (the
trip budget summary, the category breakdown, the cross-trip expenses
page) keep amounts in each currency separate instead of combining
them.

**Why:** Section 7.11 is explicit: "Currency conversion API is
optional. The app must work without one," and "clearly label estimates
versus actual conversion." Calling a real conversion API would also be
a new paid-tier-capable third-party dependency, the same class of
decision as Mapbox in M3-05 — not something to add silently. Rather
than fake a conversion (multiplying by a made-up or stale rate) or
block the feature on a dependency decision, expenses simply keep what
the user actually knows: the amount they paid, and optionally what
that was worth in their own currency and at what rate, exactly as they
enter it. `summarizeBudget`/`computeCategoryBreakdown` in
`app/features/budget/budget-helpers.ts` only total amounts that already
share the trip's budget currency; everything else is surfaced
separately (`otherCurrencyTotals`) rather than silently dropped or
wrongly combined.

## M4-03: Expense date/time has no timezone — a literal UTC wall-clock instant, not zone-corrected

**Decision:** `expenses.expense_at` is built from the form's separate
`date` and `time` fields as `new Date(\`${date}T${time}:00Z\`)`— the
entered wall-clock time, read as UTC — rather than reusing`app/lib/
datetime/zoned.ts`'s IANA conversion from Milestone 3.

**Why:** `itinerary_items` has its own `timezone` column because
section 7.6 explicitly requires itinerary times to stay correct across
timezones (a flight that departs at 14:00 local must stay 14:00 local
no matter what zone it's viewed from). Section 7.11 makes no such
requirement for expenses — an expense's "Date/time" field is about
_when it happened_, not about display across zones, and `expenses` has
no `timezone` column in section 8's schema. Adding one just to reuse
`zoned.ts` would be solving a problem the spec doesn't have. The literal
UTC interpretation is simpler, has no dependency on server locale, and
is documented here precisely so it isn't mistaken for the itinerary's
timezone-correct handling.

## M4-04: Receipts live in a private Supabase Storage bucket, uploaded directly from the browser

**Decision:** A `receipts` bucket (not public), with `storage.objects`
RLS policies scoping access to `<uid>/...` object paths. `ReceiptUpload`
(`app/features/budget/ReceiptUpload.tsx`) uploads, signs, and removes
receipts directly from the browser via `useSupabaseBrowserClient()`
(the same RLS-authenticated client already used for session handling),
then calls `useRevalidator().revalidate()` to refresh the route's
loader data — there's no server action in the loop for the file bytes
themselves.

**Why:** Section 7.11 asks for "receipt capture/upload." Routing the
file through a React Router action would mean parsing multipart form
data server-side just to re-upload the same bytes to Storage — Storage
uploads are meant to go directly from an authenticated client, and RLS
enforces the same ownership rule either way. A signed URL (60s TTL) is
used to view a receipt rather than a public URL, since the bucket is
private by design: an expense's receipt is only ever the owning user's
business, never guessable from a public URL. `budget-expense.tsx`'s own
delete action removes the Storage object when its expense is deleted,
so a receipt is never orphaned by deleting the row around it.

## M4-05: Grants on `budget_allocations`/`expenses` written into the migration, not retrofitted

Continues the pattern from `DECISIONS.md` M1-06/M2-06/M3-06: both new
tables grant `authenticated` and `service_role` in the same migration
that creates them (`budget_allocations_expenses_receipts`), rather than
discovering the gap later via a failing e2e cleanup script.

## M4-06: Chart colors are new CSS tokens, kept separate from the semantic UI tokens

**Decision:** Recharts' category-breakdown and daily-spend charts use
new `--chart-allocated`/`--chart-actual`/`--chart-daily-spend` tokens
(`app/app.css`), not the existing `--color-primary`/`--color-success`/
`--color-warning`/`--color-danger` tokens.

**Why:** The dataviz skill's rule is that status/semantic colors are
reserved and never reused as "series N" — reusing `--color-primary` for
a chart series would mean a future UI element that's _actually_ primary
(a button, a link) and a chart series that merely _happens_ to be
colored the same way become visually interchangeable, which is the
exact confusion the rule exists to prevent. The two hues used (`#257de0`
blue, `#f47230` orange, stepped for dark mode) are the first two slots
of the skill's validated default 8-hue categorical palette — already
proven as an adjacent pair (CVD ΔE 11.8 light / 10.1 dark, well above
the ≥8 target) rather than picked by eye, and chosen as a placeholder
since the app has no categorical palette of its own yet.

## M5-01: `bookings` and `documents` match section 8's literal schema almost exactly

**Decision:** Unlike `budget_allocations` (M4-01, a table the literal
schema sketch doesn't have) or `expenses.booking_id` (deferred until
now, see M5-02), `bookings` and `documents` are created with the exact
column lists section 8 gives, including `documents` having no
`updated_at` column.

**Why:** Nothing about bookings or documents needed extending beyond
what the spec already wrote out — `bookings` covers every field 7.10
asks for (provider, reference number, cancellation deadline, payment
status), and `documents`' lack of `updated_at` is deliberate: a
document is immutable once uploaded (replacing one is delete +
re-upload, not an edit), so there is no `documents_update_own` policy
and no `set_updated_at` trigger on it — adding either would be fake
functionality with nothing behind it.

## M5-02: `itinerary_items.booking_id` and `expenses.booking_id` added now, via `ALTER TABLE`

**Decision:** Both columns were left out of the Milestone 3/4
migrations specifically so they could reference `bookings.id` once that
table existed; they're added here as `uuid references public.bookings
(id) on delete set null`, and the `itinerary_items`/`expenses` INSERT
and UPDATE RLS policies are each dropped and recreated to also check
booking ownership (`booking_id is null or exists (select 1 from
public.bookings b where b.id = booking_id and b.user_id = (select
auth.uid()))`) — the same pattern already used for `place_id`.

**Why:** An itinerary item or expense that's part of a booking (the
taxi to the airport, the hotel's deposit charge) should be able to say
so. Leaving the columns unreferenced until `bookings` existed avoided a
nullable FK to a table that didn't exist yet; adding them with no UI
wiring would have been exactly the kind of inert, fake-looking column
the project's own rules warn against, so `ItineraryItemForm` and
`ExpenseForm` both gained a "Linked booking" select in the same
migration/feature pass (see `app/features/itinerary/ItineraryItemForm.tsx`,
`app/features/budget/ExpenseForm.tsx`).

## M5-03: Documents live in their own Storage bucket, with bucket-level size/MIME limits

**Decision:** A new private `documents` bucket (not reusing `receipts`),
created with `file_size_limit = 20971520` (20 MB) and `allowed_mime_types`
restricted to PDF and common image types, enforced by Postgres/Storage
itself rather than only in client-side JavaScript. RLS on
`storage.objects` mirrors the `receipts` bucket's `<uid>/...` path
scoping exactly.

**Why:** Section 7.15 explicitly asks for "file size limits and
validation" — doing this only in the browser (checking `file.size`
before upload, as `DocumentUpload` also does for a fast user-facing
error) can be bypassed by anyone calling the Storage API directly, so
the real enforcement has to live on the bucket. A separate bucket (not
`receipts`) keeps the two kinds of attachment independently
configurable — receipts have no size/MIME restriction today because
7.11 doesn't ask for one — and keeps the "receipts are attached to one
expense" and "documents can attach to a trip, a booking, or neither"
object-path conventions from ever needing to share a prefix scheme.

## M5-04: Documents can be standalone, trip-scoped, or booking-scoped — one upload component, three contexts

**Decision:** `documents.trip_id` and `documents.booking_id` are both
nullable, matching section 8 exactly. `DocumentUpload`
(`app/features/documents/DocumentUpload.tsx`) is the single component
used both on a booking's detail page (`fixedBookingId` set, no picker —
the upload is already scoped) and the trip-level vault at
`/trips/:tripId/documents` (`bookings` passed in as a list, so the
upload can optionally link to one or stay standalone).

**Why:** Passport scans, travel insurance, and emergency contact sheets
(section 7.15's own examples) usually aren't tied to any one booking —
forcing every document to reference a booking would misrepresent data
that's genuinely trip-level or even account-level. A single component
with two call sites was simpler than two near-duplicate upload widgets,
and matches the "general-purpose vault that can optionally link to a
booking" shape the spec describes rather than "every document belongs
to a booking."

## M5-05: Booking start/end use separate date fields, not one "day" like itinerary items

**Decision:** `BookingForm` has independent `start_date`/`start_time`
and `end_date`/`end_time` field pairs (combined into `start_at`/`end_at`
via `zonedTimeToUtc` in the route action, same helper as itinerary
items), instead of itinerary's single `day` field.

**Why:** An itinerary item happens within one day; a hotel stay or a
multi-leg flight spans several. Reusing itinerary's single-day model
would make it impossible to record a checkout date different from the
check-in date. Cross-field ordering (end not before start) isn't
enforced the way itinerary's same-day `end_time >= start_time` refine
is, since comparing across different calendar dates needs the same
`zonedTimeToUtc` conversion the schema itself can't perform — doing
that in the schema would require importing the zoned-time helper into
Zod validation, so it's left as the route action's problem if ever
tightened further.

## M5-06: Booking `payment_status` domain is invented — section 7.10 doesn't enumerate one

**Decision:** `unpaid` / `partially_paid` / `paid` / `refunded`
(`app/features/bookings/booking-category.ts`), enforced by a check
constraint same as every other enum-like column in this schema.

**Why:** Unlike `status` (which 7.10 lists explicitly: researching,
reserved, confirmed, cancelled, refunded), the spec never spells out a
payment-status vocabulary even though it lists "Payment status" as a
field. These four values are a reasonable minimum covering deposit-paid
bookings (`partially_paid`) without inventing anything the spec would
contradict later.

## M5-07: Grants on `bookings`/`documents` written into the migration, not retrofitted

Continues the pattern from M1-06/M2-06/M3-06/M4-05: both new tables
grant `authenticated` and `service_role` in the same migration that
creates them (`bookings_documents`).

## M6-01: Checklist templates are curated, read-only seed data — not a user-editable table

**Decision:** `checklist_templates` and `checklist_template_items` have
only a `select ... to authenticated using (true)` RLS policy — no
insert/update/delete policy at all, so the application itself can never
write to them. The 9 templates and their 44–47 items are seeded
directly in the migration (`checklist_packing_bucket_list`) via an
`on conflict (key) do nothing` insert.

**Why:** Section 7.12 says "Templates should create editable copies, not
linked live tasks" when applied to a trip. That requirement is about
the _copy_, not the template definition — there's no spec requirement
that users can author their own templates, and building that would be
a whole separate permissions model nobody asked for. Treating templates
as curated reference data (like a seed catalogue) keeps "apply template"
honest: it always inserts real, ordinary `checklist_items` rows the
user owns and can edit freely, while the template itself stays fixed.

## M6-02: `checklist_items.template_key` is plain text, never a foreign key

**Decision:** `template_key` stores the template's `key` string (e.g.
`"international_trip"`) with no foreign-key constraint to
`checklist_templates.key`, and the app never dereferences it to look
anything up.

**Why:** Matches section 8's own naming choice (`template_key`, not
`template_id`) and keeps it purely provenance metadata — "this task
came from applying the international-trip template" — never a live
link back to the template, which is the exact thing 7.12 says applying
a template must _not_ create. See M6-01.

## M6-03: `packing_items.gear_item_id` and `bucket_list_items.image_path` are deferred, not built

**Decision:** `packing_items` has no `gear_item_id` column at all, even
though section 8's literal schema sketch includes one, because
`gear_items` is itself an explicitly-labeled Phase 2 table that doesn't
exist yet — there's nothing to reference. `bucket_list_items.image_path`
_is_ created (matching section 8), but ships with no upload UI this
milestone.

**Why:** Same reasoning as M2-04's `trips.cover_image_path` deferral —
building a fake upload control, or a column that can never be populated
because its target table doesn't exist, is exactly the no-fake-
functionality violation the spec rules out. `gear_item_id` will be
added in whichever milestone actually builds gear inventory, mirroring
how `itinerary_items.booking_id`/`expenses.booking_id` were deferred
until `bookings` existed (M3→M5). `trips.cover_image_path` and
`must_try_items.image_path` were deliberately _not_ retrofitted with
upload UI in this pass either, to avoid scope creep beyond "proceed for
milestone 6" — still open follow-ups, not silently abandoned.

## M6-04: Checklist/packing/bucket-list category and status domains are invented where the spec is silent

**Decision:** Several enum-like columns have no spec-given vocabulary
and use an invented one, enforced by a check constraint same as every
other domain column in this schema:
`checklist_items.status` (pending/in_progress/done/skipped),
`packing_items.category` (clothing/toiletries/electronics/documents/
health/gear/other), `packing_items.status` (not_packed/packed — only
two states, deliberately checkbox-friendly),
`bucket_list_items.category` (adventure/nature/culture/food_drink/
sports/wildlife/landmark/festival/other), and
`bucket_list_items.difficulty` (easy/moderate/challenging/extreme).
By contrast, `checklist_items.category` ("Checklist groups") and
`bucket_list_items.status` are taken verbatim from spec sections 7.12
and 7.9, since those are enumerated there.

**Why:** Same reasoning as M5-06's invented `payment_status` — where
the spec lists a field but not its values, a small, reasonable,
documented domain is better than leaving the column free-text (which
would make grouping/filtering unreliable) or blocking on a vocabulary
the spec simply never provides.

## M6-05: Checklist/bucket-list priority reuses must-try's 1/2/3 convention

**Decision:** `checklist_items.priority` and `bucket_list_items.priority`
are both `smallint` 1/2/3, labeled via a shared `PRIORITY_LABELS`
constant (`{"1":"High","2":"Medium","3":"Low"}`) — the exact scheme
`must_try_items.priority` already established in Milestone 4
(`app/features/must-try/MustTryForm.tsx`).

**Why:** No reason to invent a second priority vocabulary for the same
concept elsewhere in the same app. Reusing it keeps "priority" meaning
one consistent thing across every feature that has it.

## M6-06: Templates are scoped to checklists only — no packing templates

**Decision:** Only `checklist_items` has a template system; there's no
equivalent for `packing_items`.

**Why:** `IMPLEMENTATION_PLAN.md`'s Milestone 6 bullet list says
"Checklist templates" specifically, not "packing templates" — adding a
second template system wasn't asked for and would double the surface
area (two template tables, two apply-template flows) for a feature the
plan never scoped in.

## M6-07: "Apply template" lives on the trip's checklist page, not `/more/templates`

**Decision:** The template-apply action (insert `checklist_template_items`
as new `checklist_items` for one trip) is a form on
`/trips/:tripId/checklist`. `/more/templates` stays a read-only preview
of every template's items, grouped by category, with no mutation.

**Why:** Applying a template only makes sense in the context of one
trip. Putting the apply action on `/more/templates` would mean building
a trip-picker UI there too, duplicating the trip context the checklist
page already has for free.

## M6-08: Converting or linking a bucket-list item to a trip reuses the must-try `?from_*` prefill pattern

**Decision:** `/trips/new?from_bucket_list=<id>` prefills the trip's
name/description/first destination from the bucket-list item and, on
successful creation, sets `bucket_list_items.linked_trip_id` to the new
trip — the same `?from_must_try=<id>` shape `itinerary-new.tsx` already
uses to prefill an itinerary item from a must-try item. A bucket-list
item can also be linked to an _existing_ trip via a plain select-and-
submit form on its detail page, without going through trip creation.

**Why:** Consistent prefill-via-query-param convention across the app,
rather than inventing a second mechanism (e.g. a modal or a
session-stored draft) for essentially the same "start B from A, carrying
A's data forward" action.

## M7-01: Hand-written service worker and a hand-rolled IndexedDB wrapper — no new dependencies

**Decision:** Offline support (spec section 10) is built with zero new
npm packages: a hand-written `public/sw.js` instead of
`vite-plugin-pwa`/Workbox, and a ~40-line promise wrapper around the
native IndexedDB API (`app/lib/offline/db.ts`) instead of the `idb`
library.

**Why:** Asked the user directly (both are non-trivial, ongoing
dependencies per the project's "ask before adding" rule) and they chose
the dependency-free option for both. The app's actual offline surface
is small enough — one fetch handler, two IndexedDB object stores — that
neither library earns its weight, and hand-writing both keeps the
caching behavior fully auditable against [[M7-04]] below rather than
trusting a library's defaults not to violate it.

## M7-02: Offline mutation queue covers exactly two mutation types

**Decision:** Only `checklist_toggle` and `expense_create` are queued
for offline sync (`app/lib/offline/mutation-queue.ts`). Itinerary edits
and journal-note creation — both named in spec section 10's "where
practical" list — are not. Journal entries are deferred because the
journal feature itself doesn't exist yet (same precedent as M6's
`gear_item_id` deferral); itinerary edits are deferred because queueing
a partial edit safely (vs. a single boolean toggle or a brand-new row)
needs real per-field merge/conflict handling that's a meaningfully
bigger lift than this milestone's budget.

**Why:** Spec's own wording ("where practical") invites exactly this
kind of scoping. Two fully-correct, fully-tested mutation types beat
four half-implemented ones — consistent with the project's standing
rule against building fake or partial functionality.

**Conflict handling:** `checklist_toggle` captures the item's
`updated_at` at enqueue time and syncs via a conditional
`.update(...).eq("id", id).eq("updated_at", captured)`; zero rows
affected means the server's copy moved on since the toggle was queued,
surfaced in the sync panel for the user to explicitly discard or apply
anyway — never auto-overwritten, per spec's "do not silently overwrite
newer server data." `expense_create` instead `upsert`s on a
client-generated UUID primary key, which is inherently idempotent — the
simpler, sufficient answer to spec's "avoid duplicate expense
creation," since a new row has nothing to conflict with.

**Rejected: Background Sync API.** Would hand sync-on-reconnect to the
browser instead of a manual retry/`online`-event listener, but has poor
Safari/iOS support — a real problem for a travel app used heavily on
phones. `window.addEventListener("online", ...)` plus a manual "Retry
sync" button in `SyncStatus.tsx` covers the same need everywhere.

## M7-03: `userId` is exposed via `app-layout.tsx`'s loader

**Decision:** `app-layout.tsx`'s loader now returns `{ userId }` and
threads it through `AppShell` → `Header` → `SyncStatus`, instead of
calling `supabase.auth.getUser()` again on the client.

**Why:** The offline mutation queue syncs directly from the browser
(same direct-from-client pattern `DocumentUpload.tsx` already uses for
Storage) and needs a `user_id` to attach to synced `expenses` rows.
The session loader already resolved this server-side; re-deriving it
client-side would be a redundant round trip for a value already in
hand.

## M7-04: The service worker never caches `.data` requests or page HTML — real offline data access is a separate, explicit IndexedDB view cache

**Decision:** `public/sw.js`'s fetch handler explicitly never caches or
serves from cache anything matching `*.data` (React Router's
single-fetch loader URLs) or any navigation request — see the
long comment at the top of that file. It only cache-first-serves
content-hashed `/assets/*` build output, and falls back to a generic
`/offline.html` for a failed navigation. Separately, four routes (trip
overview, itinerary, checklist, packing list) get their own
`clientLoader`, which calls `serverLoader()` and, on failure, falls
back to the last snapshot saved in IndexedDB (`app/lib/offline/
view-cache.ts`) — always labeled "showing data saved at &lt;time&gt;"
(`OfflineBanner.tsx`), never presented as live.

**Why:** The original plan was a single generic service-worker cache —
network-first with cache fallback for every same-origin GET, including
`.data` requests and full-page HTML — on the theory that it would
transparently make "revisit a page you've already loaded" work
offline. Research into React Router 7's single-fetch model surfaced a
documented failure mode (nicknamed the "`.data` trap"): caching loader
responses at the HTTP layer means a user can be served pre-mutation
data after an action, or after _any_ failed fetch that isn't really
"offline" (a cold start, a transient 5xx, an aborted request) — not
just a genuinely offline device. The service worker has no way to tell
those apart from inside a `fetch` handler. Full-page navigation HTML
carries the exact same risk, since the SSR'd document embeds the same
loader output for hydration.

The fix is to never let the HTTP cache touch loader-sourced data at
all, and instead make the one place that _does_ decide to show cached
data (a route's own `clientLoader`) say so explicitly, with a
timestamp — which is also strictly more honest than a service worker
silently replaying bytes that merely _look_ fresh. This is a stricter
rule than the originally-considered "SW caches everything you've
visited" design, and the direct reason booking essentials, saved
places, and emergency info (also named in spec section 10) are **not**
yet covered — each would need the same `clientLoader` treatment
individually, deferred here to keep this milestone's four routes
fully, verifiably correct rather than spreading the same pattern thin
across seven.

**Why `clientLoader` with no `hydrate`:** Without `clientLoader.hydrate
= true`, the client loader only runs on client-side navigations, never
on the initial SSR/hydration render. That's deliberate: a hard
refresh or deep link while genuinely offline can't reach the server at
all, so it falls through to the service worker's generic
`/offline.html` instead of this route-level fallback — and every
_normal_ page load stays a single server round trip rather than
double-fetching on every visit.

## M7-05: Packing-item toggling is read-cached but not queued offline

**Decision:** The packing list page gets the same `clientLoader` +
IndexedDB offline-read treatment as the other three routes, but
toggling a packed/not-packed item is _not_ added to the offline
mutation queue.

**Why:** Spec section 10's mutation-queue list names "checklist
completion," not packing. Caching the packing list for reading matches
spec's separate "cache ... packing list" requirement; queuing a
packing toggle would be adding scope the spec never asked for.

## M7-06: Offline expense creation shows an inline confirmation instead of navigating to the budget page

**Decision:** After `ExpenseForm`'s offline path enqueues an expense
(`budget-expense-new.tsx`), the page shows an inline "saved on this
device" confirmation with "Add another" / "Back to budget" actions,
rather than automatically navigating to the trip's budget page.

**Why:** The budget page isn't one of the four routes with an offline
view cache ([[M7-04]]) — spec section 10's own cacheable-content list
doesn't name it. Auto-navigating there immediately after an offline
save would hit a loader fetch that's guaranteed to fail while offline,
replacing the confirmation with an error page. Staying put and letting
the user decide when to leave (when they'll have a signal for it,
implicitly) avoids manufacturing an error out of a successful save.

## M7-07: The pending-sync UI is one header panel, not merged into list views

**Decision:** Queued-but-unsynced mutations appear in exactly one
place — the `SyncStatus` panel in the header (pending count badge +
expandable list via `describeMutation`) — rather than being overlaid
as optimistic rows into the checklist or budget list views themselves
(beyond the one checklist checkbox's own local "Pending sync" label).

**Why:** Merging queued mutations into every list view they might
affect means reconciling two sources of truth (server rows + queued
local edits) per view, including the ordering/formatting/grouping each
view already does — fragile for a one-milestone feature. One
dedicated panel is simple, honest about what's pending, and covers
both mutation types uniformly.

## M7-08: Apple touch icon generated as a PNG via `qlmanage`, no maskable icon claimed yet

**Decision:** `public/icons/apple-touch-icon.png` (180×180) and two
manifest PNG sizes (`icon-192.png`, `icon-512.png`) were rasterized
from the existing `icon.svg` using macOS's built-in `qlmanage -t`
QuickLook thumbnailer, not a new image-processing dependency. The
manifest's icon entries stay `"purpose": "any"` — none are marked
`"maskable"`.

**Why:** `rel="apple-touch-icon"` requires a PNG; SVG isn't supported
there (unlike a regular favicon `rel="icon"`). A system tool already
does the one-off rasterization this needs, so there was no dependency
decision to make here. Declaring `"maskable"` would be false: the
source icon is a rounded-rect that fills its entire canvas with no
safe-zone padding, so Android's adaptive-icon mask would clip it.
Mis-declaring maskable support would be exactly the kind of fake
functionality the project avoids — left as a follow-up for whenever
the icon artwork itself gets padding added.

## M7-09: `root.tsx` and `app-layout.tsx` each needed their own offline

handling, separate from the four view-cached routes

**Decision:** `root.tsx` gets `export function shouldRevalidate() {
return false; }` next to its `loader` (no `clientLoader`). Separately,
`app-layout.tsx` gets a `clientLoader` that runs its `serverLoader()`
through the same `loadWithOfflineFallback()` used by the view-cached
routes ([[M7-04]]), caching under a fixed `viewCacheKeys.session()`
key rather than a per-trip one.

**Why:** Every route in the app sits under both of these. Neither had
a `clientLoader`, so React Router's default revalidation re-ran both
loaders' underlying fetch on _every_ client-side navigation — and with
no `clientLoader` to catch a failure, offline turned that into an
uncaught loader error on _any_ navigation anywhere in the app,
regardless of whether the destination route's own `clientLoader`
handled things fine. This surfaced as the itinerary offline e2e test
hitting the root `ErrorBoundary` ("Something went wrong") the moment
it navigated between pages while offline, even though `trip.tsx`'s and
`itinerary.tsx`'s own view-cache fallbacks were working correctly in
isolation — found by logging inside `loadWithOfflineFallback` and
seeing it resolve the cached data successfully, which meant the crash
had to be coming from somewhere else in the same navigation.

Root's loader only reads `process.env` — it's fixed for the life of
the deployment, so there's nothing to revalidate and `shouldRevalidate:
false` is the correct fix on its own merits, not just an offline
workaround. `app-layout.tsx`'s loader resolves the session's
`user_id` from the server ([[M7-03]]), which is a real network call,
so it gets the same cache-and-fall-back treatment as the view-cached
routes instead.

## M8-01: `app-layout.tsx` gets its own `ErrorBoundary` so a thrown 404/500 stays inside `AppShell`

**Decision:** `app-layout.tsx` exports an `ErrorBoundary` that reads
its own loaderData via `useRouteLoaderData<typeof loader>("routes/app-
layout")` and, if present, renders the error message inside `AppShell`
(sidebar/header intact) instead of falling through to root's bare
boundary. The title/message logic itself moved into a shared
`describeRouteError()` helper (`app/lib/utils/error-boundary.ts`) so
root's boundary and this one can never read a thrown error
differently. If this route's own loader is what failed (not a child
route), there's no `userId` to build a shell around, so it falls back
to the same bare message root uses — that case is rare (`requireSession`
redirects rather than throwing for the common "not signed in" case).

**Why:** Found during the Milestone 8 audit — every route sits under
`app-layout.tsx`, and before this only `root.tsx` had an
`ErrorBoundary`. A 404 for a trip/item that doesn't exist or isn't the
signed-in user's (very routine — stale links, direct URL edits) threw
all the way to root's boundary, which renders a bare `<main>` outside
`AppShell`. A user hitting that lost the sidebar/header entirely and
had no way back except the browser's own back button.

## M8-02: `SyncStatus`'s popover gets explicit keyboard dismissal and focus management

**Decision:** `SyncStatus.tsx`'s popover now closes on Escape and on a
click outside it (checked against both the panel and the trigger
button via refs, not just the panel, so clicking the trigger itself
doesn't double-toggle), moves focus to the panel's Close button when
it opens, and returns focus to the trigger button when closed via
Escape or that Close button. Closing by clicking outside leaves focus
wherever that click landed, rather than forcing it back to the
trigger — only the two _intentional_ "I'm done" actions (Escape,
Close) return focus there.

**Why:** Found during the Milestone 8 accessibility audit: this is the
only `aria-expanded` popover in the app, so there was no existing
convention to match, and it had none of this — a keyboard user could
open it but had no way to close it without tabbing away and losing
their place. `Card` (`app/components/ui/Card.tsx`) picked up
`forwardRef` as part of this fix, a backward-compatible addition
(existing usages are unaffected) needed so the popover's own container
could be checked by the click-outside handler.

## M8-03: Two design tokens were computed, not eyeballed, against WCAG AA — `border` and `success` both needed adjusting

**Decision:** Wrote a throwaway oklch→linear-sRGB→WCAG-contrast-ratio
script (not committed — the formula is standard, documented inline
where it was used) and ran it against every foreground/background
pairing in `app/app.css`'s design tokens, in both themes. Two failed:
`--color-border` on `surface`/`background` (~1.3–1.5:1 in both themes,
needs 3:1 for UI component boundaries per WCAG 1.4.11 — `Input` and
other bordered elements share their background with the surrounding
surface, so the border is often the only boundary cue) and light
mode's `--color-success-foreground` on `--color-success` (4.45:1,
just under the 4.5:1 text floor). Both tokens were nudged (lightness
only, same chroma/hue) until the computed ratio cleared the threshold
with margin; every other pairing already passed and was left alone —
in particular `--color-muted-foreground`, which the audit had flagged
as worth checking, passed everywhere (6.15–6.65:1) once actually
computed instead of eyeballed.

**Why:** The Milestone 8 accessibility audit flagged contrast as
"eyeballed at Milestone 0, not computed" and specifically worried
about `muted-foreground`; computing it properly turned up a different,
real pair of failures the audit hadn't named. Asked the user directly
before changing `--color-border`, since clearing 3:1 there necessarily
makes every bordered element in the app (inputs, cards, buttons)
visibly more prominent than the original subtle-hairline look — a
real design tradeoff, not a bug-fix-sized change, and the user
confirmed darkening it was the right call over documenting the gap and
leaving it.

## M8-04: Export/backup is a JSON data export + a flat list of signed file links — no zip archive, no new dependency

**Decision:** `trips/:tripId/export.json` returns one trip's core data
(trip, destinations, itinerary, bookings, documents' metadata,
checklist, packing, budget allocations, expenses, must-try items,
linked bucket-list items) as a downloadable JSON file
(`app/features/export/export-helpers.ts`'s `buildTripExport`, which
both this route and the full backup share). `more/backup.json` bundles
every trip the same way into one file — the "user-friendly backup
process" spec section 12 asks for. "Download attached files" is a
separate per-trip page (`trips/:tripId/export/files`) listing each
document and expense receipt as its own 5-minute signed-link `<a
download>`, generated server-side with the same
`supabase.storage.from(...).createSignedUrl()` call `DocumentUpload`/
`ReceiptUpload` already use client-side at a shorter 60s — not bundled
into a zip archive.

**Why:** A zip archive would need either a new dependency (there's no
zip-writing capability in Node's built-ins beyond raw deflate, which
isn't a valid zip container on its own) or hand-rolling the zip
container format, for a feature spec section 12 describes as "download
attached files," not "download a single archive." A flat list of
direct links satisfies that plainly, matches this project's existing
precedent of avoiding new dependencies where a simpler native approach
works (`DECISIONS.md` M7-01), and reuses a signing mechanism that
already exists rather than introducing a second one.

Document/receipt storage paths are deliberately left out of the JSON
export itself (`buildTripExport` selects named columns, not `select
("*")`, for `documents` and `expenses`) — they're internal Storage
keys with no independent meaning outside a signed URL, so they're
surfaced only through the files list above, not embedded in exported
data.

## M8-05: no Mapbox accessibility fix made — the audit's claim didn't hold up

**Decision:** Left `MapboxMapView.tsx` as-is. No change made.

**Why:** The Milestone 8 accessibility audit flagged Mapbox's canvas
map as having "no `aria-label`, only one `aria-hidden` icon" — reading
the component directly showed that's wrong: its container already has
`role="application"` and `aria-label="Map of saved places"`. Separately,
every page that renders a map (`explore`, `bucket-list`) already has a
list/map view toggle, so the same data is always also available as
accessible text regardless. No fix was needed on either count; this
entry exists so the audit's finding doesn't get treated as still-open
work in a future milestone. General lesson applied here: verify an
agent's finding against the actual code before acting on it, same as
any other claim.

## M9-01: AI provider layer built on LangChain, typed against `BaseChatModel` — not `ChatAnthropic` directly

**Decision:** `app/lib/ai/provider.ts`'s `getChatModel()` returns
`BaseChatModel | null` (from `@langchain/core/language_models/chat_models`),
constructing a `ChatAnthropic` instance internally but never exposing
that concrete type to the rest of the AI layer. `chat.ts` and
`tools.ts` only ever call methods `BaseChatModel` itself declares
(`bindTools`, `invoke`), so adding a second provider later is a new
branch inside `getChatModel()` keyed off which provider's key is
configured, not a rewrite of the chat loop or tool definitions.
Dependencies added: `langchain@1.6.8`, `@langchain/anthropic@1.6.6`
(and the transitive `@langchain/core`, deduped to a single 1.5.1 via
`npm ls`).

**Why:** The user asked for Milestone 9 with an explicit requirement —
"use generic ai interface because in future i may add more ai
provider" — then, after being offered a plain-`fetch` adapter (this
project's usual no-new-dependency default) or the official Anthropic
SDK, asked "can we use langchai sdk?" and after a tradeoffs discussion
gave the final call: "add langchai itself." The genuine abstraction
boundary is `BaseChatModel`'s own class hierarchy, verified directly
against the installed package's `.d.ts` (not invented): `bindTools` is
declared as an optional method on the base class itself, not added by
`ChatAnthropic`. `getChatModel()` also returns `null` rather than
throwing when no key is configured, since spec section 11 requires the
app to stay fully functional with AI unavailable — `isAiConfigured()`
and the assistant route both branch on this rather than assuming a key
is always present. Also found live, not in docs: `@langchain/anthropic`
rejects a non-default `temperature` for `claude-sonnet-5-5` (throws
`"temperature is not supported for ... when set to non-default
values"`) — `getChatModel()` omits it and uses the model's own default.

## M9-02: AI tools are RLS-scoped reads plus closure-captured drafts — "write" tools never write

**Decision:** `buildAssistantTools(supabase, drafts)` in
`app/lib/ai/tools.ts` takes the exact same per-request, RLS-bound
`supabase` client every route already gets from `requireSession` —
never an admin/service-role client — so every read tool
(`list_trips`, `list_itinerary`, `list_places`, `list_expenses`,
`list_bookings`, `list_checklist`, `list_bucket_list`) can only ever
see rows RLS already lets that user see. The three `propose_*` tools
(`propose_itinerary_items`, `propose_checklist_items`,
`propose_budget_allocations`) never touch the database at all — they
validate their own args, resolve the trip id to a name, and push a
structured `AssistantDraft` onto a `drafts` array closed over for that
one turn. `app/routes/more/assistant.tsx`'s `confirmDraft` is the only
code path that writes, and only once the user clicks Confirm on the
rendered draft card; it re-validates through the exact same zod
schemas (`itineraryItemPayloadSchema`, `checklistItemPayloadSchema`,
`allocationsPayloadSchema`) and insert/upsert logic every other
feature route already uses, so a drafted item is held to the same
rules as one entered by hand. A manual multi-turn tool-calling loop
(`runAssistantTurn` in `chat.ts`, capped at `MAX_TOOL_ROUNDS = 6`) was
used instead of LangChain's own `createAgent()` +
`humanInTheLoopMiddleware`/LangGraph-checkpoint mechanism.

**Why:** Spec section 9 requires "AI tools operate only on the
authenticated user's records" and section 11 requires "any writes
should be previewed, then confirmed by the user" — RLS-as-defense and
draft-then-confirm satisfy both structurally (a prompt-injected or
buggy tool call still can't see or write another user's rows, or write
anything at all without a separate confirmed action), rather than
relying on prompt wording alone. LangGraph's built-in interrupt
mechanism was deliberately not used: it needs a checkpointer to persist
state across the "model proposes → user confirms" boundary, which
assumes a long-lived process — this app is a stateless per-request SSR
server, so adding that would mean a much bigger scope increase
(checkpoint storage, resuming a graph across unrelated requests) for a
pattern the hand-rolled closure-array approach already gets for free
within the request/response the draft card itself renders in.

Found live, not caught by typecheck/lint/unit tests: `ai_usage_log`'s
migration enabled RLS and wrote correct policies, but never `GRANT`ed
`SELECT`/`INSERT` on the table to the `authenticated` role — a
grant is separate from RLS and is not automatic for a table created
outside the dashboard's table editor. The rate limiter's queries and
the usage logger's insert were both silently failing (the insert's
error was never checked), so every chat turn was invisibly
un-rate-limited and unaudited until a real end-to-end UI test against
the live Anthropic key surfaced it. Fixed with an explicit `grant
select, insert on public.ai_usage_log to authenticated;` in the
migration, and `logAiUsage` now logs (not silently discards) a failed
insert.

## M9-03: User-owned packing templates — a distinct table from `checklist_templates`, not an extension of it

**Decision:** New `packing_templates` / `packing_template_items` tables
(migration `20261129070000_packing_templates.sql`), owned per-user with
full `select`/`insert`/`update`/`delete` RLS policies keyed off
`auth.uid()` — the opposite of `checklist_templates`' read-only, seeded,
shared-reference-data design (M6-01). The `/more/templates` page (the
existing read-only checklist template browser) was extended with a
second "Packing templates" section rather than given its own separate
hub entry — the user asked for the two merged into one landing page
immediately after the initial build, since both are fundamentally
"templates you can apply to a trip" and splitting them into two More-
hub cards read as one more click than necessary. The create/edit/
delete-item sub-pages still live under `/more/packing-templates/*`
(only the list view moved); their back-links now point at
`/more/templates`. `trips/:tripId/packing.tsx` gained an "Apply a
template" form,
mirroring the checklist page's `apply_template` intent exactly: it
copies the chosen template's items into real `packing_items` rows for
that trip (status defaults to `not_packed`), never a live link back to
the template.

**Why:** The user asked why they couldn't create their own packing
checklist (they had a personal "Items to Bag" list they wanted to
reuse every trip) — `PROJECT_SPEC.md`'s Phase 2 section already lists
"Gear inventory and reusable packing templates" as planned-but-not-yet-
built, and `/more/gear` was a labeled stub for exactly this reason
(M6-06 explicitly scoped the Milestone 6 template system to checklists
only). This isn't the same shape as the checklist template system:
checklist templates are curated starter content meant to be identical
for every user (M6-01's reasoning), while a packing list like "board
pass soft copy, cash, slippers, towel…" is inherently personal — the
whole point is that the user defines it, not that the app ships it.
A separate table with full owner RLS is the correct shape for that,
not a write policy bolted onto `checklist_templates`.

Applied the lesson from M9-02 directly this time: verified the
`authenticated` role's table grants on both new tables immediately
after creating them (`information_schema.role_table_grants`), before
writing any application code against them, and again after
re-applying the migration through `apply_migration` — both tables.
Also re-verified live through the real UI (not just build/typecheck/
lint/unit tests): created a template, added an item, applied it to a
real trip's packing list, and confirmed the resulting `packing_items`
row directly in the database, matching the same end-to-end habit
M9-02 established.

## M9-04: Trips gained a permanent, cascading "Delete" alongside archive — no schema change needed

**Decision:** Added a `Delete` button to `trips/:tripId` (danger-
variant, `confirm()`-gated, same pattern as the booking/place/expense
delete buttons already in the app) that permanently deletes a trip and
everything under it. No migration was needed: `trips` already had a
`trips_delete_own` RLS policy and an `authenticated` grant for DELETE
from Milestone 1 (`20261127182625_profiles_trips_trip_destinations.sql`),
and every trip-scoped table already declares `on delete cascade` back
to `trips` (destinations, itinerary, bookings, budget
allocations/expenses, documents, checklist, packing, places/must-try).
`bucket_list.linked_trip_id` is the one exception, by original design —
`on delete set null`, so a bucket-list item survives its linked trip's
deletion and just unlinks.

The action deletes Storage objects before deleting the row: it reads
`documents.storage_path` and `expenses.receipt_path` for the trip,
removes them from the `documents`/`receipts` buckets, then deletes the
trip (cascading the rest at the DB level) — the same "remove Storage
objects first, since a cascade never touches them" pattern already
used by `booking.tsx`'s own delete action and `budget-expense.tsx`'s
receipt removal.

**Why:** The user asked why trips could only be archived, not deleted
(M2-01 made archive-only intentional at the time) and then asked for
real delete support too. Both now coexist: archive for "I don't want to
see this trip in my active list but might still want it," delete for
"get rid of it entirely." Checked the whole schema for cascade/grant
gaps before writing any route code, rather than assuming — this is the
right order after the M9-02 `ai_usage_log` lesson, even though here it
turned up nothing missing.

Verified live, not just by reading the migrations: inserted fake
`documents`/`expenses` rows (with storage paths that don't correspond
to real files) scoped to a throwaway test trip, deleted the trip
through the real UI, and confirmed via SQL that the trip and both
child rows were gone and the action didn't error on the
nonexistent Storage objects (`storage.remove()` on a missing path is a
no-op, not a thrown error).
