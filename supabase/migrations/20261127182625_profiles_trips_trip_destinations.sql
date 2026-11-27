-- Milestone 1: profiles, trips, trip_destinations.
-- See PROJECT_SPEC.md section 8 (data model) and section 9 (RLS/security).

-- =========================================================================
-- profiles: 1:1 with auth.users, created automatically on signup.
-- =========================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  home_currency text not null default 'INR',
  timezone text,
  date_format text not null default 'YYYY-MM-DD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_home_currency_iso4217 check (home_currency ~ '^[A-Z]{3}$'),
  constraint profiles_date_format_allowed check (
    date_format in ('YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY')
  )
);

comment on table public.profiles is
  'One row per auth user. Created by handle_new_user() on signup.';

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select
  to authenticated
  using ((select auth.uid ()) = id);

create policy "profiles_update_own" on public.profiles
  for update
  to authenticated
  using ((select auth.uid ()) = id)
  with check ((select auth.uid ()) = id);

-- No insert/delete policy for the authenticated role: profiles are created
-- only by the trigger below, and removed only via auth.users cascade.

create function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

comment on function public.handle_new_user is
  'Creates a profiles row for every new auth.users row. security definer '
  'is required here (not a workaround): a brand-new user has no row yet, '
  'so they cannot satisfy profiles_select_own/insert via RLS themselves.';

create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user ();

-- =========================================================================
-- trips
-- =========================================================================

create table public.trips (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  status text not null default 'idea',
  start_date date,
  end_date date,
  dates_tentative boolean not null default false,
  budget_amount numeric(12, 2),
  budget_currency text,
  cover_image_path text,
  home_timezone text,
  tags text[] not null default '{}',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trips_status_allowed check (
    status in (
      'idea',
      'planning',
      'booked',
      'upcoming',
      'in_progress',
      'completed',
      'archived'
    )
  ),
  constraint trips_budget_currency_iso4217 check (
    budget_currency is null or budget_currency ~ '^[A-Z]{3}$'
  ),
  constraint trips_end_date_after_start check (
    end_date is null or start_date is null or end_date >= start_date
  ),
  constraint trips_budget_amount_nonnegative check (
    budget_amount is null or budget_amount >= 0
  )
);

comment on table public.trips is 'User-owned trips. See PROJECT_SPEC.md 7.3-7.5.';

create index trips_user_id_idx on public.trips (user_id);
create index trips_user_id_status_idx on public.trips (user_id, status);
create index trips_user_id_start_date_idx on public.trips (user_id, start_date);

alter table public.trips enable row level security;

create policy "trips_select_own" on public.trips
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "trips_insert_own" on public.trips
  for insert
  to authenticated
  with check ((select auth.uid ()) = user_id);

create policy "trips_update_own" on public.trips
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
  with check ((select auth.uid ()) = user_id);

create policy "trips_delete_own" on public.trips
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create function public.set_updated_at ()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trips_set_updated_at
before update on public.trips
for each row
execute procedure public.set_updated_at ();

-- =========================================================================
-- trip_destinations
-- =========================================================================

create table public.trip_destinations (
  id uuid primary key default extensions.gen_random_uuid (),
  trip_id uuid not null references public.trips (id) on delete cascade,
  -- Denormalized from trips.user_id: lets RLS check ownership directly on
  -- this table instead of a subquery join to trips on every row.
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  city text,
  region text,
  country text,
  address text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  timezone text,
  sequence_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint trip_destinations_latitude_range check (
    latitude is null or (latitude >= -90 and latitude <= 90)
  ),
  constraint trip_destinations_longitude_range check (
    longitude is null or (longitude >= -180 and longitude <= 180)
  )
);

comment on table public.trip_destinations is
  'Destinations within a trip (a trip may have multiple). PROJECT_SPEC.md 8.';

create index trip_destinations_trip_id_idx on public.trip_destinations (trip_id);
create index trip_destinations_user_id_idx on public.trip_destinations (user_id);

alter table public.trip_destinations enable row level security;

-- select/delete only need the denormalized user_id check: cheap, indexed,
-- and sufficient since a row a user doesn't own is never visible anyway.
create policy "trip_destinations_select_own" on public.trip_destinations
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "trip_destinations_delete_own" on public.trip_destinations
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

-- insert/update additionally verify trip_id actually belongs to the same
-- user, so a user can't attach a destination to someone else's trip by
-- supplying their own user_id alongside a trip_id they don't own.
create policy "trip_destinations_insert_own" on public.trip_destinations
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1
      from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
  );

create policy "trip_destinations_update_own" on public.trip_destinations
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1
      from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
  );
