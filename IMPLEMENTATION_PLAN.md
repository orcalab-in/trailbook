# Implementation Plan

Tracks milestone progress for Trailbook against `PROJECT_SPEC.md` section 16. Work proceeds one milestone at a time; each stops for approval before
the next starts (spec section 20 / rule 3).

Status legend: ✅ done · 🚧 in progress · ⬜ not started

---

## Milestone 0 — Project foundation ✅

**Scope:** inspect the repo, scaffold the app, set up tooling, build a
responsive app shell with placeholder pages. No auth, no data, no AI.

### Tasks

- [x] Review `PROJECT_SPEC.md`, inspect the (empty) repository.
- [x] Verify current stable dependency versions against the npm registry
      and official docs (see `DECISIONS.md`) rather than assume them.
- [x] Scaffold React Router 7 in framework mode (SSR) with TypeScript.
- [x] Set up Tailwind CSS v4 and design tokens (color, radius, shadow,
      type, motion, focus ring) as CSS variables mapped to Tailwind
      utilities; light + dark themes.
- [x] Build the responsive app shell: desktop left sidebar, mobile bottom
      nav (5 items), header with a working theme toggle.
- [x] Add placeholder pages for all 5 primary destinations plus the 6
      "More" sub-destinations, each clearly labeled with which milestone
      implements it — no fake controls.
- [x] Set up ESLint (flat config, type-aware), Prettier, Vitest +
      Testing Library, Playwright.
- [x] Add `.env.example` reserving variables for Supabase/Mapbox/AI,
      unused by this milestone.
- [x] Write `IMPLEMENTATION_PLAN.md` and `DECISIONS.md`.
- [x] Verify lint, typecheck, unit tests, e2e tests and production build
      all pass.

### Acceptance criteria

- [x] `npm run build` succeeds (client + server bundles).
- [x] `npm run typecheck` passes with no errors.
- [x] `npm run lint` passes with no errors.
- [x] `npm run format:check` passes.
- [x] `npm run test` passes (5 unit tests).
- [x] `npm run test:e2e` passes on Chromium and WebKit/mobile viewport.
- [x] `npm run start` serves the production build; `/`, `/trips`,
      `/explore`, `/bucket-list`, `/more`, `/more/expenses` all return
      200, and an unknown path returns 404.
- [x] All 5 primary nav items are reachable on both mobile (bottom nav)
      and desktop (sidebar) layouts.
- [x] No feature claims to work that doesn't; every placeholder page
      says plainly what's missing and which milestone adds it.

### What was built

- **App:** React Router 7.18.7 (framework mode, SSR on), TypeScript 5.9.3,
  Vite 8.4.0.
- **Styling:** Tailwind CSS v4.3.5, CSS-first config, tokens in
  `app/app.css`, Inter font.
- **Shell:** `app/components/layout/` — `AppShell`, `DesktopSidebar`,
  `MobileBottomNav`, `Header`, `ThemeToggle`, `PageHeader`, `BackLink`.
- **UI primitives:** `app/components/ui/` — `Button`, `Card`,
  `EmptyState`.
- **Routes:** `/`, `/trips`, `/explore`, `/bucket-list`, `/more` (hub) +
  `/more/{expenses,gear,journal,templates,settings,export}`.
- **Tooling:** ESLint 10 flat config (type-aware + react-hooks +
  react-refresh), Prettier with the Tailwind class-sorting plugin,
  Vitest + Testing Library + jsdom, Playwright (Chromium + WebKit).
- **Icons:** lucide-react. **Utilities:** clsx-based `cn()`.

See `DECISIONS.md` for the reasoning behind every version pin and
deviation from `PROJECT_SPEC.md`'s literal stack list.

### Known follow-ups (not blockers)

- Playwright browsers (`npx playwright install chromium webkit`) must be
  installed once per machine/CI runner; not run automatically.
- Node is pinned to `>=22.12.0` in `package.json#engines`; the spec's
  "React Router 7" choice (see `DECISIONS.md` M0-01) means this project
  does not yet require the newer `22.22+` that React Router 8 / jsdom 31
  would need.

---

## Milestone 1 — Auth and database ✅

**Scope:** schema + RLS for `profiles`/`trips`/`trip_destinations`; a
typed Supabase client for SSR; sign in/sign up/sign out; the whole app
shell gated behind a session; a real profile settings page. No trips UI,
no itinerary, no budget — those stay placeholders until Milestone 2+.

### Tasks

- [x] Schema migrations for `profiles`, `trips`, `trip_destinations`
      (spec section 8), with RLS enabled from the first migration.
- [x] Fix the two gaps RLS alone doesn't cover: public `EXECUTE` on a
      `security definer` trigger function (advisor-flagged), and missing
      table-level `GRANT`s to `authenticated` (not flagged by advisors —
      found only by the two-user verification run).
- [x] Generate and commit typed Supabase types
      (`app/lib/supabase/database.types.ts`); typed browser/server clients
      (`app/lib/supabase/browser.ts`, `server.ts`) using `@supabase/ssr`'s
      cookie-based SSR pattern; a `requireSession()` helper for
      loaders/actions.
- [x] RLS policy tests using two real signed-up users (not just advisors).
- [x] Auth pages (sign in / sign up) and sign-out, with Zod-validated
      actions; session enforcement on the whole authenticated app shell
      (`app/routes/app-layout.tsx`), with auth pages themselves outside
      that gate.
- [x] Profile settings page (display name, home currency, date format,
      timezone) reading/writing the real `profiles` row, plus sign out.
- [x] Fix local production/e2e env loading (`.env.local` wasn't reaching
      `npm run start`'s Node process — see `DECISIONS.md` M1-10).
- [x] Unit tests for the Zod validation schemas; e2e tests for the auth
      redirect gate, sign-in failure, sign-up client-side validation, and
      a real settings round-trip, all against the live Supabase project.

### Acceptance criteria

- [x] `npm run typecheck` / `npm run lint` / `npm run format:check` pass.
- [x] `npm run test` passes (11 unit tests).
- [x] `npm run test:e2e` passes on Chromium and WebKit/mobile viewport
      (12 tests), against the real Supabase project.
- [x] `npm run build` succeeds; `npm run start` correctly reaches
      Supabase in production mode (verified with `curl`: `/` redirects
      anonymous visitors to `/auth/sign-in`; `/auth/sign-in` returns 200).
- [x] Two-user RLS verification: each user's `profiles` row is
      auto-created; each can insert/read only their own `trips`; a
      cross-user `select`/`update` on another user's trip touches 0 rows
      (not a thrown error — correct Postgres RLS semantics); a user
      cannot attach a `trip_destination` to another user's trip even when
      supplying their own `user_id`.
- [x] `get_advisors(type="security")` has no findings introduced by this
      milestone (the one remaining finding, `rls_auto_enable()`, is
      pre-existing Supabase platform infrastructure — see `DECISIONS.md`
      M1-05).
- [x] No fake controls: every field in Settings reads/writes a real
      database column; there is no "Delete account" or other control that
      doesn't yet do anything.

### What was built

- **Schema** (`supabase/migrations/`): `profiles` (1:1 with
  `auth.users`, auto-created by a `handle_new_user()` trigger),
  `trips`, `trip_destinations` — all with RLS from their first
  migration. Two follow-up migrations close gaps the advisor and manual
  verification found (`revoke_public_execute_handle_new_user`,
  `grant_authenticated_table_access`).
- **Supabase client layer** (`app/lib/supabase/`): `database.types.ts`
  (generated), `server.ts` (`createServerClient` + cookie adapter,
  per-request), `browser.ts` (`useSupabaseBrowserClient()`, reads
  project URL/key from the root loader), `session.ts`
  (`getSessionUser`/`requireSession`, via `getClaims()`).
- **Auth** (`app/routes/auth/`): `sign-up.tsx`, `sign-in.tsx`,
  `sign-out.tsx` (action-only resource route) — outside the authenticated
  app shell, each a plain `<Form>` + Zod-validated action
  (`app/lib/validation/auth.ts`).
- **Session gate:** `app/routes/app-layout.tsx`'s loader calls
  `requireSession()`; every route nested under it requires a session.
- **Settings:** `app/routes/more/settings.tsx` now loads/updates the real
  `profiles` row (`app/lib/validation/profile.ts`) and signs out.
- **Tests:** `tests/unit/validation-{auth,profile}.test.ts`;
  `tests/e2e/auth.spec.ts`, updated `tests/e2e/navigation.spec.ts`
  (signs in first), `tests/e2e/global-setup.ts` (idempotently ensures one
  fixed e2e test account exists via the admin API).

See `DECISIONS.md` M1-01 through M1-10 for the reasoning behind each
schema/security/tooling choice.

### Known follow-ups (not blockers)

- No password reset / forgot-password flow yet — out of this milestone's
  stated scope (sign in/up, session handling, profile settings).
- No dedicated first-time-setup wizard; new users get the schema
  defaults (INR, `YYYY-MM-DD`) and edit them immediately in Settings,
  which satisfies the spec's onboarding requirement minimally rather than
  as a separate flow.
- The e2e test account (`e2e-test@trailbook.local`) persists in the
  Supabase project between runs by design (see M1-09-style reasoning:
  reused, not recreated, to avoid email-confirmation complications).

---

## Milestone 2 — Trips ✅

**Scope:** full trip lifecycle against the real schema — list, create,
edit, overview, archive/restore. No itinerary/budget/booking data yet;
the overview page says plainly which later milestone feeds each of
those sections, rather than faking any of them.

### Tasks

- [x] Trip list (`/trips`) with active/upcoming, past and archived
      filters, search (by name), sort (departure date or recently
      edited) — all real queries against `trips`, no client-side mock
      data.
- [x] Create/edit trip form (`/trips/new`, `/trips/:tripId/edit`) —
      React Hook Form + Zod, name, description, status, tentative
      dates, budget + currency, home timezone, tags, and a dynamic
      destinations list (add/remove/reorder via up/down controls).
- [x] Trip overview page (`/trips/:tripId`) — cover summary, dates,
      destinations, tags, budget (no actual-expenses yet — Milestone
      4), and clearly-labeled placeholders for itinerary/bookings/
      checklist.
- [x] Archive/restore, keyed off `archived_at` (see `DECISIONS.md`
      M2-01), with its own route action.
- [x] Resolved a real correctness bug caught by e2e testing, not unit
      tests: the client submits `tripFormSchema`'s _transformed_
      output, so the server action needs a separate schema
      (`tripPayloadSchema`) validating that output shape, not the raw
      input shape (`DECISIONS.md` M2-03).
- [x] Found and fixed a second missing-`GRANT` gap (after M1's
      `authenticated` one): `service_role` also lacked table-level
      grants, discovered via e2e cleanup failing with "permission
      denied" (`DECISIONS.md` M2-06).
- [x] Unit tests for the bucketing heuristic and both trip schemas; e2e
      tests for the full create → edit → archive → restore flow and a
      client-side date-validation rejection, against the live Supabase
      project, with the e2e spec cleaning up its own data.

### Acceptance criteria

- [x] `npm run typecheck` / `npm run lint` / `npm run format:check`
      pass.
- [x] `npm run test` passes (31 unit tests).
- [x] `npm run test:e2e` passes on Chromium and WebKit/mobile viewport
      (16 tests), against the real Supabase project, leaving no
      orphaned test data behind.
- [x] `npm run build` succeeds.
- [x] `get_advisors(type="security")` has no findings introduced by
      this milestone (the two findings present are `rls_auto_enable()`,
      pre-existing per M1-05, and "Leaked password protection
      disabled," a project-level Auth setting unrelated to this
      milestone's schema/code — flagged to the user, not toggled
      unilaterally).
- [x] No fake controls: cover image, "actual expenses," and readiness
      indicators are all left out rather than faked, each labeled with
      the milestone that will add it for real.
- [x] A destination can't be forced before saving a trip (create works
      with just a name); end date before start date is rejected both
      client- and server-side.

### What was built

- **Feature code** (`app/features/trips/`): `schema.ts`
  (`tripFormSchema` for the client, `tripPayloadSchema` for the
  server — see M2-03), `trip-status.ts` (`isPastTrip`, `bucketTrips`,
  `formatTripDateRange`), `TripForm.tsx`, `TripCard.tsx`.
- **Routes** (`app/routes/trips/`): `index.tsx` (list), `new.tsx`,
  `trip.tsx` (overview + archive/restore action), `edit.tsx`.
- **New UI primitives** (`app/components/ui/`): `Select`, `Textarea`,
  `Badge`, and `button-classes.ts` (shared `buttonClasses()` so a
  `<Link>` styled as a button and the real `<Button>` can't drift).
- **`PageHeader`** gained an optional `actions` slot (used for "New
  trip").
- **Dependencies added:** `react-hook-form`, `@hookform/resolvers`.
- **Migrations:** `grant_service_role_table_access` (M2-06).
- **Tests:** `tests/unit/trip-status.test.ts`,
  `tests/unit/trip-schema.test.ts`, `tests/e2e/trips.spec.ts`.

See `DECISIONS.md` M2-01 through M2-07 for the reasoning behind each
schema/security/design choice.

### Known follow-ups (not blockers)

- No cover image upload (no Storage bucket yet — M2-04).
- No "travel style" field or bucket-list linking on the trip form
  (both spec 7.4 items that depend on data/features from later
  milestones).
- Trip readiness indicators and actual-expense figures don't exist yet
  — the overview page says so rather than showing fake numbers.
- Supabase's "leaked password protection" advisor finding is a
  project-level Auth setting, unrelated to this milestone's schema —
  worth the user's attention, not changed without asking.

---

## Milestone 3 — Itinerary and places ✅

**Scope:** a real trip planner on top of three new tables — day-based
itinerary entries, a global/trip-scoped places library, and a must-try
list, plus a real (not stubbed) map provider behind an abstraction.

### Tasks

- [x] `places`, `itinerary_items`, `must_try_items` tables, RLS, and
      indexes (migration `places_itinerary_items_must_try_items`),
      with `authenticated` _and_ `service_role` granted up front
      (`DECISIONS.md` M3-06) — plus `itinerary_items.day_date`, a
      column not in `PROJECT_SPEC.md`'s own schema sketch but required
      by its prose (`DECISIONS.md` M3-01).
- [x] Day-based itinerary timeline (`/trips/:tripId/itinerary`) — add,
      edit, duplicate, delete, reorder within a day, and move between
      days (re-anchoring the item's time onto the new day, or clearing
      it for "Unscheduled" — `DECISIONS.md` M3-01); non-blocking
      overlap warnings; a per-day summary (item count + cost estimates,
      kept per-currency rather than summed, since converting currencies
      isn't this app's job until Milestone 4).
- [x] Places library (`/explore`) — CRUD, global or trip-scoped, list
      and map views, filters (category/trip/search), a real Mapbox map
      behind `app/lib/maps/`'s provider abstraction (`DECISIONS.md`
      M3-05), with a clear fallback message on any deployment that
      hasn't set `MAPBOX_PUBLIC_TOKEN`.
- [x] Must-try list (`/explore/must-try`) — CRUD, global or
      trip-scoped, optionally linked to a place; "Save as place" and
      "Add to itinerary" actions that reuse the must-try item's own
      data rather than asking the user to re-enter it (`DECISIONS.md`
      M3-04).
- [x] Hand-rolled, tested IANA timezone conversion
      (`app/lib/datetime/zoned.ts`) so a day+time entered in a trip's
      timezone round-trips correctly through `timestamptz`, without
      adding a date library (`DECISIONS.md` M3-03).
- [x] Trip overview page's itinerary placeholder replaced with a real
      item-count summary and a link to the timeline.
- [x] Found and fixed a Playwright environment collision — the default
      port 3000 was silently reused from an unrelated local project,
      failing every e2e test with sign-in timeouts; moved to a
      dedicated port (`DECISIONS.md` M3-07).
- [x] Unit tests for the day-grouping/overlap/day-summary helpers and
      the timezone conversion; e2e tests for place CRUD, must-try
      creation + place conversion, and itinerary add/overlap/move,
      each cleaning up its own data.

### Acceptance criteria

- [x] `npm run typecheck` / `npm run lint` / `npm run format:check`
      pass.
- [x] `npm run test` passes (44 unit tests).
- [x] `npm run test:e2e` passes on Chromium and WebKit/mobile viewport
      (24 tests), against the real Supabase project, leaving no
      orphaned test data behind.
- [x] `npm run build` succeeds.
- [x] `get_advisors(type="security")` shows no findings introduced by
      this milestone (same two pre-existing findings as Milestone 2:
      `rls_auto_enable()` and the project-level "leaked password
      protection" setting).
- [x] No fake functionality: no travel-time estimates (spec says only
      show one if a real integration or user input backs it), no map
      when no token is configured (a clear message instead), no
      `booking_id` column on `itinerary_items` until Milestone 5
      actually has bookings to link to.
- [x] A destination/day can hold zero items (empty days render); an
      item can have no day at all (Unscheduled bucket); overlap is
      flagged but never blocks saving.

### What was built

- **Schema**: `app/features/shared/location-category.ts` (shared by
  places + itinerary), `app/features/places/schema.ts`,
  `app/features/itinerary/schema.ts`, `app/features/must-try/schema.ts`
  — each with the same client-schema/server-payload-schema split
  established in Milestone 2 (`DECISIONS.md` M2-03).
- **Feature code**: `app/features/places/` (`PlaceForm`, `PlaceCard`),
  `app/features/itinerary/` (`ItineraryItemForm`,
  `itinerary-helpers.ts` — day grouping, overlap detection, day
  summaries), `app/features/must-try/` (`MustTryForm`).
- **Routes**: `app/routes/trips/itinerary*.tsx` (timeline, new, edit);
  `app/routes/explore/*.tsx` (places list/new/view/edit, must-try
  list/new/edit) — replacing the old flat `explore.tsx` placeholder.
- **Maps**: `app/lib/maps/` (`MapView` abstraction, `MapboxMapView`
  implementation, `types.ts`); `MAPBOX_PUBLIC_TOKEN` exposed via the
  root loader alongside the Supabase env vars.
- **Datetime**: `app/lib/datetime/zoned.ts` (`zonedTimeToUtc`,
  `utcToZonedParts`).
- **New UI**: `app/components/layout/ExploreTabs.tsx`.
- **Dependencies added:** `mapbox-gl`.
- **Migrations:** `places_itinerary_items_must_try_items`.
- **Tests:** `tests/unit/itinerary-helpers.test.ts`,
  `tests/unit/zoned.test.ts`, `tests/e2e/places.spec.ts`,
  `tests/e2e/must-try.spec.ts`, `tests/e2e/itinerary.spec.ts`,
  `tests/e2e/helpers.ts` (shared `signIn`, extracted out of three
  near-identical copies).

See `DECISIONS.md` M3-01 through M3-07 for the reasoning behind each
schema, security, and environment decision.

### Known follow-ups (not blockers)

- Calendar view for the itinerary is explicitly optional in the spec
  ("optional desktop enhancement") — not built this milestone.
- No estimated travel time between itinerary items — spec says only to
  show one backed by a real integration or user input, and neither
  exists yet.
- Must-try → itinerary "conversion" has no schema-level link back to
  the must-try item it came from (see `DECISIONS.md` M3-04) — fine for
  now, revisit if a future milestone needs that traceability.
- Supabase's "leaked password protection" advisor finding (carried
  over from Milestone 2) is still unaddressed — a project-level Auth
  setting, not something this milestone's code touches.

---

## Milestone 4 — Budget and expenses ✅

**Scope:** real financial tracking on top of two new tables — optional
per-category budget allocations, and expenses with multi-currency
support, receipts, and CSV export.

### Tasks

- [x] `budget_allocations` and `expenses` tables, RLS, and indexes
      (migration `budget_allocations_expenses_receipts`), with
      `authenticated` and `service_role` granted up front
      (`DECISIONS.md` M4-05) — plus a private `receipts` Storage bucket
      and its own `storage.objects` RLS policies (`DECISIONS.md` M4-04).
      `budget_allocations` is a table not in `PROJECT_SPEC.md`'s own
      schema sketch but required by its prose (`DECISIONS.md` M4-01).
- [x] Budget page (`/trips/:tripId/budget`) — budget/actual/planned/
      remaining summary, a category allocations editor (all 11
      categories in one form), a category breakdown chart and a daily
      spending chart (Recharts, first use), and the expense list with
      search/category/status filters.
- [x] Expense quick-add and full edit (new/edit routes under
      `/trips/:tripId/budget/expenses/`) — title, amount, currency,
      category, date/time, merchant, payment method, status, notes,
      optional linked place, and optional manually-entered
      home-currency amount/rate/date/source; no live currency
      conversion (`DECISIONS.md` M4-02).
- [x] Receipt upload/view/remove on an expense's own page, straight
      against Supabase Storage from the browser, with a signed URL for
      viewing (`DECISIONS.md` M4-04).
- [x] CSV export (`/trips/:tripId/budget/export.csv`) — a plain
      resource route returning `text/csv`, no new dependency.
- [x] Trip overview's Budget card now shows actual spend so far and
      links to the real budget page (previously a "Milestone 4"
      placeholder note); `/more/expenses` is a real cross-trip rollup,
      kept per-currency rather than forcing a fabricated single total
      (`DECISIONS.md` M4-02).
- [x] Unit tests for the budget summary/category-breakdown/daily-spend
      helpers; an e2e test covering allocation save + persistence,
      expense add/list/delete, and the full receipt upload → view →
      remove flow.
- [x] Found and fixed a real test race: the allocations form's inputs
      used `defaultValue`, which only applies on mount, so a value
      the user just typed would look "saved" even if the save had
      silently failed. Fixed by remounting each input (`key={...}`) on
      its own server value, which also fixes the same staleness for a
      real user, not just the test.

### Acceptance criteria

- [x] `npm run typecheck` / `npm run lint` / `npm run format:check`
      pass.
- [x] `npm run test` passes (49 unit tests).
- [x] `npm run test:e2e` passes on Chromium and WebKit/mobile viewport
      (26 tests, run twice to confirm the allocations-form race was
      actually fixed and not just no longer reproducing by luck),
      against the real Supabase project, leaving no orphaned test data
      or Storage objects behind.
- [x] `npm run build` succeeds.
- [x] `get_advisors(type="security")` shows no findings introduced by
      this milestone (same pre-existing findings as Milestone 3).
- [x] No fake functionality: no currency conversion beyond what the
      user types in themselves, clearly separated from the original
      amount (`DECISIONS.md` M4-02); a budget page with no budget
      currency set shows a prompt to set one rather than guessing.

### What was built

- **Schema**: `app/features/budget/expense-category.ts` (categories,
  payment methods, statuses — shared by allocations and expenses),
  `app/features/budget/schema.ts` (client/server schema pairs, same
  split established in `DECISIONS.md` M2-03).
- **Feature code**: `app/features/budget/` — `budget-helpers.ts`
  (summary/category-breakdown/daily-spend, pure functions), `
ExpenseForm.tsx`, `AllocationsForm.tsx`, `ReceiptUpload.tsx`,
  `CategoryBreakdownChart.tsx`, `DailySpendChart.tsx`.
- **Routes**: `app/routes/trips/budget.tsx`,
  `budget-expense-new.tsx`, `budget-expense.tsx`,
  `budget-expense-edit.tsx`, `budget-export.tsx`; `trips/trip.tsx` and
  `more/expenses.tsx` updated.
- **Design tokens**: `--chart-allocated`/`--chart-actual`/
  `--chart-daily-spend` in `app/app.css` (`DECISIONS.md` M4-06).
- **Dependencies added:** `recharts`.
- **Migrations:** `budget_allocations_expenses_receipts`.
- **Tests:** `tests/unit/budget-helpers.test.ts`,
  `tests/e2e/budget.spec.ts`.

See `DECISIONS.md` M4-01 through M4-06 for the reasoning behind each
schema, currency-handling, Storage, and chart-color decision.

### Known follow-ups (not blockers)

- No currency conversion API, by design (spec allows this — see
  `DECISIONS.md` M4-02). If a future milestone adds one, it needs the
  same explicit-approval treatment Mapbox got in Milestone 3.
- `expenses.expense_at` has no timezone handling, unlike
  `itinerary_items` (`DECISIONS.md` M4-03) — fine given 7.11 doesn't
  ask for it, but worth knowing if a future feature wants to correlate
  expense times with itinerary times precisely.
- Supabase's "leaked password protection" advisor finding (carried
  over from Milestones 2–3) is still unaddressed — a project-level Auth
  setting, not something this milestone's code touches.

---

## Milestone 5 — Bookings and documents ✅

**Scope:** booking CRUD across all categories, a chronological booking
timeline, and a document vault (standalone, trip-scoped, or
booking-scoped), both backed by Supabase Storage with short-lived
signed URLs only.

### Tasks

- [x] `bookings` and `documents` tables, RLS, and indexes (migration
      `bookings_documents`), with `authenticated` and `service_role`
      granted up front (`DECISIONS.md` M5-07) — both match
      `PROJECT_SPEC.md`'s section 8 schema almost exactly, including
      `documents` having no `updated_at`/update policy since a document
      is immutable once uploaded (`DECISIONS.md` M5-01). The same
      migration adds the `booking_id` columns deferred from Milestones
      3/4 to `itinerary_items` and `expenses`, with their INSERT/UPDATE
      RLS policies updated to check booking ownership too
      (`DECISIONS.md` M5-02) — plus a private `documents` Storage bucket
      with a 20 MB size limit and a PDF/image MIME allowlist enforced at
      the bucket level, and its own `storage.objects` RLS policies
      (`DECISIONS.md` M5-03).
- [x] Bookings list/timeline (`/trips/:tripId/bookings`) — dated
      bookings sorted chronologically first, undated ("still
      researching") ones last; add/edit/delete.
- [x] Booking detail page (`/trips/:tripId/bookings/:bookingId`) —
      full details, linked itinerary items, and attachment upload/
      preview/delete straight against Supabase Storage from the
      browser, with a signed URL for viewing.
- [x] Trip-level documents vault (`/trips/:tripId/documents`) for
      documents that aren't tied to one booking (passport, insurance,
      emergency details) — same upload component as the booking page,
      with an optional "linked booking" picker (`DECISIONS.md` M5-04).
- [x] `ItineraryItemForm` and `ExpenseForm` both gained a "Linked
      booking" select, so the new `booking_id` columns aren't inert
      (`DECISIONS.md` M5-02).
- [x] Trip overview's Bookings/Documents cards now show real counts and
      link to the real pages (previously a "Milestone 5" placeholder
      note).
- [x] An e2e test covering booking add (dated + undated, verifying
      chronological ordering), attachment upload → view → remove, and
      booking delete.

### Acceptance criteria

- [x] `npm run typecheck` / `npm run lint` / `npm run format:check`
      pass.
- [x] `npm run test` passes (49 unit tests — no new pure helpers needed
      this milestone beyond what Postgres/RLS already enforces).
- [x] `npm run test:e2e` passes on Chromium (14 tests), against the
      real Supabase project, leaving no orphaned test data or Storage
      objects behind.
- [x] `npm run build` succeeds.
- [x] `get_advisors(type="security")` shows no findings introduced by
      this milestone (same pre-existing findings as Milestones 3–4).
- [x] No fake functionality: booking `payment_status` is a small,
      documented, invented domain (spec doesn't enumerate one —
      `DECISIONS.md` M5-06), not a guess rendered as fact; documents are
      never reachable by a public URL.

### What was built

- **Schema**: `app/features/bookings/booking-category.ts` (categories,
  statuses, payment statuses), `app/features/bookings/schema.ts`
  (client/server schema pairs), `app/features/documents/
document-category.ts` (categories, Storage accept/size constants).
- **Feature code**: `app/features/bookings/BookingForm.tsx`,
  `app/features/documents/DocumentUpload.tsx` (shared by the booking
  detail page and the trip documents vault — `DECISIONS.md` M5-04).
- **Routes**: `app/routes/trips/bookings.tsx`, `booking-new.tsx`,
  `booking.tsx`, `booking-edit.tsx`, `documents.tsx`; `trips/trip.tsx`,
  `itinerary-new.tsx`, `itinerary-edit.tsx`, `budget-expense-new.tsx`,
  and `budget-expense-edit.tsx` updated for the `booking_id` link and
  real Bookings/Documents cards.
- **Migrations:** `bookings_documents`.
- **Tests:** `tests/e2e/bookings.spec.ts`.

See `DECISIONS.md` M5-01 through M5-07 for the reasoning behind each
schema, Storage, and taxonomy decision.

### Known follow-ups (not blockers)

- Booking start/end ordering (end not before start) isn't enforced the
  way itinerary's same-day check is — cross-date comparison needs the
  same timezone conversion the route action does, not the Zod schema
  (`DECISIONS.md` M5-05).
- No global cross-trip documents or bookings hub (unlike `/more/
expenses`) — not asked for by this milestone's scope or by the existing
  "More" nav, and each trip's bookings/documents are already one click
  from its overview page.
- Supabase's "leaked password protection" advisor finding (carried
  over from Milestones 2–4) is still unaddressed — a project-level Auth
  setting, not something this milestone's code touches.

**Deliverable:** booking vault (spec section 7.10 / 7.15).

## Milestone 6 — Checklist, bucket list and packing ✅

**Scope:** trip checklist and packing list CRUD, read-only seeded
checklist templates that produce editable per-trip copies (never live-
linked), and a global bucket list with CRUD, filters, map view, and
trip linking/conversion.

### Tasks

- [x] `checklist_items`, `packing_items`, `bucket_list_items`,
      `checklist_templates`, and `checklist_template_items` tables,
      RLS, indexes, and grants (migration
      `checklist_packing_bucket_list`), matching `PROJECT_SPEC.md`
      section 8 almost exactly — `checklist_items.template_key` is
      plain text, not a foreign key (`DECISIONS.md` M6-02);
      `packing_items.gear_item_id` is omitted entirely and
      `bucket_list_items.image_path` ships with no upload UI, both
      deferred the same way `trips.cover_image_path` was in Milestone 2
      (`DECISIONS.md` M6-03). Templates have no insert/update/delete
      RLS policy at all — only the migration's own seed data can write
      them (`DECISIONS.md` M6-01).
- [x] 9 seeded checklist templates (international trip, solo travel,
      adventure travel, skydiving, snowboarding, kitesurfing, hiking,
      road trip, photography) with 44–47 real, activity-specific items
      between them, inserted directly in the migration.
- [x] Checklist page (`/trips/:tripId/checklist`) — grouped by category
      with a per-group and overall done count, done/not-done toggle,
      add/edit/delete, and an "Apply template" action that copies a
      template's items into real, user-owned `checklist_items` rows
      (`DECISIONS.md` M6-06, M6-07).
- [x] Packing list page (`/trips/:tripId/packing`) — grouped by
      category with a packed count, packed-toggle checkbox,
      add/edit/delete.
- [x] `/more/templates` rewritten into a read-only preview of every
      template's items, grouped by category — no mutation happens here
      (`DECISIONS.md` M6-07).
- [x] Global bucket list (`/bucket-list`) — card/map view toggle,
      filters by category/status/region, search by name; detail page
      with convert-to-trip, link-to-existing-trip, mark-complete, and
      edit/delete; `trips/new.tsx` gained `?from_bucket_list=<id>`
      prefill support mirroring itinerary's `?from_must_try` pattern
      (`DECISIONS.md` M6-08).
- [x] Trip overview's Checklist/Packing cards now show real counts and
      percent-done and link to the real pages (previously a "Milestone
      6" placeholder note).
- [x] Invented category/status/difficulty domains documented where the
      spec doesn't enumerate one; checklist/bucket-list priority reuses
      must-try's existing 1/2/3 scheme rather than inventing a second
      one (`DECISIONS.md` M6-04, M6-05).
- [x] Unit tests for the new `checklist-helpers.ts`/`packing-helpers.ts`
      pure grouping/summary functions, and e2e tests covering checklist
      (apply template, toggle, add/edit/delete), packing (add, toggle,
      edit, delete), and bucket list (create, filter, map-view toggle,
      mark complete, edit/delete, convert-to-trip/link-to-trip).

### Acceptance criteria

- [x] `npm run typecheck` / `npm run lint` / `npm run format:check`
      pass.
- [x] `npm run test` passes (56 unit tests — 7 new, for
      `checklist-helpers.ts` and `packing-helpers.ts`).
- [x] `npm run test:e2e` passes on Chromium (18 tests — 4 new), against
      the real Supabase project, leaving no orphaned test data behind.
- [x] `npm run build` succeeds.
- [x] `get_advisors(type="security")` shows no findings introduced by
      this milestone (same pre-existing findings as Milestones 3–5).
- [x] No fake functionality: templates are real seeded data with a
      real apply action, not placeholder text; invented domains
      (category/status/difficulty) are documented, not silently
      guessed; `gear_item_id` and `bucket_list_items.image_path` are
      left genuinely unwired rather than backed by fake UI.

### What was built

- **Schema**: `app/features/checklist/checklist-category.ts`
  (categories, statuses, shared priority labels),
  `app/features/checklist/schema.ts`; `app/features/packing/
packing-category.ts`, `app/features/packing/schema.ts`;
  `app/features/bucket-list/bucket-list-category.ts` (categories,
  statuses, difficulties), `app/features/bucket-list/schema.ts`.
- **Feature code**: `app/features/checklist/ChecklistItemForm.tsx`,
  `checklist-helpers.ts` (grouping/summary, unit tested);
  `app/features/packing/PackingItemForm.tsx`, `packing-helpers.ts`
  (grouping/summary, unit tested); `app/features/bucket-list/
BucketListForm.tsx`, `BucketListCard.tsx`.
- **Routes**: `app/routes/trips/checklist.tsx`, `checklist-new.tsx`,
  `checklist-edit.tsx`, `packing.tsx`, `packing-new.tsx`,
  `packing-edit.tsx`; `app/routes/bucket-list/index.tsx`, `new.tsx`,
  `item.tsx`, `edit.tsx` (replacing the old flat placeholder file);
  `app/routes/more/templates.tsx` and `app/routes/trips/trip.tsx`
  rewritten; `app/routes/trips/new.tsx` gained `from_bucket_list`
  support.
- **Migrations:** `checklist_packing_bucket_list`.
- **Tests:** `tests/unit/checklist-helpers.test.ts`,
  `tests/unit/packing-helpers.test.ts`, `tests/e2e/checklist.spec.ts`,
  `tests/e2e/packing.spec.ts`, `tests/e2e/bucket-list.spec.ts`.

See `DECISIONS.md` M6-01 through M6-08 for the reasoning behind each
schema, scoping, and taxonomy decision.

### Known follow-ups (not blockers)

- `packing_items.gear_item_id` and `bucket_list_items.image_path` stay
  unwired until `gear_items` (Phase 2) and a general image-upload
  pattern exist, respectively (`DECISIONS.md` M6-03). `trips.cover_
image_path` and `must_try_items.image_path`, deferred since Milestone
  2, were likewise not retrofitted in this pass.
- No packing-list templates — only checklists have them, per the plan
  document's own wording (`DECISIONS.md` M6-06).
- Bucket-list filters cover category/status/region/search; `best_season`
  and `estimated_cost` aren't exposed as index-page filters yet, since
  the former is free text and the latter would need a range control
  the spec doesn't ask for explicitly.
- Supabase's "leaked password protection" advisor finding (carried over
  from Milestones 2–5) is still unaddressed — a project-level Auth
  setting, not something this milestone's code touches.

**Deliverable:** preparation and lifelong adventure tracking (spec
section 7.9 / 7.12).

## Milestone 7 — PWA and offline ✅

**Scope:** installable manifest, a hand-written service worker, an
explicit per-route offline view cache for the highest-value pages, and
an offline mutation queue for checklist toggles and expense creation —
all without adding any new npm dependency (`DECISIONS.md` M7-01).

### Tasks

- [x] Manifest (`public/manifest.webmanifest`) gained 192×192 and
      512×512 PNG icons alongside the existing SVG; `root.tsx` gained
      an `apple-touch-icon` link. No icon is marked `"maskable"` — the
      source artwork has no safe-zone padding (`DECISIONS.md` M7-08).
- [x] `public/sw.js` — a ~90-line hand-written service worker:
      cache-first for content-hashed `/assets/*`, a generic
      `/offline.html` fallback for a failed navigation, and an explicit
      rule to never cache or serve from cache anything matching
      `*.data` or a full-page navigation (`DECISIONS.md` M7-04).
      Registered from a client-only effect in `root.tsx`.
- [x] Offline view cache (`app/lib/offline/db.ts`, `view-cache.ts`) — a
      `clientLoader` on 4 routes (trip overview, itinerary, checklist,
      packing list) that calls `serverLoader()` and, on failure, falls
      back to the last snapshot saved in IndexedDB, labeled "showing
      data saved at &lt;time&gt;" (`OfflineBanner.tsx`) rather than
      silently replayed as live (`DECISIONS.md` M7-04).
- [x] Offline mutation queue (`app/lib/offline/mutation-queue.ts`,
      `mutation-types.ts`) for exactly two mutation types —
      `checklist_toggle` (optimistic-concurrency conflict detection)
      and `expense_create` (idempotent upsert on a client-generated
      UUID) — with client-generated ids, a pending-sync panel
      (`SyncStatus.tsx`, in the header) showing each queued mutation
      via `describeMutation`, conflict resolution ("apply anyway" /
      "discard"), and automatic sync on reconnect plus a manual retry
      button (`DECISIONS.md` M7-02, M7-05, M7-06, M7-07).
- [x] `app-layout.tsx`'s loader exposes `userId` so the queue can sync
      directly from the browser (`DECISIONS.md` M7-03).
- [x] `root.tsx` (`shouldRevalidate: false`) and `app-layout.tsx` (its
      own `clientLoader`) each needed offline handling too, separate
      from the four view-cached routes — every route sits under both,
      and an uncaught failure in either crashed offline navigation
      anywhere in the app (`DECISIONS.md` M7-09).
- [x] Unit tests for the new pure functions (`describeMutation`,
      `resolveSyncOutcome`, `offlineInfo`), and e2e tests driving real
      offline/online transitions via `page.context().setOffline()`:
      checklist toggle queued-then-synced, expense creation
      queued-then-synced, and the itinerary staying readable (labeled
      as cached) after being opened once while online.

### Acceptance criteria

- [x] `npm run typecheck` / `npm run lint` / `npm run format:check`
      pass.
- [x] `npm run test` passes (65 unit tests — 2 new files for the
      offline pure functions).
- [x] `npm run test:e2e` passes on Chromium and mobile Safari (webkit
      has limited service-worker support, but the offline tests
      exercise `clientLoader`/IndexedDB and `setOffline()`, not the
      service worker directly, so they run on both).
- [x] `npm run build` succeeds.
- [x] `get_advisors(type="security")` shows no findings introduced by
      this milestone.
- [x] No fake functionality: the service worker's scope is narrow by
      design rather than claiming to cache everything; cached data is
      always labeled with when it was cached, never presented as
      live; mutation types and routes not covered are listed below,
      not silently missing.

### What was built

- **Offline infrastructure**: `app/lib/offline/db.ts` (IndexedDB:
  `mutation_queue` + `view_cache` stores), `view-cache.ts`
  (`loadWithOfflineFallback`, `offlineInfo`, cache keys),
  `mutation-types.ts` (payload types, `describeMutation`,
  `resolveSyncOutcome` — unit tested), `mutation-queue.ts` (enqueue/
  list/discard/retry/`processQueue`), `online-status.ts`
  (`useOnlineStatus`), `register-sw.ts`.
- **UI**: `app/components/layout/SyncStatus.tsx` (header pending-sync
  indicator and panel), `OfflineBanner.tsx` (cached-data banner),
  `app/features/checklist/ChecklistToggle.tsx` (offline-aware toggle
  with optimistic "Pending sync" state).
- **Routes touched**: `root.tsx` (`shouldRevalidate: false`);
  `app-layout.tsx` (exposes `userId`, own `clientLoader`); `trip.tsx`,
  `itinerary.tsx`, `checklist.tsx`, `packing.tsx` (each gained a
  `clientLoader` and an `OfflineBanner`); `budget-expense-new.tsx` /
  `ExpenseForm.tsx` (offline-aware submit with an inline "saved on this
  device" confirmation, `DECISIONS.md` M7-06); `AppShell.tsx` /
  `Header.tsx` (thread `userId` to `SyncStatus`).
- **Static files**: `public/sw.js`, `public/offline.html`,
  `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`.
- **Tests:** `tests/unit/mutation-types.test.ts`,
  `tests/unit/view-cache.test.ts`, `tests/e2e/offline.spec.ts`.

See `DECISIONS.md` M7-01 through M7-09 for the reasoning behind each
scoping and architecture decision — M7-04 in particular explains why
the service worker's caching scope is much narrower than a typical PWA
tutorial's, and why that's a correctness fix rather than a limitation.

### Known follow-ups (not blockers)

- Only 4 of spec section 10's 7 named cacheable pages have an offline
  view cache (trip overview, itinerary, checklist, packing list).
  Booking essentials, saved places, and selected emergency info would
  need the same `clientLoader` + `view-cache` treatment, deferred to
  keep this milestone's four fully correct rather than seven done
  thinly (`DECISIONS.md` M7-04).
- The mutation queue covers checklist toggles and expense creation
  only. Itinerary edits and journal-note creation (also named "where
  practical" in spec section 10) are deferred — journal notes because
  the journal feature doesn't exist yet, itinerary edits because safe
  per-field conflict handling for an edit (vs. a toggle or a new row)
  is a meaningfully bigger lift (`DECISIONS.md` M7-02).
- No icon is marked `"maskable"` in the manifest — the source artwork
  needs safe-zone padding first (`DECISIONS.md` M7-08).
- Packing-item toggling isn't queued offline (only checklist
  completion is, per spec) — toggling a packed item while offline will
  fail like any other unhandled mutation did before this milestone
  (`DECISIONS.md` M7-05).

**Deliverable:** useful travel companion without connectivity.

## Milestone 8 — Polish ✅

**Scope:** responsive refinement, an accessibility pass, an empty/error
states audit, a performance pass, a fuller E2E suite, export/backup
completion, and deployment documentation (`PROJECT_SPEC.md` §16).
Started with a parallel read-only audit across all seven areas before
any changes — see "What the audit found" below for what's already
solid vs. what's a real gap, so this milestone only touches the real
gaps rather than redoing settled work.

### What the audit found (informs the task list below)

- **Responsive**: already solid — `AppShell` composes a desktop
  sidebar + mobile bottom nav correctly, no raw `<table>` overflow
  risk, both chart components already use Recharts'
  `ResponsiveContainer`. No structural work needed.
- **Accessibility**: mostly solid — global `:focus-visible` ring, a
  blanket `prefers-reduced-motion` rule, `role="alert"` on every
  feature form's errors, descriptive `aria-label`s on icon-only
  buttons. Real gaps: `SyncStatus`'s popover has no keyboard dismissal
  or focus management; contrast of the oklch muted-foreground tokens
  was eyeballed, not computed, at Milestone 0 and needs verifying.
  Mapbox's canvas maps have no text alternative — this audit claim
  turned out to be wrong on inspection; see `DECISIONS.md` M8-05.
- **Empty/error states**: empty states are already complete (the
  shared `EmptyState` component is used on every list-type page). Real
  gap: only `root.tsx` has an `ErrorBoundary`; a thrown 404/500 from
  any route under `app-layout.tsx` strands the user outside `AppShell`
  (no sidebar/header) instead of showing the error inside the app
  shell.
- **Performance**: already solid — `mapbox-gl` is already
  dynamically imported only when a map mounts, Recharts stays scoped
  to the budget route's own chunk, no N+1 query patterns in loaders.
  Real gap: `checklist_items.linked_booking_id` and
  `linked_document_id` are foreign keys with no covering index
  (`get_advisors(type="performance")`).
- **Export/backup**: the real gap, and the biggest piece of this
  milestone. CSV export of expenses already works
  (`budget-export.tsx`); `more/export.tsx` — the dedicated page for
  everything else spec section 12 asks for — is a literal stub
  `EmptyState` saying "land in the MVP". Missing: JSON export of a
  trip's core data, a full-account backup, and a way to download a
  trip's attached files from one place.
- **E2E coverage**: the standalone/trip-scoped document vault
  (`trips/:tripId/documents`) has zero dedicated test coverage (only
  exercised indirectly via booking attachments in `bookings.spec.ts`);
  sign-up's happy path isn't driven through the UI anywhere (every
  other spec signs in via a pre-seeded admin-created user). Both need
  a spec; export/backup will need one once built.
- **Deployment documentation**: doesn't exist yet — no `DEPLOYMENT.md`,
  no deployment section in the README beyond env var notes.

### Tasks

- [x] Accessibility: `SyncStatus` popover gets Escape-to-close,
      click-outside-to-close, and focus management (focus moves into
      the panel on open, back to the trigger on close) — `DECISIONS.md`
      M8-02.
- [x] Accessibility: verify the oklch muted-foreground/border contrast
      tokens against their paired surfaces with a real computed
      contrast ratio (not eyeballing), fix any that fail WCAG AA —
      `DECISIONS.md` M8-03 (border and light-mode success both needed
      adjusting; muted-foreground already passed everywhere).
- [x] Empty/error states: give routes under `app-layout.tsx` a nested
      `ErrorBoundary` so a thrown 404/500 renders inside `AppShell`
      instead of stranding the user outside the nav — `DECISIONS.md`
      M8-01.
- [x] Performance: migration adding indexes on
      `checklist_items.linked_booking_id` and `linked_document_id`.
- [x] Export/backup: per-trip JSON export of core trip data (trip,
      destinations, itinerary, checklist, packing, bookings metadata,
      expenses, linked bucket-list item) as a downloadable file,
      mirroring `budget-export.tsx`'s loader-only-`Response` pattern —
      `trips/:tripId/export.json`.
- [x] Export/backup: a full-account backup — one JSON file bundling
      every trip's core data — `more/backup.json`.
- [x] Export/backup: a way to download a trip's attached files
      (documents + expense receipts) from the export flow — a list of
      direct signed-link downloads, not a zip archive (no new
      dependency; `DECISIONS.md` M8-04) — `trips/:tripId/export/files`.
- [x] Rebuild `more/export.tsx` as a real page wiring the above
      together, plus linking to the existing per-trip CSV export.
- [x] E2E: `tests/e2e/documents.spec.ts` for the standalone document
      vault (upload, list, delete).
- [x] E2E: a UI-driven sign-up happy-path test in `auth.spec.ts`
      (accepts any of the three real outcomes — confirmed, "check your
      email," or a shown rate-limit error — since the actual result
      depends on this Supabase project's own settings and shared email
      quota; what it must never do is crash).
- [x] E2E: `tests/e2e/export.spec.ts` for the new export/backup flow.
- [x] Deployment documentation: `DEPLOYMENT.md` covering the
      recommended platform, required env vars, build/start commands,
      and Supabase setup — documentation only, no actual deploy
      performed.
- [x] Full verification pass (typecheck, lint, format, unit tests, full
      e2e suite on both projects, build, security + performance
      advisories) before marking this milestone complete.

### Verification

- `npm run typecheck`, `npm run lint`, `npm run format:check` — clean.
- `npm run test` — 65/65 unit tests pass.
- `npm run build` — succeeds.
- `npm run test:e2e` (chromium + mobile-safari) — 48/48 pass, including
  the three new specs added this milestone (`documents.spec.ts`,
  `export.spec.ts`, and the new sign-up test in `auth.spec.ts`).
- `get_advisors(type="security")` — three pre-existing WARNs, none
  introduced by this milestone: `rls_auto_enable()` is a
  Supabase-platform-managed event-trigger function (confirmed via
  `pg_proc` — it's not in this repo's migrations), which PostgREST
  exposes as a nominally callable RPC despite `event_trigger`-returning
  functions not being invocable outside an actual event-trigger
  context; "leaked password protection disabled" is an Auth dashboard
  setting, not something a migration can fix. Neither is this
  milestone's to resolve, but both are worth the user's attention.
- `get_advisors(type="performance")` — 8 INFO-level "unused index"
  findings, expected on a low-traffic dev database (two are the
  brand-new indexes this milestone just added) — not a real issue.

## Milestone 9 — AI assistant (after MVP) ✅

**Scope:** provider-neutral server-side interface (`app/lib/ai/`),
read-only tools first, draft-and-confirm writes, usage limits,
prompt-injection safeguards (`PROJECT_SPEC.md` §11). Built on LangChain
(`langchain` + `@langchain/anthropic`) per explicit user instruction —
see `DECISIONS.md` M9-01.

### Tasks

- [x] `app/lib/ai/provider.ts` — provider-neutral boundary.
      `getChatModel(): BaseChatModel | null` and `isAiConfigured()`,
      typed against LangChain's own `BaseChatModel`, not `ChatAnthropic`
      — `DECISIONS.md` M9-01.
- [x] `app/lib/ai/rate-limit.ts` — a fixed daily cap on chat turns
      (`DAILY_CHAT_TURN_LIMIT = 40`) and the append-only
      `ai_usage_log` audit table (migration
      `20261129060314_ai_usage_log.sql`), satisfying spec section 9's
      "rate limits for AI and costly operations" and "audit or log
      critical AI actions without logging sensitive document
      contents."
- [x] `app/lib/ai/types.ts` — the `AssistantDraft` discriminated union
      (itinerary items, checklist items, budget allocations) and
      `AssistantTurnResult`.
- [x] `app/lib/ai/tools.ts` — 7 read-only tools scoped through the
      request's own RLS-bound `supabase` client, plus 3 `propose_*`
      tools that stage a draft and never write — `DECISIONS.md` M9-02.
- [x] `app/lib/ai/chat.ts` — `runAssistantTurn`: a manual multi-turn
      tool-calling loop (capped at `MAX_TOOL_ROUNDS = 6`), a system
      prompt with explicit prompt-injection and no-fabrication
      safeguards (spec section 11) — `DECISIONS.md` M9-02.
- [x] `app/routes/more/assistant.tsx` — the full route: loader
      (configured flag + remaining daily quota), a chat action and a
      separate confirm-draft action that re-validates through the same
      zod schemas and insert/upsert logic every other feature route
      uses, and the chat UI (message log, draft confirm/discard cards,
      input) using `useFetcher` (first use of this hook in the
      codebase — chat needs non-navigating action round trips).
- [x] Linked from the More hub (`app/routes/more/index.tsx`) and
      `app/routes.ts`.
- [x] Unit tests: `tests/unit/ai-rate-limit.test.ts` (daily-limit
      boundary logic against a fake Supabase chain),
      `tests/unit/ai-chat.test.ts` (`stringifyContent`'s content-block
      handling).
- [x] E2E: `tests/e2e/assistant.spec.ts` — deterministic UI coverage
      only (More hub link, route renders its configured/unconfigured
      state). Deliberately does not drive a real chat turn, which would
      call the live Anthropic API on every CI run across both browser
      projects for real cost and non-deterministic output.
- [x] Manual end-to-end verification against the real configured
      `AI_PROVIDER_API_KEY`: a standalone script round-tripping
      `ChatAnthropic` + `bindTools` directly (caught the key being
      invalid at first, then a `temperature` incompatibility — both
      fixed), then driving the actual route through a signed-in browser
      session (multi-turn chat reading real trip/booking/bucket-list
      data, a drafted checklist confirmed into real rows, verified
      directly in the database). This surfaced and fixed a real bug —
      `ai_usage_log` was missing its `GRANT` to `authenticated`, so
      usage logging and rate-limiting were silently failing —
      `DECISIONS.md` M9-02.
- [x] Full verification pass (typecheck, lint, format, unit tests, full
      e2e suite on both projects, build, security + performance
      advisories) before marking this milestone complete.

### Verification

- `npm run typecheck`, `npm run lint`, `npm run format:check` — clean.
- `npm run test` — 73/73 unit tests pass (8 new for this milestone).
- `npm run build` — succeeds; confirmed no AI SDK code, model names, or
  the `AI_PROVIDER_API_KEY` env var leak into the client bundle
  (`grep -rl` over `build/client/` found nothing) — LangChain and
  `@langchain/anthropic` are reachable only from `loader`/`action`.
- `npm run test:e2e` (chromium + mobile-safari) — the two new
  deterministic specs in `assistant.spec.ts` pass on both projects. The
  full-suite run also hit 2 unrelated pre-existing flaky failures
  (`places.spec.ts`, `trips.spec.ts` on mobile-safari, both failing at
  the shared `signIn` helper) — confirmed as flake, not a regression,
  by re-running both in isolation, where they passed.
- `get_advisors(type="security")` — same three pre-existing WARNs as
  Milestone 8, nothing new from the `ai_usage_log` table or its RLS
  policies.
- `get_advisors(type="performance")` — pre-existing INFO-level "unused
  index" notices only, expected on a low-traffic dev database.

## Post-milestone addition — user-owned packing templates ✅

Not part of the original milestone numbering — added in response to
the user asking why they couldn't save their own reusable packing
checklist. `PROJECT_SPEC.md`'s Phase 2 section already lists "Gear
inventory and reusable packing templates" as planned but unbuilt (the
`/more/gear` page is still a labeled stub for the gear-inventory half
of that). This closes the packing-templates half only; gear inventory
remains deferred.

### Tasks

- [x] Migration `20261129070000_packing_templates.sql` —
      `packing_templates` / `packing_template_items`, user-owned with
      full CRUD RLS (the opposite of `checklist_templates`' read-only
      seeded design) — `DECISIONS.md` M9-03.
- [x] `app/features/packing-templates/` — form schemas and components
      for a template (name/description) and its items (name, category,
      quantity, optional).
- [x] `/more/packing-templates` sub-pages: `/new`, `/:templateId`
      (detail — add/edit/delete items), `/:templateId/edit`,
      `/:templateId/items/new`, `/:templateId/items/:itemId/edit`. The
      list view itself was later merged into `/more/templates` (see
      below) rather than kept as its own standalone page.
- [x] `trips/:tripId/packing.tsx` — "Apply a template" form, mirroring
      the checklist page's `apply_template` intent: copies the chosen
      template's items into real, independent `packing_items` rows for
      that trip.
- [x] Merged into the existing `/more/templates` page as a second
      "Packing templates" section (with a single "+ New packing
      template" action in the page header) rather than a separate More-
      hub card — the user asked for the two combined right after the
      initial build. Removed the standalone `/more/packing-templates`
      list route and its hub entry; updated the "Templates" card's
      description and the sub-pages' back-links accordingly.
- [x] Verified grants on both new tables immediately via
      `information_schema.role_table_grants`, applying the lesson from
      `DECISIONS.md` M9-02's `ai_usage_log` bug before writing any
      application code against them.
- [x] Manually verified live through the real UI (not just
      build/typecheck/lint/unit tests): created a template, added an
      item, applied it to a real trip's packing list, and confirmed the
      resulting `packing_items` row directly in the database. Test data
      cleaned up afterward.

### Verification

- `npm run typecheck`, `npm run lint`, `npm run format:check` — clean.
- `npm run test` — 73/73 unit tests pass (unchanged; no new automated
  tests added for this small addition, covered instead by the live
  manual verification above).
- `npm run build` — succeeds, same pre-existing chunk-size notice only.
- `get_advisors(type="security")` — same three pre-existing WARNs,
  nothing new from the new tables or their RLS policies.
