-- Newer Supabase projects do not hand out table access automatically, so it is set here.
-- Row Level Security (migration 0002) still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated, service_role;

revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant all on all functions in schema public to service_role;

-- The same for tables and functions added later.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;
alter default privileges in schema public grant all on functions to service_role;

-- Internal tables are not for the public API.
alter table if exists public.app_migrations enable row level security;
revoke all on public.app_migrations from anon, authenticated;
revoke all on public.spatial_ref_sys from anon, authenticated;
