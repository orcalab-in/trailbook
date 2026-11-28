-- Milestone 3: places, itinerary_items, must_try_items.
-- See PROJECT_SPEC.md section 8 (data model) and 7.6-7.8 (requirements).

-- =========================================================================
-- places: a global saved-places library, optionally scoped to a trip.
-- =========================================================================

create table public.places (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete cascade,
  name text not null,
  category text not null default 'other',
  description text,
  address text,
  city text,
  region text,
  country text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  url text,
  status text not null default 'saved',
  personal_rating smallint,
  price_range smallint,
  opening_hours_text text,
  must_try boolean not null default false,
  tags text[] not null default '{}',
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint places_category_allowed check (
    category in (
      'activity', 'transport', 'accommodation', 'food', 'sightseeing',
      'rest', 'shopping', 'nature', 'nightlife', 'other'
    )
  ),
  constraint places_status_allowed check (
    status in ('saved', 'planned', 'visited', 'dismissed')
  ),
  constraint places_latitude_range check (
    latitude is null or (latitude >= -90 and latitude <= 90)
  ),
  constraint places_longitude_range check (
    longitude is null or (longitude >= -180 and longitude <= 180)
  ),
  constraint places_personal_rating_range check (
    personal_rating is null or (personal_rating >= 1 and personal_rating <= 5)
  ),
  constraint places_price_range_allowed check (
    price_range is null or (price_range >= 1 and price_range <= 4)
  )
);

comment on table public.places is
  'A global saved-places library; trip_id is optional (null = global). PROJECT_SPEC.md 7.7.';

create index places_user_id_idx on public.places (user_id);
create index places_trip_id_idx on public.places (trip_id);
create index places_user_id_status_idx on public.places (user_id, status);

alter table public.places enable row level security;

create policy "places_select_own" on public.places
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "places_insert_own" on public.places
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
  );

create policy "places_update_own" on public.places
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
  with check (
    (select auth.uid ()) = user_id
    and (
      trip_id is null
      or exists (
        select 1 from public.trips t
        where t.id = trip_id and t.user_id = (select auth.uid ())
      )
    )
  );

create policy "places_delete_own" on public.places
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create trigger places_set_updated_at
before update on public.places
for each row
execute procedure public.set_updated_at ();

-- =========================================================================
-- itinerary_items: day-based timeline entries for a trip.
-- =========================================================================

create table public.itinerary_items (
  id uuid primary key default extensions.gen_random_uuid (),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'activity',
  status text not null default 'idea',
  -- The calendar day this item belongs to, independent of start_at/end_at
  -- (which carry time-of-day when known). Nullable so a genuinely
  -- unscheduled item (no day assigned yet) has somewhere to live — see
  -- DECISIONS.md M3-01 for why this isn't in PROJECT_SPEC.md's schema
  -- sketch but is required by its own prose (day-based timeline with
  -- empty days, move-between-days, and unscheduled items, all at once).
  day_date date,
  start_at timestamptz,
  end_at timestamptz,
  timezone text,
  place_id uuid references public.places (id) on delete set null,
  location_text text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  cost_estimate numeric(12, 2),
  cost_currency text,
  url text,
  sequence_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint itinerary_items_category_allowed check (
    category in (
      'activity', 'transport', 'accommodation', 'food', 'sightseeing',
      'rest', 'shopping', 'nature', 'nightlife', 'other'
    )
  ),
  constraint itinerary_items_status_allowed check (
    status in ('idea', 'planned', 'confirmed', 'completed', 'skipped')
  ),
  constraint itinerary_items_end_after_start check (
    end_at is null or start_at is null or end_at >= start_at
  ),
  constraint itinerary_items_latitude_range check (
    latitude is null or (latitude >= -90 and latitude <= 90)
  ),
  constraint itinerary_items_longitude_range check (
    longitude is null or (longitude >= -180 and longitude <= 180)
  ),
  constraint itinerary_items_cost_estimate_nonnegative check (
    cost_estimate is null or cost_estimate >= 0
  )
);

comment on table public.itinerary_items is
  'Day-based itinerary entries for a trip. PROJECT_SPEC.md 7.6. booking_id '
  'is intentionally absent until Milestone 5 introduces bookings.';

create index itinerary_items_trip_id_idx on public.itinerary_items (trip_id);
create index itinerary_items_user_id_idx on public.itinerary_items (user_id);
create index itinerary_items_trip_id_day_date_idx
  on public.itinerary_items (trip_id, day_date);
create index itinerary_items_place_id_idx on public.itinerary_items (place_id);

alter table public.itinerary_items enable row level security;

create policy "itinerary_items_select_own" on public.itinerary_items
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "itinerary_items_delete_own" on public.itinerary_items
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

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
  );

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
  );

create trigger itinerary_items_set_updated_at
before update on public.itinerary_items
for each row
execute procedure public.set_updated_at ();

-- =========================================================================
-- must_try_items: can be global, trip-scoped, and/or linked to a place.
-- =========================================================================

create table public.must_try_items (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete cascade,
  place_id uuid references public.places (id) on delete set null,
  name text not null,
  category text not null default 'other',
  description text,
  status text not null default 'want_to_try',
  priority smallint not null default 2,
  estimated_cost numeric(12, 2),
  currency text,
  notes text,
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint must_try_items_category_allowed check (
    category in (
      'food_drink', 'experience', 'place', 'shopping', 'photo_spot',
      'local_culture', 'other'
    )
  ),
  constraint must_try_items_status_allowed check (
    status in ('want_to_try', 'planned', 'completed', 'skipped')
  ),
  constraint must_try_items_priority_range check (
    priority >= 1 and priority <= 3
  ),
  constraint must_try_items_estimated_cost_nonnegative check (
    estimated_cost is null or estimated_cost >= 0
  )
);

comment on table public.must_try_items is
  'Must-try items (food/experience/place/etc.), optionally trip- or '
  'place-linked. PROJECT_SPEC.md 7.8.';

create index must_try_items_user_id_idx on public.must_try_items (user_id);
create index must_try_items_trip_id_idx on public.must_try_items (trip_id);
create index must_try_items_place_id_idx on public.must_try_items (place_id);

alter table public.must_try_items enable row level security;

create policy "must_try_items_select_own" on public.must_try_items
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "must_try_items_delete_own" on public.must_try_items
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "must_try_items_insert_own" on public.must_try_items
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
      place_id is null
      or exists (
        select 1 from public.places p
        where p.id = place_id and p.user_id = (select auth.uid ())
      )
    )
  );

create policy "must_try_items_update_own" on public.must_try_items
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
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
      place_id is null
      or exists (
        select 1 from public.places p
        where p.id = place_id and p.user_id = (select auth.uid ())
      )
    )
  );

create trigger must_try_items_set_updated_at
before update on public.must_try_items
for each row
execute procedure public.set_updated_at ();

-- =========================================================================
-- Grants: PostgREST roles need table-level GRANTs in addition to RLS
-- (see DECISIONS.md M1-06, M2-06) — granting both authenticated and
-- service_role from the start this time.
-- =========================================================================

grant select, insert, update, delete on public.places to authenticated, service_role;
grant select, insert, update, delete on public.itinerary_items to authenticated, service_role;
grant select, insert, update, delete on public.must_try_items to authenticated, service_role;
