-- Same gap as grant_authenticated_table_access, for service_role: the
-- secret key's role bypasses RLS (bypassrls), but still needs a
-- table-level GRANT to reach the table at all — bypassing RLS isn't the
-- same as having privileges. Needed for any admin/service-role operation
-- (scripts, future webhooks/cron jobs), found via the e2e test cleanup
-- script failing with "permission denied for table trips".
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.trips to service_role;
grant select, insert, update, delete on public.trip_destinations to service_role;
