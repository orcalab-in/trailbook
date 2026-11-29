-- User-owned, fully editable packing templates (PROJECT_SPEC.md Phase 2:
-- "reusable packing templates") — distinct from checklist_templates
-- (DECISIONS.md M6-01), which are curated seed data with no write
-- policy at all. A packing template belongs to the user who created it
-- and they can create/edit/delete both the template and its items.
-- Applying one to a trip (trips/:tripId/packing.tsx) copies its items
-- into real packing_items rows, same "editable copy, not a live link"
-- principle as checklist templates.

create table public.packing_templates (
  id uuid primary key default extensions.gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index packing_templates_user_id_idx on public.packing_templates (user_id);

alter table public.packing_templates enable row level security;

create policy "packing_templates_select_own" on public.packing_templates
  for select to authenticated using ((select auth.uid ()) = user_id);

create policy "packing_templates_insert_own" on public.packing_templates
  for insert to authenticated with check ((select auth.uid ()) = user_id);

create policy "packing_templates_update_own" on public.packing_templates
  for update to authenticated
  using ((select auth.uid ()) = user_id)
  with check ((select auth.uid ()) = user_id);

create policy "packing_templates_delete_own" on public.packing_templates
  for delete to authenticated using ((select auth.uid ()) = user_id);

create trigger packing_templates_set_updated_at
before update on public.packing_templates
for each row execute procedure public.set_updated_at ();

grant select, insert, update, delete on public.packing_templates to authenticated, service_role;

create table public.packing_template_items (
  id uuid primary key default extensions.gen_random_uuid (),
  template_id uuid not null references public.packing_templates (id) on delete cascade,
  name text not null,
  category text not null default 'other',
  quantity integer not null default 1,
  optional boolean not null default false,
  sequence_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint packing_template_items_category_allowed check (
    category in ('clothing', 'toiletries', 'electronics', 'documents', 'health', 'gear', 'other')
  ),
  constraint packing_template_items_quantity_positive check (quantity > 0)
);

create index packing_template_items_template_id_idx on public.packing_template_items (template_id);

-- No user_id of its own — ownership is checked through the parent
-- template, same join-based RLS shape as checklist_items' linked_*
-- checks (M6's checklist_items_insert_own policy).
alter table public.packing_template_items enable row level security;

create policy "packing_template_items_select_own" on public.packing_template_items
  for select to authenticated using (
    exists (select 1 from public.packing_templates t where t.id = template_id and t.user_id = (select auth.uid ()))
  );

create policy "packing_template_items_insert_own" on public.packing_template_items
  for insert to authenticated with check (
    exists (select 1 from public.packing_templates t where t.id = template_id and t.user_id = (select auth.uid ()))
  );

create policy "packing_template_items_update_own" on public.packing_template_items
  for update to authenticated
  using (
    exists (select 1 from public.packing_templates t where t.id = template_id and t.user_id = (select auth.uid ()))
  )
  with check (
    exists (select 1 from public.packing_templates t where t.id = template_id and t.user_id = (select auth.uid ()))
  );

create policy "packing_template_items_delete_own" on public.packing_template_items
  for delete to authenticated using (
    exists (select 1 from public.packing_templates t where t.id = template_id and t.user_id = (select auth.uid ()))
  );

-- Grants are required alongside RLS — a policy alone does not expose a
-- table through the Data API (see DECISIONS.md M9-02's ai_usage_log bug).
grant select, insert, update, delete on public.packing_template_items to authenticated, service_role;
