-- RLS policies alone don't expose a table through PostgREST — Postgres
-- also requires an explicit table-level GRANT for the role attempting the
-- operation. All policies on these three tables are `to authenticated`
-- only, so grant exactly the operations those policies allow and nothing
-- to `anon` (which has no policies here and would see 0 rows regardless).
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.trips to authenticated;
grant select, insert, update, delete on public.trip_destinations to authenticated;
