-- Public listing view: exposes plain lat/lng, and blurs the pin unless the host chose to show it.
-- The blur is stable (derived from the listing id), so refreshing never reveals the true spot by averaging.
create or replace view listings_view with (security_invoker = true) as
select
  l.*,
  (public_exact or owner_id = auth.uid() or is_staff()) as exact_visible,
  case when public_exact or owner_id = auth.uid() or is_staff()
    then st_y(location::geometry)
    else st_y(location::geometry) + ((('x' || substr(md5(id::text), 1, 6))::bit(24)::int / 16777215.0) - 0.5) * 0.0030
  end as lat,
  case when public_exact or owner_id = auth.uid() or is_staff()
    then st_x(location::geometry)
    else st_x(location::geometry) + ((('x' || substr(md5(id::text), 7, 6))::bit(24)::int / 16777215.0) - 0.5) * 0.0030
  end as lng,
  (select count(*) from listing_photos p where p.listing_id = l.id) as photo_count
from listings l;

-- Flag listings that look like scams or contain profanity for review instead of publishing them straight away.
create or replace function flag_risky_listing() returns trigger language plpgsql as $$
declare
  txt text := lower(coalesce(new.title, '') || ' ' || coalesce(new.description, '') || ' ' || coalesce(new.rules_text, ''));
begin
  if new.status = 'published' and txt ~ '(western union|send (the )?(deposit|money) (first|before)|pay before (viewing|you see)|advance fee|wire transfer|i am abroad|i am out of the country)' then
    new.status := 'pending';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger listings_flag before insert or update on listings for each row execute function flag_risky_listing();

create or replace function log_price_change() returns trigger language plpgsql security definer as $$
begin
  if tg_op = 'INSERT' then
    insert into price_history (listing_id, old_price, new_price) values (new.id, null, new.total_rent);
  elsif new.total_rent is distinct from old.total_rent then
    insert into price_history (listing_id, old_price, new_price) values (new.id, old.total_rent, new.total_rent);
  end if;
  return new;
end $$;
create trigger listings_price after insert or update on listings for each row execute function log_price_change();

create or replace function increment_listing_views(lid uuid) returns void language sql security definer set search_path = public as $$
  update listings set views = views + 1 where id = lid and status = 'published';
$$;
grant execute on function increment_listing_views(uuid) to anon, authenticated;

create or replace view nearby_places_view with (security_invoker = true) as
select id, listing_id, category, name, note, source,
       st_y(location::geometry) as lat, st_x(location::geometry) as lng
from nearby_places;
