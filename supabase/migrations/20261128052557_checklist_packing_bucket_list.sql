-- Milestone 6: trip checklist, packing list, checklist templates
-- (editable copies only — spec 7.12), and the global bucket list
-- (spec 7.9). PROJECT_SPEC.md section 8.

-- =========================================================================
-- checklist_items
-- =========================================================================

create table public.checklist_items (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'other',
  priority smallint not null default 2,
  status text not null default 'pending',
  due_date date,
  notes text,
  linked_booking_id uuid references public.bookings (id) on delete set null,
  linked_document_id uuid references public.documents (id) on delete set null,
  template_key text,
  sequence_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint checklist_items_category_allowed check (
    category in (
      'documents', 'booking', 'health_safety', 'money', 'connectivity',
      'home_preparation', 'activity_preparation', 'other'
    )
  ),
  constraint checklist_items_priority_allowed check (priority in (1, 2, 3)),
  constraint checklist_items_status_allowed check (
    status in ('pending', 'in_progress', 'done', 'skipped')
  )
);

comment on column public.checklist_items.template_key is
  'Which checklist_templates.key this item was copied from, if any — '
  'provenance only, never dereferenced for a live link (spec 7.12: '
  '"editable copies, not linked live tasks that unexpectedly change").';

create index checklist_items_trip_id_idx on public.checklist_items (trip_id);
create index checklist_items_user_id_idx on public.checklist_items (user_id);

alter table public.checklist_items enable row level security;

create policy "checklist_items_select_own" on public.checklist_items
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "checklist_items_delete_own" on public.checklist_items
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "checklist_items_insert_own" on public.checklist_items
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
    and (
      linked_booking_id is null
      or exists (
        select 1 from public.bookings b
        where b.id = linked_booking_id and b.user_id = (select auth.uid ())
      )
    )
    and (
      linked_document_id is null
      or exists (
        select 1 from public.documents d
        where d.id = linked_document_id and d.user_id = (select auth.uid ())
      )
    )
  );

create policy "checklist_items_update_own" on public.checklist_items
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
      linked_booking_id is null
      or exists (
        select 1 from public.bookings b
        where b.id = linked_booking_id and b.user_id = (select auth.uid ())
      )
    )
    and (
      linked_document_id is null
      or exists (
        select 1 from public.documents d
        where d.id = linked_document_id and d.user_id = (select auth.uid ())
      )
    )
  );

create trigger checklist_items_set_updated_at
before update on public.checklist_items
for each row
execute procedure public.set_updated_at ();

grant select, insert, update, delete on public.checklist_items to authenticated, service_role;

-- =========================================================================
-- packing_items
-- (gear_item_id from section 8's sketch is deferred: gear_items itself
-- is a Phase 2 table that doesn't exist yet — see DECISIONS.md M6-xx.)
-- =========================================================================

create table public.packing_items (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  name text not null,
  category text not null default 'other',
  quantity integer not null default 1,
  status text not null default 'not_packed',
  optional boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint packing_items_category_allowed check (
    category in (
      'clothing', 'toiletries', 'electronics', 'documents', 'health',
      'gear', 'other'
    )
  ),
  constraint packing_items_status_allowed check (
    status in ('not_packed', 'packed')
  ),
  constraint packing_items_quantity_positive check (quantity > 0)
);

create index packing_items_trip_id_idx on public.packing_items (trip_id);
create index packing_items_user_id_idx on public.packing_items (user_id);

alter table public.packing_items enable row level security;

create policy "packing_items_select_own" on public.packing_items
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "packing_items_delete_own" on public.packing_items
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "packing_items_insert_own" on public.packing_items
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
  );

create policy "packing_items_update_own" on public.packing_items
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

create trigger packing_items_set_updated_at
before update on public.packing_items
for each row
execute procedure public.set_updated_at ();

grant select, insert, update, delete on public.packing_items to authenticated, service_role;

-- =========================================================================
-- bucket_list_items — global lifelong goals, not trip-scoped.
-- `image_path` matches section 8's schema but has no upload UI yet,
-- same deliberate deferral as trips.cover_image_path (DECISIONS.md
-- M2-04) — see DECISIONS.md M6-xx for why.
-- =========================================================================

create table public.bucket_list_items (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  category text not null default 'other',
  status text not null default 'idea',
  destination text,
  region text,
  country text,
  latitude double precision,
  longitude double precision,
  difficulty text,
  estimated_cost numeric(12, 2),
  estimated_currency text,
  estimated_duration text,
  best_season text,
  priority smallint not null default 2,
  tags text[] not null default '{}',
  reference_urls text[] not null default '{}',
  image_path text,
  linked_trip_id uuid references public.trips (id) on delete set null,
  completed_at date,
  completion_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bucket_list_items_category_allowed check (
    category in (
      'adventure', 'nature', 'culture', 'food_drink', 'sports',
      'wildlife', 'landmark', 'festival', 'other'
    )
  ),
  constraint bucket_list_items_status_allowed check (
    status in ('idea', 'researching', 'ready', 'planned', 'completed', 'paused')
  ),
  constraint bucket_list_items_difficulty_allowed check (
    difficulty is null
    or difficulty in ('easy', 'moderate', 'challenging', 'extreme')
  ),
  constraint bucket_list_items_priority_allowed check (priority in (1, 2, 3)),
  constraint bucket_list_items_estimated_cost_nonnegative check (
    estimated_cost is null or estimated_cost >= 0
  ),
  constraint bucket_list_items_latitude_range check (
    latitude is null or (latitude >= -90 and latitude <= 90)
  ),
  constraint bucket_list_items_longitude_range check (
    longitude is null or (longitude >= -180 and longitude <= 180)
  )
);

create index bucket_list_items_user_id_idx on public.bucket_list_items (user_id);
create index bucket_list_items_linked_trip_id_idx
  on public.bucket_list_items (linked_trip_id);

alter table public.bucket_list_items enable row level security;

create policy "bucket_list_items_select_own" on public.bucket_list_items
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "bucket_list_items_delete_own" on public.bucket_list_items
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "bucket_list_items_insert_own" on public.bucket_list_items
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and (
      linked_trip_id is null
      or exists (
        select 1 from public.trips t
        where t.id = linked_trip_id and t.user_id = (select auth.uid ())
      )
    )
  );

create policy "bucket_list_items_update_own" on public.bucket_list_items
  for update
  to authenticated
  using ((select auth.uid ()) = user_id)
  with check (
    (select auth.uid ()) = user_id
    and (
      linked_trip_id is null
      or exists (
        select 1 from public.trips t
        where t.id = linked_trip_id and t.user_id = (select auth.uid ())
      )
    )
  );

create trigger bucket_list_items_set_updated_at
before update on public.bucket_list_items
for each row
execute procedure public.set_updated_at ();

grant select, insert, update, delete on public.bucket_list_items to authenticated, service_role;

-- =========================================================================
-- checklist_templates / checklist_template_items — curated reference
-- data (not user-owned), readable by every signed-in user, writable by
-- no one through the app (no insert/update/delete policy) — "Allow
-- users to customize templates" (spec 7.12) means customizing the
-- editable copy created from one, never the template itself.
-- =========================================================================

create table public.checklist_templates (
  id uuid primary key default extensions.gen_random_uuid (),
  key text not null unique,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

alter table public.checklist_templates enable row level security;

create policy "checklist_templates_select_all" on public.checklist_templates
  for select
  to authenticated
  using (true);

grant select, insert, update, delete on public.checklist_templates
  to authenticated, service_role;

create table public.checklist_template_items (
  id uuid primary key default extensions.gen_random_uuid (),
  template_id uuid not null references public.checklist_templates (id) on delete cascade,
  title text not null,
  category text not null default 'other',
  priority smallint not null default 2,
  sequence_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint checklist_template_items_category_allowed check (
    category in (
      'documents', 'booking', 'health_safety', 'money', 'connectivity',
      'home_preparation', 'activity_preparation', 'other'
    )
  ),
  constraint checklist_template_items_priority_allowed check (priority in (1, 2, 3))
);

create index checklist_template_items_template_id_idx
  on public.checklist_template_items (template_id);

alter table public.checklist_template_items enable row level security;

create policy "checklist_template_items_select_all" on public.checklist_template_items
  for select
  to authenticated
  using (true);

grant select, insert, update, delete on public.checklist_template_items
  to authenticated, service_role;

-- Seed data: the 9 templates spec 7.12 names, each with a real,
-- reasonably-sized starter checklist (not placeholder filler).
insert into public.checklist_templates (key, name, description) values
  ('international_trip', 'International trip', 'Passports, visas, vaccinations and the other essentials for crossing a border.'),
  ('solo_travel', 'Solo travel', 'Safety check-ins and preparation specific to traveling alone.'),
  ('adventure_travel', 'Adventure travel', 'Insurance, permits and gear checks for activity-heavy trips.'),
  ('skydiving', 'Skydiving', 'Booking confirmation and medical/insurance checks for a jump.'),
  ('snowboarding', 'Snowboarding', 'Lift passes, gear and winter-sports insurance checks.'),
  ('kitesurfing', 'Kitesurfing', 'Wind forecasts, equipment and certification checks.'),
  ('hiking', 'Hiking', 'Trail conditions, permits and safety preparation.'),
  ('road_trip', 'Road trip', 'Rental car, documents and route planning essentials.'),
  ('photography', 'Photography', 'Gear, permits and storage preparation for a photo-focused trip.')
on conflict (key) do nothing;

insert into public.checklist_template_items (template_id, title, category, priority, sequence_order)
select t.id, v.title, v.category, v.priority, v.sequence_order
from (
  values
    ('international_trip', 'Check passport validity (6+ months)', 'documents', 1, 0),
    ('international_trip', 'Apply for required visas', 'documents', 1, 1),
    ('international_trip', 'Confirm flight and accommodation bookings', 'booking', 1, 2),
    ('international_trip', 'Check recommended vaccinations', 'health_safety', 2, 3),
    ('international_trip', 'Notify your bank of international travel', 'money', 2, 4),
    ('international_trip', 'Set up international roaming or an eSIM', 'connectivity', 2, 5),
    ('international_trip', 'Arrange mail hold and home security', 'home_preparation', 3, 6),

    ('solo_travel', 'Share your itinerary with a trusted contact', 'documents', 1, 0),
    ('solo_travel', 'Save local emergency numbers', 'health_safety', 1, 1),
    ('solo_travel', 'Agree a check-in schedule with family or friends', 'connectivity', 1, 2),
    ('solo_travel', 'Carry a backup payment method', 'money', 2, 3),
    ('solo_travel', 'Research solo-traveler safety tips for your destination', 'other', 2, 4),

    ('adventure_travel', 'Confirm travel insurance covers your planned activities', 'health_safety', 1, 0),
    ('adventure_travel', 'Check vaccination and medical requirements', 'health_safety', 1, 1),
    ('adventure_travel', 'Book required permits or guides', 'activity_preparation', 1, 2),
    ('adventure_travel', 'Check gear requirements for each activity', 'activity_preparation', 2, 3),
    ('adventure_travel', 'Carry any required waiver or release forms', 'documents', 2, 4),

    ('skydiving', 'Confirm booking and check weight/age requirements', 'activity_preparation', 1, 0),
    ('skydiving', 'Check the weather cancellation policy', 'activity_preparation', 2, 1),
    ('skydiving', 'Confirm travel insurance covers skydiving', 'health_safety', 1, 2),
    ('skydiving', 'Review medical fitness requirements', 'health_safety', 2, 3),
    ('skydiving', 'Bring photo ID for check-in', 'documents', 2, 4),

    ('snowboarding', 'Book lift passes and equipment rental', 'activity_preparation', 1, 0),
    ('snowboarding', 'Check resort snow conditions', 'activity_preparation', 2, 1),
    ('snowboarding', 'Confirm travel insurance covers winter sports', 'health_safety', 1, 2),
    ('snowboarding', 'Pack cold-weather layers and sun protection', 'other', 2, 3),
    ('snowboarding', 'Check your board, boots and helmet fit', 'other', 2, 4),

    ('kitesurfing', 'Check the wind and season forecast for your destination', 'activity_preparation', 1, 0),
    ('kitesurfing', 'Book equipment rental or arrange to bring your own', 'activity_preparation', 2, 1),
    ('kitesurfing', 'Confirm travel insurance covers kitesurfing', 'health_safety', 1, 2),
    ('kitesurfing', 'Check launch site conditions and local regulations', 'other', 2, 3),
    ('kitesurfing', 'Bring your kitesurfing certification if required', 'documents', 3, 4),

    ('hiking', 'Check trail conditions and permit requirements', 'activity_preparation', 1, 0),
    ('hiking', 'Plan your route and estimated times', 'activity_preparation', 1, 1),
    ('hiking', 'Pack a first aid kit', 'health_safety', 1, 2),
    ('hiking', 'Share your route with a trusted contact', 'health_safety', 1, 3),
    ('hiking', 'Check the weather forecast', 'other', 2, 4),
    ('hiking', 'Pack sufficient water and food', 'other', 2, 5),

    ('road_trip', 'Confirm rental car booking', 'booking', 1, 0),
    ('road_trip', 'Bring your driver''s license and car documents', 'documents', 1, 1),
    ('road_trip', 'Set a budget for fuel and tolls', 'money', 2, 2),
    ('road_trip', 'Plan your route and rest stops', 'other', 2, 3),
    ('road_trip', 'Check the vehicle''s insurance coverage', 'other', 1, 4),

    ('photography', 'Charge batteries and format memory cards', 'activity_preparation', 1, 0),
    ('photography', 'Pack lenses, filters and a tripod', 'activity_preparation', 2, 1),
    ('photography', 'Check permit requirements for photography at your destination', 'documents', 2, 2),
    ('photography', 'Plan a backup storage solution for photos while traveling', 'other', 2, 3)
) as v(key, title, category, priority, sequence_order)
join public.checklist_templates t on t.key = v.key;
