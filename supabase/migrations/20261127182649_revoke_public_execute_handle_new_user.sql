-- Supabase's security advisor flags every SECURITY DEFINER function in
-- `public` as callable via PostgREST RPC, because Postgres grants EXECUTE
-- to PUBLIC by default on CREATE FUNCTION. handle_new_user() is a trigger
-- function (`returns trigger`) and Postgres already refuses to invoke
-- trigger functions outside of a trigger context, so this is defense in
-- depth rather than a fix for an exploitable path.
revoke execute on function public.handle_new_user () from public, anon, authenticated;
