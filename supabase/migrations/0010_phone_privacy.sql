-- Phone numbers are never readable through the public API. A person can read their own through my_phone(),
-- and chat shares a number only through shared_phone() once both people agree.
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ') into cols
  from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name <> 'phone';
  execute 'revoke select on public.profiles from anon, authenticated';
  execute 'grant select (' || cols || ') on public.profiles to anon, authenticated';
end $$;

create or replace function my_phone() returns text language sql stable security definer set search_path = public as $$
  select phone from profiles where id = auth.uid()
$$;
revoke execute on function my_phone() from public, anon;
grant execute on function my_phone() to authenticated;
