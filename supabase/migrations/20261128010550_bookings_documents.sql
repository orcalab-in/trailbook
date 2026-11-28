-- Milestone 5: bookings, documents, and the booking_id links deferred
-- from Milestones 3/4 (see DECISIONS.md M3-xx/M4-xx — itinerary_items
-- and expenses intentionally had no booking_id until bookings existed).
-- PROJECT_SPEC.md sections 7.10 (bookings) and 7.15 (documents).

-- =========================================================================
-- bookings
-- =========================================================================

create table public.bookings (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null,
  category text not null,
  provider text,
  reference_number text,
  status text not null default 'researching',
  start_at timestamptz,
  end_at timestamptz,
  timezone text,
  location_text text,
  cost numeric(12, 2),
  currency text,
  payment_status text,
  cancellation_deadline date,
  url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_category_allowed check (
    category in (
      'flight', 'train', 'bus', 'ferry', 'hotel', 'activity',
      'rental_vehicle', 'transfer', 'insurance', 'visa', 'other'
    )
  ),
  constraint bookings_status_allowed check (
    status in ('researching', 'reserved', 'confirmed', 'cancelled', 'refunded')
  ),
  constraint bookings_payment_status_allowed check (
    payment_status is null
    or payment_status in ('unpaid', 'partially_paid', 'paid', 'refunded')
  ),
  constraint bookings_cost_nonnegative check (cost is null or cost >= 0)
);

comment on table public.bookings is
  'Flights, stays, tickets and other reservations for a trip. '
  'PROJECT_SPEC.md 7.10. Never claim a booking is verified unless the '
  'user or a real integration verified it (spec 7.10) — this app has '
  'no such integration, so status is always user-entered.';

create index bookings_trip_id_idx on public.bookings (trip_id);
create index bookings_user_id_idx on public.bookings (user_id);
create index bookings_trip_id_start_at_idx on public.bookings (trip_id, start_at);

alter table public.bookings enable row level security;

create policy "bookings_select_own" on public.bookings
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "bookings_delete_own" on public.bookings
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "bookings_insert_own" on public.bookings
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
  );

create policy "bookings_update_own" on public.bookings
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
  );

create trigger bookings_set_updated_at
before update on public.bookings
for each row
execute procedure public.set_updated_at ();

grant select, insert, update, delete on public.bookings to authenticated, service_role;

-- =========================================================================
-- booking_id links deferred from itinerary_items (M3) and expenses (M4).
-- =========================================================================

alter table public.itinerary_items
  add column booking_id uuid references public.bookings (id) on delete set null;

create index itinerary_items_booking_id_idx on public.itinerary_items (booking_id);

drop policy "itinerary_items_insert_own" on public.itinerary_items;
create policy "itinerary_items_insert_own" on public.itinerary_items
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
    and (
      place_id is null
      or exists (
        select 1 from public.places p
        where p.id = place_id and p.user_id = (select auth.uid ())
      )
    )
    and (
      booking_id is null
      or exists (
        select 1 from public.bookings b
        where b.id = booking_id and b.user_id = (select auth.uid ())
      )
    )
  );

drop policy "itinerary_items_update_own" on public.itinerary_items;
create policy "itinerary_items_update_own" on public.itinerary_items
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
    and (
      place_id is null
      or exists (
        select 1 from public.places p
        where p.id = place_id and p.user_id = (select auth.uid ())
      )
    )
    and (
      booking_id is null
      or exists (
        select 1 from public.bookings b
        where b.id = booking_id and b.user_id = (select auth.uid ())
      )
    )
  );

alter table public.expenses
  add column booking_id uuid references public.bookings (id) on delete set null;

create index expenses_booking_id_idx on public.expenses (booking_id);

drop policy "expenses_insert_own" on public.expenses;
create policy "expenses_insert_own" on public.expenses
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
    and (
      place_id is null
      or exists (
        select 1 from public.places p
        where p.id = place_id and p.user_id = (select auth.uid ())
      )
    )
    and (
      booking_id is null
      or exists (
        select 1 from public.bookings b
        where b.id = booking_id and b.user_id = (select auth.uid ())
      )
    )
  );

drop policy "expenses_update_own" on public.expenses;
create policy "expenses_update_own" on public.expenses
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
    and (
      place_id is null
      or exists (
        select 1 from public.places p
        where p.id = place_id and p.user_id = (select auth.uid ())
      )
    )
    and (
      booking_id is null
      or exists (
        select 1 from public.bookings b
        where b.id = booking_id and b.user_id = (select auth.uid ())
      )
    )
  );

-- =========================================================================
-- documents — a general attachment vault: standalone (trip_id/booking_id
-- both null — e.g. a passport copy), trip-level, or booking-linked.
-- Immutable once uploaded (no updated_at/update policy — replacing a
-- document is delete + re-upload, matching section 8's schema exactly).
-- =========================================================================

create table public.documents (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete cascade,
  title text not null,
  category text not null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null,
  created_at timestamptz not null default now(),
  constraint documents_category_allowed check (
    category in (
      'passport', 'insurance', 'ticket', 'visa', 'receipt',
      'booking_pdf', 'emergency_details', 'other'
    )
  ),
  constraint documents_file_size_positive check (file_size > 0)
);

comment on table public.documents is
  'Private document vault (passports, insurance, tickets, visas, '
  'booking PDFs, emergency details). PROJECT_SPEC.md 7.15 — no public '
  'URLs; always accessed through short-lived signed URLs.';

create index documents_trip_id_idx on public.documents (trip_id);
create index documents_booking_id_idx on public.documents (booking_id);
create index documents_user_id_idx on public.documents (user_id);

alter table public.documents enable row level security;

create policy "documents_select_own" on public.documents
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "documents_delete_own" on public.documents
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "documents_insert_own" on public.documents
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and (
      trip_id is null
      or exists (
        select 1 from public.trips t
        where t.id = trip_id and t.user_id = (select auth.uid ())
      )
    )
    and (
      booking_id is null
      or exists (
        select 1 from public.bookings b
        where b.id = booking_id and b.user_id = (select auth.uid ())
      )
    )
  );

grant select, insert, delete on public.documents to authenticated, service_role;

-- =========================================================================
-- Storage: a private "documents" bucket, one object path segment per
-- user (<user_id>/<document_id>/<filename>), enforced by RLS on
-- storage.objects — plus a bucket-level size limit and MIME allowlist
-- (spec 7.15: "File size limits and validation").
-- =========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents', 'documents', false, 20971520,
  array[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'
  ]
);

create policy "documents_bucket_select_own" on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  );

create policy "documents_bucket_insert_own" on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  );

create policy "documents_bucket_delete_own" on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  );
