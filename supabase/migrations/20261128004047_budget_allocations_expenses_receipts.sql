-- Milestone 4: budget allocations, expenses, and a Storage bucket for
-- receipts. See PROJECT_SPEC.md section 7.11 (requirements) — section 8
-- lists `expenses` but not a per-category allocation table, added here
-- to satisfy 7.11's "optional category allocations" (see DECISIONS.md).

-- =========================================================================
-- budget_allocations: optional per-category planned amounts for a trip.
-- =========================================================================

create table public.budget_allocations (
  id uuid primary key default extensions.gen_random_uuid (),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null,
  amount numeric(12, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budget_allocations_category_allowed check (
    category in (
      'flights', 'accommodation', 'transport', 'food', 'activities',
      'gear', 'shopping', 'insurance', 'visa', 'connectivity', 'other'
    )
  ),
  constraint budget_allocations_amount_nonnegative check (amount >= 0),
  constraint budget_allocations_trip_category_unique unique (trip_id, category)
);

comment on table public.budget_allocations is
  'Optional per-category planned amounts for a trip, in the trip''s own '
  'budget_currency. PROJECT_SPEC.md 7.11.';

create index budget_allocations_trip_id_idx on public.budget_allocations (trip_id);
create index budget_allocations_user_id_idx on public.budget_allocations (user_id);

alter table public.budget_allocations enable row level security;

create policy "budget_allocations_select_own" on public.budget_allocations
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "budget_allocations_delete_own" on public.budget_allocations
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "budget_allocations_insert_own" on public.budget_allocations
  for insert
  to authenticated
  with check (
    (select auth.uid ()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid ())
    )
  );

create policy "budget_allocations_update_own" on public.budget_allocations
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

create trigger budget_allocations_set_updated_at
before update on public.budget_allocations
for each row
execute procedure public.set_updated_at ();

-- =========================================================================
-- expenses
-- =========================================================================

create table public.expenses (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null,
  amount numeric(12, 2) not null,
  currency text not null,
  base_amount numeric(12, 2),
  base_currency text,
  exchange_rate numeric(14, 6),
  exchange_rate_date date,
  exchange_rate_source text,
  category text not null default 'other',
  expense_at timestamptz not null,
  merchant text,
  payment_method text,
  status text not null default 'actual',
  notes text,
  place_id uuid references public.places (id) on delete set null,
  receipt_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expenses_category_allowed check (
    category in (
      'flights', 'accommodation', 'transport', 'food', 'activities',
      'gear', 'shopping', 'insurance', 'visa', 'connectivity', 'other'
    )
  ),
  constraint expenses_payment_method_allowed check (
    payment_method is null
    or payment_method in ('cash', 'card', 'wallet', 'other')
  ),
  constraint expenses_status_allowed check (
    status in ('actual', 'planned', 'reimbursable', 'void')
  ),
  constraint expenses_amount_positive check (amount > 0),
  constraint expenses_base_amount_nonnegative check (
    base_amount is null or base_amount >= 0
  ),
  constraint expenses_exchange_rate_positive check (
    exchange_rate is null or exchange_rate > 0
  )
);

comment on table public.expenses is
  'Trip expenses, original currency preserved separately from an '
  'optional manually-entered base-currency amount. PROJECT_SPEC.md 7.11. '
  'booking_id is intentionally absent until Milestone 5 introduces '
  'bookings.';

create index expenses_trip_id_idx on public.expenses (trip_id);
create index expenses_user_id_idx on public.expenses (user_id);
create index expenses_trip_id_expense_at_idx on public.expenses (trip_id, expense_at);
create index expenses_place_id_idx on public.expenses (place_id);

alter table public.expenses enable row level security;

create policy "expenses_select_own" on public.expenses
  for select
  to authenticated
  using ((select auth.uid ()) = user_id);

create policy "expenses_delete_own" on public.expenses
  for delete
  to authenticated
  using ((select auth.uid ()) = user_id);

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
  );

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
  );

create trigger expenses_set_updated_at
before update on public.expenses
for each row
execute procedure public.set_updated_at ();

-- =========================================================================
-- Grants (see DECISIONS.md M1-06, M2-06, M3-06).
-- =========================================================================

grant select, insert, update, delete on public.budget_allocations to authenticated, service_role;
grant select, insert, update, delete on public.expenses to authenticated, service_role;

-- =========================================================================
-- Storage: a private "receipts" bucket, one object path segment per user
-- (<user_id>/<expense_id>/<filename>), enforced by RLS on storage.objects.
-- =========================================================================

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false);

create policy "receipts_select_own" on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  );

create policy "receipts_insert_own" on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  );

create policy "receipts_update_own" on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  )
  with check (
    bucket_id = 'receipts'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  );

create policy "receipts_delete_own" on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername (name)) [1] = (select auth.uid ()::text)
  );
