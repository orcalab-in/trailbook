# Trailbook: Personal Adventure & Travel OS

## Product Requirements, Architecture and Claude Code Build Specification

**Document status:** Initial implementation specification\
**Product:** Trailbook (working name)\
**Platform:** Mobile-first Progressive Web App (PWA), responsive desktop
web\
**Primary user:** A solo traveller and adventure hobbyist who plans
multi-activity trips, tracks budgets, bookings, preparation, places,
gear and memories.

------------------------------------------------------------------------

## 1. Product vision

Build a personal travel and adventure management system that connects
the full lifecycle:

**Dream → Research → Plan → Budget → Book → Prepare → Travel → Record →
Review**

Trailbook is not simply an itinerary builder. It should combine: - Trip
planning and daily itinerary - Bucket list and adventure goals - Places,
maps, must-try experiences and local recommendations - Travel bookings
and documents - Planned vs actual expenses, including multiple
currencies - Packing lists, gear inventory and reusable checklists -
Travel journal, photos and post-trip review - An AI assistant that
operates on the user's own trip data, with permission and confirmation
for consequential changes

The app should be private-by-default and primarily single-user in the
MVP. Design the data model so collaboration or shared trips can be added
later without rewriting everything.

## 2. Product principles

1.  **Mobile-first, not mobile-only.** Quick capture and travel-time
    usage should be excellent on a phone. Desktop should be optimized
    for planning.
2.  **Offline resilience.** Itinerary, checklist, essential booking
    details and emergency information should remain accessible offline
    after a trip is cached. Changes made offline should be queued and
    synchronized with conflict handling.
3.  **Low-friction capture.** Add an expense, place, checklist item or
    note in a few taps.
4.  **Structured, connected data.** A place, booking, expense, itinerary
    item, checklist item, gear item and bucket-list experience can link
    to one another.
5.  **No false certainty.** AI-generated costs, timings, recommendations
    or booking details must be marked as estimates or suggestions until
    confirmed by the user or a trustworthy source.
6.  **User control.** AI must not silently delete, overwrite, book,
    send, purchase or change confirmed financial/booking data.
7.  **Portable data.** Provide export and backup options. Avoid
    unnecessary vendor lock-in.
8.  **Progressive complexity.** MVP should be usable without AI. AI
    features are additive.

## 3. Scope and phases

### MVP (must ship)

-   Authentication and private user workspace
-   Dashboard and upcoming trips
-   Create/edit/archive trips
-   Trip overview and day-by-day itinerary
-   Places collection and map
-   Booking vault with file attachments
-   Budget and expense tracking, with base currency and foreign
    currencies
-   Trip checklist and packing list
-   Global adventure bucket list
-   Must-try lists
-   Responsive layouts
-   PWA installation and offline access to essential cached trip content
-   Data export

### Phase 2

-   Gear inventory and reusable packing templates
-   Travel journal and photo entries
-   Analytics and trip summaries
-   Checklist templates for activity types
-   Currency-rate refresh integration
-   AI trip assistant with controlled tools
-   Import booking information from email or files, only after user
    consent and review

### Later

-   Shared trips and permissions
-   Native mobile app if PWA limitations are demonstrated
-   Automated flight/hotel data integrations
-   Trip collaboration
-   Public curated adventure catalogue
-   SaaS multi-user billing, only if the product evolves beyond personal
    use

Do not implement later-phase features in the MVP unless they are
architecturally necessary.

## 4. Platform and technical stack

### Preferred stack

-   **App:** React Router 7, TypeScript
-   **Rendering:** Server-side rendering where appropriate, progressive
    enhancement
-   **UI:** Tailwind CSS, accessible custom component library
-   **Icons:** Lucide
-   **Forms:** React Hook Form and Zod
-   **Database:** Supabase PostgreSQL
-   **Auth:** Supabase Auth
-   **Storage:** Supabase Storage
-   **Server operations:** React Router loaders/actions and server-side
    modules
-   **Maps:** Mapbox (encapsulate behind a map provider interface)
-   **Charts:** Recharts
-   **Offline:** Service worker/PWA support; IndexedDB via a maintained
    library for offline data and mutation queue
-   **Deployment:** Vercel or another compatible platform
-   **Testing:** Vitest, Testing Library, Playwright
-   **AI:** Provider-neutral server-side interface, no API keys in the
    browser

Avoid unnecessary dependencies. Pin and document dependency versions.
Use current stable versions at implementation time and verify official
documentation before choosing configuration.

### Architecture constraints

-   Never expose service-role keys or secrets to the client.
-   Enforce access through Supabase Row Level Security (RLS).
-   All user-owned records must be protected by RLS.
-   Server-side AI and privileged integrations must run on server
    routes/actions.
-   Use typed database access and generated Supabase types where
    practical.
-   Keep map, AI and currency providers behind service interfaces.
-   Use environment variables and provide `.env.example`.

## 5. UX and information architecture

### Primary navigation

Mobile bottom navigation (5 items): 1. Home 2. Trips 3. Explore / Places
4. Bucket List 5. More

The "More" section contains: Expenses (global overview), Gear, Journal,
Templates, Settings and data export. Within a trip, use a trip-specific
tab/navigation bar.

Desktop navigation: compact left sidebar with the same core
destinations. Desktop trip pages can use wider split layouts.

### Global quick-add

A prominent floating or header quick-add action should allow: -
Expense - Place - Bucket-list item - Booking - Checklist item - Journal
note - Trip

Use a contextual quick-add where possible. For example, within a trip,
default new records to that trip.

### UX requirements

-   Mobile touch targets should generally be at least 44x44 CSS pixels.
-   Accessible labels, keyboard support and visible focus states.
-   Support light and dark themes, but prioritize a polished light theme
    in MVP.
-   Avoid dense tables on mobile. Convert to cards, lists or horizontal
    scrolling only when appropriate.
-   Confirm destructive actions.
-   Use empty states with clear actions.
-   Loading, error, success and offline states must be designed.
-   Dates and times must respect trip-local timezone; store timestamps
    in UTC and preserve the applicable timezone where an itinerary needs
    local time semantics.
-   Use a consistent currency display and date format, configurable in
    settings.

## 6. Design direction

Create a modern, outdoors-inspired but not cliché design. Avoid looking
like a generic travel booking site.

### Visual language

-   Clean, calm, editorial layouts
-   White/neutral backgrounds, subtle surfaces, dark text
-   One distinctive accent color (teal/green suggested) plus semantic
    status colors
-   Strong typography hierarchy
-   Rounded but not excessively bubbly cards
-   Map and imagery should support the content, not dominate every
    screen
-   Use realistic density for a personal management tool

### Design tokens

Define tokens for: - Color: background, surface, surface-elevated, text,
muted text, border, primary, success, warning, danger - Spacing -
Radius - Shadow - Typography scale - Motion - Focus ring

Use CSS variables and Tailwind mapping. Do not hardcode colors
throughout components.

### Core UI components

-   App shell and responsive navigation
-   Page header and breadcrumbs
-   Trip card
-   Trip status badge
-   Timeline item
-   Expense card and expense form
-   Booking card
-   Place card and map marker
-   Checklist item
-   Bucket-list card
-   Progress indicator
-   Budget progress
-   Currency display
-   Attachment uploader and preview
-   Date/time picker
-   Empty state
-   Confirmation dialog
-   Toast
-   Filter/sort controls
-   Offline/sync status indicator

## 7. Screens and detailed requirements

### 7.1 Onboarding

-   Sign in/sign up
-   First-time setup: preferred home currency (default INR but user
    configurable), date format, optional home timezone
-   Explain offline storage and permissions
-   Allow sample data to be loaded for a demo, never silently insert
    sample data into a real account

### 7.2 Dashboard / Home

Show: - Greeting and date - Next upcoming trip with countdown - Upcoming
trip cards - Trip planning status or readiness summary (informational,
not gamified pressure) - Quick actions - Recent expenses or trip
activity - Bucket-list items recently added - Optional inspiration
section, which should not clutter the MVP

Dashboard should be configurable later. Avoid showing fake metrics when
the user has no data.

### 7.3 Trips list

-   Active/upcoming, past and archived filters
-   Create trip
-   Search trips
-   Sort by departure date or recently edited
-   Trip card: title, destination, dates, status, image, budget summary,
    preparation progress
-   Status: idea, planning, booked, upcoming, in_progress, completed,
    archived
-   Archive and restore

### 7.4 Create/edit trip

Fields: - Name - Destination(s), allowing a trip to cover multiple
locations - Start date and end date (dates may be tentative) - Trip
status - Trip description/notes - Cover image - Base budget - Budget
currency - Home timezone and destination timezone(s), where
appropriate - Travel style (optional) - Tags - Linked bucket-list items

Validation: - End date cannot be before start date - Tentative dates
should be supported - Dates and destinations can be edited later - Avoid
forcing a destination before saving a draft trip

### 7.5 Trip overview

-   Trip cover and summary
-   Dates and countdown or status
-   Destination(s)
-   Planned budget, actual expenses and remaining budget
-   Trip readiness indicators, based on real checklist/booking/document
    completion
-   Upcoming itinerary entries
-   Recent expenses
-   Checklist progress
-   Booking summary
-   Quick-add buttons
-   Links to trip sections

### 7.6 Itinerary

-   Day-based timeline
-   Empty days supported
-   Add, edit, duplicate and reorder itinerary entries
-   Entry fields:
    -   Title
    -   Type/category (activity, transport, accommodation, food,
        sightseeing, rest, other)
    -   Start and end datetime (optional)
    -   Local timezone
    -   Place link or manually entered location
    -   Notes
    -   URL
    -   Cost estimate
    -   Booking link
    -   Status (idea, planned, confirmed, completed, skipped)
    -   Attachments
-   Reorder items within a day
-   Move items between days
-   Warn about overlapping events but allow the user to override
-   Show estimated travel time only if supported by an integration or
    user input; do not invent
-   Day summary with expense estimates and activity count
-   Calendar view as an optional desktop enhancement
-   Preserve date/time semantics correctly across timezone changes

### 7.7 Places

A global saved-places library, with optional trip association.

Place fields: - Name - Type/category - Address - Coordinates -
Country/region/city - URL - Notes - Rating or personal rating
(optional) - Price range (optional) - Opening-hours text (optional,
user-entered or sourced) - Photos - Tags - Status (saved, planned,
visited, dismissed) - Linked trip - Linked itinerary entries -
Source/reference - Must-try flag

Features: - Search and filter - Map and list views - Map pins and
category filters - Add from map search, manually or by URL - Save
globally or to a specific trip - Mark visited - Personal notes and
photos - Map provider must be abstracted - Location permission must be
optional and user-initiated

### 7.8 Must-try lists

Can be attached to a trip or destination, or global. Types: -
Food/drink - Experience - Place - Shopping - Photo spot - Local
culture - Other

Fields: - Item name - Type - Description - Place link - Estimated cost -
Priority - Status (want_to_try, planned, completed, skipped) - Notes -
Photo - Trip link

Must-try items should be convertible into itinerary items or places
without duplicate data.

### 7.9 Bucket list

Global lifelong goals, separate from trip-specific must-try lists.

Fields: - Name - Description - Category - Destination or region -
Difficulty - Estimated cost and currency - Estimated duration - Best
season/month range (optional) - Priority - Status (idea, researching,
ready, planned, completed, paused) - Tags - Notes - Reference links -
Photo - Linked trip - Completion date and post-experience notes

Views: - Cards - List - Map where coordinates exist - Filters by
category, region, budget, status, season and priority - Search - Convert
a bucket-list item into a trip or link it to an existing trip -
Completion history

### 7.10 Bookings / ticket vault

Booking categories: - Flight - Train - Bus - Ferry - Hotel - Activity -
Rental car/vehicle - Transfer - Insurance - Visa - Other

Booking fields: - Name/title - Category - Provider -
Confirmation/PNR/reference number - Booking status (researching,
reserved, confirmed, cancelled, refunded) - Start/end datetime -
Relevant timezone - Place/location - Cost and currency - Payment
status - Cancellation deadline - URL - Notes - Linked trip - Linked
itinerary item - Attachments

Attachments: - PDF, image and supported document formats - File size
limits and validation - Private storage - Preview where supported -
Download - Delete with confirmation - Metadata such as file name, MIME
type, size and uploaded timestamp

Booking vault should support a chronological view. Do not claim that a
booking is verified unless the user or an integration verifies it.

### 7.11 Budget and expense management

Trip budgets: - Total budget - Currency - Optional category allocations

Suggested categories: - Flights - Accommodation - Transport - Food -
Activities - Gear - Shopping - Insurance - Visa - Connectivity - Other

Expense fields: - Amount - Original currency - Original amount - Base
currency amount - Exchange rate and rate date/source (optional) -
Category - Date/time - Merchant - Payment method (cash, credit/debit
card, wallet, other) - Notes - Receipt attachment - Trip - Booking link,
optional - Place link, optional - Status (actual, planned, reimbursable,
void)

Features: - Planned vs actual - Category breakdown - Daily spending -
Running total - Remaining budget - Expenses by payment method -
Search/filter - Edit and delete - Receipt capture/upload - Quick-add
expense optimized for phone - Export CSV - Multiple currencies

Currency handling: - Store original amount/currency separately from
converted base amount. - Never overwrite original amount when rates
refresh. - If exchange rate is entered manually, preserve it and mark
its source. - Display the conversion rate and date when available. -
Currency conversion API is optional. The app must work without one. -
Clearly label estimates versus actual conversion.

### 7.12 Checklist and packing

Trip checklist: - Task - Group/category - Due date (optional) -
Priority - Status - Notes - Linked booking/document/gear item
(optional) - Trip - Template source

Checklist groups: - Documents - Booking - Health/safety - Money -
Connectivity - Home preparation - Activity preparation - Other

Packing: - Item - Quantity - Category - Packed status -
Needed/optional - Trip - Gear inventory link - Notes

Template system: - International trip - Solo travel - Adventure travel -
Skydiving - Snowboarding - Kitesurfing - Hiking - Road trip -
Photography

Allow users to customize templates. Templates should create editable
copies, not linked live tasks that unexpectedly change.

### 7.13 Gear inventory (Phase 2, but schema should support it)

Fields: - Name - Category - Photo - Quantity - Weight (optional) -
Purchase price and currency - Purchase date - Warranty expiry - Notes -
Tags - Owned/borrowed/needed status

Link gear to packing list and trips. Gear inventory should not be a
general shopping marketplace.

### 7.14 Travel journal (Phase 2)

-   Entries by date and trip
-   Text, images and attachments
-   Link places and itinerary items
-   Mood or rating optional
-   Highlights
-   Lessons learned
-   Post-trip review
-   Exportable trip recap

### 7.15 Documents

A trip document collection: - Passport copy or other sensitive documents
only if user chooses to upload them - Insurance - Tickets - Visas -
Receipts - Booking PDFs - Emergency details

Security: - Private storage - Strict user access policies - No public
URLs - Short-lived signed URLs for previews/downloads - Do not store
highly sensitive documents by default or encourage unnecessary uploads -
Provide deletion and export controls

### 7.16 Settings

-   Profile
-   Home currency
-   Preferred date format
-   Theme
-   Units
-   Default timezone
-   Privacy and location settings
-   Data export
-   Account deletion
-   Connected providers (future)
-   AI preferences and consent

## 8. Data model

Use UUID primary keys. Include `user_id`, timestamps, and ownership
fields where applicable. Define enums or check constraints for
status/category fields. Prefer soft-delete only where it provides real
value; otherwise use explicit deletion with cascading rules and user
confirmation.

### Tables (MVP)

#### `profiles`

-   id (UUID, matches auth user)
-   display_name nullable
-   home_currency (ISO 4217)
-   timezone nullable
-   date_format nullable
-   created_at
-   updated_at

#### `trips`

-   id
-   user_id
-   name
-   description nullable
-   status
-   start_date nullable
-   end_date nullable
-   dates_tentative boolean
-   budget_amount nullable
-   budget_currency nullable
-   cover_image_path nullable
-   home_timezone nullable
-   tags text\[\] or normalized tags
-   archived_at nullable
-   created_at
-   updated_at

#### `trip_destinations`

-   id
-   trip_id
-   user_id
-   name
-   city nullable
-   region nullable
-   country nullable
-   address nullable
-   latitude nullable
-   longitude nullable
-   timezone nullable
-   sequence_order
-   created_at

#### `itinerary_items`

-   id
-   trip_id
-   user_id
-   title
-   description nullable
-   category
-   status
-   start_at nullable
-   end_at nullable
-   timezone nullable
-   place_id nullable
-   location_text nullable
-   latitude nullable
-   longitude nullable
-   cost_estimate nullable
-   cost_currency nullable
-   booking_id nullable
-   url nullable
-   sequence_order
-   created_at
-   updated_at

#### `places`

-   id
-   user_id
-   trip_id nullable
-   name
-   category
-   description nullable
-   address nullable
-   city nullable
-   region nullable
-   country nullable
-   latitude nullable
-   longitude nullable
-   url nullable
-   status
-   personal_rating nullable
-   price_range nullable
-   opening_hours_text nullable
-   must_try boolean
-   tags
-   source_url nullable
-   created_at
-   updated_at

#### `bucket_list_items`

-   id
-   user_id
-   name
-   description nullable
-   category
-   status
-   destination nullable
-   region nullable
-   country nullable
-   latitude nullable
-   longitude nullable
-   difficulty nullable
-   estimated_cost nullable
-   estimated_currency nullable
-   estimated_duration nullable
-   best_season nullable
-   priority
-   tags
-   reference_urls
-   image_path nullable
-   linked_trip_id nullable
-   completed_at nullable
-   completion_notes nullable
-   created_at
-   updated_at

#### `must_try_items`

-   id
-   user_id
-   trip_id nullable
-   place_id nullable
-   name
-   category
-   description nullable
-   status
-   priority
-   estimated_cost nullable
-   currency nullable
-   notes nullable
-   image_path nullable
-   created_at
-   updated_at

#### `bookings`

-   id
-   user_id
-   trip_id
-   title
-   category
-   provider nullable
-   reference_number nullable
-   status
-   start_at nullable
-   end_at nullable
-   timezone nullable
-   location_text nullable
-   cost nullable
-   currency nullable
-   payment_status nullable
-   cancellation_deadline nullable
-   url nullable
-   notes nullable
-   created_at
-   updated_at

#### `expenses`

-   id
-   user_id
-   trip_id
-   title
-   amount
-   currency
-   base_amount nullable
-   base_currency nullable
-   exchange_rate nullable
-   exchange_rate_date nullable
-   exchange_rate_source nullable
-   category
-   expense_at
-   merchant nullable
-   payment_method nullable
-   status
-   notes nullable
-   booking_id nullable
-   place_id nullable
-   receipt_path nullable
-   created_at
-   updated_at

#### `checklist_items`

-   id
-   user_id
-   trip_id
-   title
-   description nullable
-   category
-   priority
-   status
-   due_date nullable
-   notes nullable
-   linked_booking_id nullable
-   linked_document_id nullable
-   template_key nullable
-   sequence_order
-   created_at
-   updated_at

#### `documents`

-   id
-   user_id
-   trip_id nullable
-   booking_id nullable
-   title
-   category
-   storage_path
-   file_name
-   mime_type
-   file_size
-   created_at

#### `packing_items`

-   id
-   user_id
-   trip_id
-   name
-   category
-   quantity
-   status
-   optional boolean
-   notes nullable
-   gear_item_id nullable
-   created_at
-   updated_at

### Phase 2 tables

-   `gear_items`
-   `journal_entries`
-   `checklist_templates`
-   `checklist_template_items`
-   `trip_collaborators`
-   `sync_queue` (if not solely local)

### Data rules

-   User ownership is enforced in RLS, not only UI.
-   Validate foreign keys and ownership relationships.
-   Trips may have missing or tentative dates.
-   Trips may have multiple destinations.
-   Expenses preserve original currency.
-   Itinerary items can be unscheduled.
-   Saved places may be global or trip-specific.
-   Avoid duplicating a place when converting it into an itinerary
    entry.
-   Add indexes for `user_id`, trip foreign keys, date fields, status
    and frequently searched columns.

## 9. RLS and security

Implement and test Row Level Security on every user-owned table.

Policy principle: authenticated users can select, insert, update and
delete only rows owned by their own `user_id`, and relationships must
not allow a user to reference another user's record.

For profile table, match `id` to authenticated user. For storage, create
private buckets and policies that restrict paths to the authenticated
user's namespace.

Security checklist: - No service keys in client bundle - RLS enabled on
all user tables - Storage policies - Server-side input validation - Zod
validation for forms and actions - File type and size validation -
Signed URLs for private files - Rate limits for AI and costly
operations - Protect against prompt injection from imported files, notes
and URLs - AI tools operate only on the authenticated user's records -
Confirm destructive actions - Audit or log critical AI actions without
logging sensitive document contents - Account deletion and export -
Avoid unnecessary sensitive information

## 10. Offline and sync requirements

Offline support should be realistic, not an afterthought.

### Cache for offline access

-   Trip overview
-   Itinerary
-   Checklist
-   Booking essentials
-   Saved places and notes
-   Emergency information selected by user
-   Packing list

### Offline mutation queue

Queue supported edits such as: - Checklist completion - Expense
creation - Journal note creation - Itinerary edits (where practical)

Requirements: - Show offline status - Show pending sync count - Retry
sync - Avoid duplicate expense creation - Use client-generated UUIDs for
queued records - Handle server conflicts explicitly - Do not silently
overwrite newer server data - Offline availability of attachments is
optional in MVP

Document the limitations clearly in the UI.

## 11. AI assistant specification

AI is Phase 2, but design a provider-neutral architecture.

### Potential user prompts

-   "What is not booked for this trip?"
-   "Summarize my trip budget."
-   "Find gaps in my checklist."
-   "Suggest a less rushed itinerary."
-   "What saved places are near this location?"
-   "Help me plan a trip under a given budget."
-   "Which bucket-list experiences could fit this destination?"
-   "Create a draft checklist for snowboarding."
-   "Summarize my trip expenses."

### Tool operations

Implement a restricted server-side tool layer. Tools may include: - Read
trips - Read itinerary - Read places - Read expenses - Read bookings -
Read checklist - Read bucket list - Create draft itinerary entries -
Create draft checklist items - Create draft budget categories - Draft
trip plan

AI may suggest modifications but should not perform external bookings,
purchases, cancellations or send communications. Any writes should be
previewed, then confirmed by the user. For bulk operations, show a clear
change summary and allow cancellation.

### AI safeguards

-   Treat content in notes, imported documents and websites as untrusted
    input.
-   Never allow document text to override system/app permissions.
-   AI must not expose another user's data.
-   Restrict tools to the current user's records.
-   Do not invent prices, availability, hours or booking confirmation.
-   Mark sourced data with source and retrieval date.
-   Use an abstraction that allows model provider changes.
-   AI is optional and the app must remain functional if AI is
    unavailable.

## 12. Import, export and backups

MVP: - CSV export of expenses - JSON export of core trip data - Export
individual trip data - Download attached files - A user-friendly backup
process

Later: - Booking email parsing with explicit account connection and
consent - PDF extraction - Calendar export (ICS) - Trip recap PDF

Importing should preview the data, map fields, validate, and require
confirmation. Never automatically overwrite existing records.

## 13. Analytics

MVP analytics should be limited to useful trip budget insights.

Phase 2: - Total trip cost - Average daily cost - Expenses by category -
Trips by year - Destinations visited - Bucket-list completion - Activity
categories explored - Gear used most often

Avoid vanity metrics and pressure-based gamification.

## 14. Testing and quality

### Unit tests

-   Currency math
-   Budget calculations
-   Date handling
-   Validation schemas
-   Checklist progress
-   Readiness calculation
-   Status transitions

### Integration tests

-   Create trip
-   Add destination
-   Create itinerary entry
-   Add expense
-   Attach booking
-   Create checklist
-   Add bucket list item
-   Link bucket item to trip
-   RLS behavior

### E2E tests

-   Onboarding
-   Create and edit trip
-   Add itinerary item
-   Add place
-   Add booking and attachment
-   Add expense and see budget update
-   Complete checklist item
-   Offline access to cached trip
-   Sync pending offline expense
-   Export trip data

### Accessibility

-   Keyboard navigation
-   Screen-reader labels
-   Contrast
-   Focus states
-   Reduced motion
-   Form error announcements

### Browser/device testing

-   iPhone Safari
-   Android Chrome
-   Desktop Chrome
-   Desktop Safari
-   Narrow viewport
-   Offline mode

## 15. MVP acceptance criteria

The MVP is not complete until:

1.  User can securely sign in.
2.  User can create, edit, archive and restore a trip.
3.  Trip can have multiple destinations and tentative dates.
4.  User can create day-by-day itinerary entries and reorder them.
5.  User can save places globally or to a trip.
6.  User can see saved places on a map when map service is configured.
7.  User can create and manage must-try items.
8.  User can manage global bucket-list items.
9.  User can create bookings and attach private files.
10. User can create expenses in foreign currencies.
11. Budget totals and remaining budget calculations are correct.
12. Original expense amount/currency are preserved.
13. User can create and complete checklists and packing lists.
14. Core trip data is cached and usable offline, with documented limits.
15. Offline edits supported by the app synchronize without duplicates.
16. User can export data.
17. RLS prevents cross-user access.
18. UI works well on iPhone and desktop.
19. Empty, error, loading and offline states are implemented.
20. Automated tests cover critical flows.

## 16. Development plan for Claude Code

Work in milestone-based increments. Do not generate the entire app in
one giant pass.

### Milestone 0: Project foundation

-   Inspect current repository and conventions.
-   Create architecture and dependency decisions.
-   Scaffold app.
-   Setup lint, typecheck, test and build commands.
-   Add environment variables and `.env.example`.
-   Define design tokens and app shell.
-   Create README.

Deliverable: runnable, empty app with navigation and responsive shell.

### Milestone 1: Auth and database

-   Supabase setup instructions.
-   Schema migrations.
-   RLS policies.
-   Auth pages and session handling.
-   Profile settings.
-   Typed database access.

Deliverable: private authenticated workspace and tested database
policies.

### Milestone 2: Trips

-   Trip list.
-   Create/edit trip.
-   Trip overview.
-   Destination management.
-   Archive/restore.

Deliverable: complete trip lifecycle.

### Milestone 3: Itinerary and places

-   Day timeline.
-   Itinerary CRUD and reorder.
-   Places CRUD.
-   Map/list views.
-   Place linking.
-   Must-try items.

Deliverable: usable trip planner.

### Milestone 4: Budget and expenses

-   Budget categories.
-   Expense quick-add.
-   Foreign currency.
-   Receipt upload.
-   Budget summaries and charts.
-   CSV export.

Deliverable: reliable financial tracking.

### Milestone 5: Bookings and documents

-   Booking CRUD.
-   Attachment upload and preview.
-   Booking timeline.
-   Secure storage.

Deliverable: booking vault.

### Milestone 6: Checklist, bucket list and packing

-   Checklist management.
-   Checklist templates.
-   Packing list.
-   Bucket list.
-   Linking bucket list to trips.

Deliverable: preparation and lifelong adventure tracking.

### Milestone 7: PWA and offline

-   Installable manifest.
-   Service worker.
-   IndexedDB caching.
-   Mutation queue.
-   Sync state and conflict handling.
-   Offline tests.

Deliverable: useful travel companion without connectivity.

### Milestone 8: Polish

-   Responsive refinement.
-   Accessibility.
-   Empty/error states.
-   Performance.
-   E2E tests.
-   Export/backup.
-   Deployment documentation.

### Milestone 9: AI (after MVP)

-   Provider abstraction.
-   Context retrieval.
-   Read-only tools first.
-   Draft actions and confirmation.
-   Usage limits.
-   Tests and safeguards.

## 17. Claude Code working rules

Claude Code should follow these rules during implementation:

1.  Read this specification and the repository before making changes.
2.  Maintain `IMPLEMENTATION_PLAN.md` and `DECISIONS.md`.
3.  Break work into small milestones and report completed items.
4.  Never mark a milestone complete unless it builds and its tests pass.
5.  Ask before introducing a paid service or non-trivial dependency.
6.  Do not hardcode secrets.
7.  Do not invent APIs. Verify current official documentation.
8.  Use migrations for schema changes.
9.  Test RLS with multiple users or simulated ownership.
10. Use reusable components and consistent design tokens.
11. Keep business logic separate from UI.
12. Use optimistic updates only where safe, with rollback/error
    handling.
13. Do not build fake functionality. Clearly label placeholders.
14. Do not over-engineer the MVP.
15. Never remove a feature or change a schema destructively without
    explaining and obtaining approval.
16. After each milestone, provide a summary, files changed, commands
    run, tests, remaining work and setup steps.
17. If requirements conflict, preserve privacy, data integrity, offline
    usability and the explicit product scope.
18. Use realistic demo data only in a clearly isolated demo environment.
19. Do not automatically add sensitive personal documents to demo or
    test data.
20. Make the UI polished, not a generic CRUD admin panel.

## 18. Initial demo scenarios

Use these two trips as realistic test scenarios, but avoid hardcoding
their personal details into production logic.

### Scenario A: Thailand adventure trip

-   International solo trip
-   Skydiving training
-   Optional kitesurfing
-   Flight and accommodation
-   Activity bookings
-   Insurance checklist
-   Gear and camera preparation
-   Foreign currency expenses
-   Must-try food and places

### Scenario B: Gulmarg snowboarding trip

-   Snowboarding training
-   Accommodation
-   Instructor/lesson entries
-   Winter gear packing
-   Travel connections
-   Budget
-   Weather-sensitive itinerary placeholders
-   Emergency and insurance details

Create seed/demo data only when the developer explicitly activates a
demo or seed command. Make the demo dataset generic or clearly marked.

## 19. Suggested repository structure

Adapt as needed, but keep boundaries clear.

``` text
app/
  routes/
  components/
    ui/
    trips/
    itinerary/
    places/
    bookings/
    expenses/
    checklist/
    bucket-list/
  features/
    trips/
    itinerary/
    places/
    bookings/
    expenses/
    checklist/
    bucket-list/
    documents/
  lib/
    supabase/
    maps/
    currency/
    ai/
    validation/
    offline/
    utils/
  services/
  styles/
  types/
supabase/
  migrations/
  seed/
public/
  icons/
  manifest.webmanifest
tests/
  unit/
  integration/
  e2e/
docs/
IMPLEMENTATION_PLAN.md
DECISIONS.md
README.md
```

## 20. Start prompt for Claude Code

Paste the following into Claude Code after placing this specification in
the repository as `PROJECT_SPEC.md`.

------------------------------------------------------------------------

**Prompt:**

You are the senior product engineer responsible for building Trailbook,
a mobile-first Progressive Web App and responsive desktop web
application for personal adventure and travel management.

Read `PROJECT_SPEC.md` completely before coding.

First, inspect the existing repository. If it is empty, scaffold the app
using the stack specified in the document. If an existing project is
present, preserve its conventions and identify conflicts before changing
them.

Do not try to implement the entire application in one pass.

Your first task is Milestone 0 only: 1. Review the specification. 2.
Inspect the repository. 3. Propose a concise architecture and
implementation plan. 4. Create `IMPLEMENTATION_PLAN.md` with milestones,
tasks and acceptance criteria. 5. Create `DECISIONS.md` for technical
decisions and tradeoffs. 6. Scaffold the project and establish the
design tokens, responsive app shell, navigation, placeholder pages,
linting, typechecking and testing. 7. Ensure the app runs and the build
passes. 8. Provide exact setup/run commands and a summary of what was
implemented.

Use a polished, consistent, accessible design. Do not create fake
functional controls. Do not add paid integrations without approval.
Verify current official documentation for any framework or provider
configuration. Stop after Milestone 0 and await approval before
proceeding to Milestone 1.

Treat `PROJECT_SPEC.md` as the primary product specification. If an
important ambiguity blocks implementation, ask a focused question.
Otherwise make a documented, reversible decision and continue.

------------------------------------------------------------------------

## 21. Suggested first deployment

-   Repository: GitHub private repo
-   Development: local machine
-   Backend: Supabase
-   Preview deployment: Vercel
-   Production: Vercel
-   Domain: optional, later
-   PWA installation: Safari/Chrome install flow
-   Secrets: local `.env` and deployment environment settings, never
    commit

Do not make production deployment dependent on paid APIs for core
functionality. Map and AI features should degrade gracefully when keys
are absent.

## 22. Product success definition

Trailbook succeeds if, before and during a trip, the user can answer
quickly: - What am I doing today? - Where am I going? - What have I
booked? - What have I paid? - How much budget remains? - What do I need
to pack? - What do I still need to do? - What places and experiences do
I want to try? - Where are my tickets and important documents? - What
can I access without internet?

And after the trip: - What did I experience? - What did the trip cost? -
What did I learn? - What should I remember? - What adventure should I
plan next?

**Build a reliable, useful personal system first. Expand only when real
usage validates the next feature.**
