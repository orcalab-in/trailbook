create table public.ai_usage_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('chat_turn', 'tool_call', 'draft_write_confirmed')),
  tool_name text,
  summary text not null,
  input_tokens integer,
  output_tokens integer
);

comment on table public.ai_usage_log is 'Append-only audit/rate-limit log for the AI assistant (PROJECT_SPEC.md 9, 11). Never stores raw document/tool-result content, only short human-readable summaries.';

alter table public.ai_usage_log enable row level security;

create policy "select own ai usage" on public.ai_usage_log
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "insert own ai usage" on public.ai_usage_log
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create index ai_usage_log_user_id_created_at_idx on public.ai_usage_log (user_id, created_at desc);

-- RLS policies alone don't expose a table through the Data API — the
-- `authenticated` role also needs the base table-level grant (append-only:
-- no update/delete).
grant select, insert on public.ai_usage_log to authenticated;
