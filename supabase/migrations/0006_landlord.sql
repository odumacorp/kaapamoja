-- Landlord tools: properties with units, daily performance numbers, nearby-place editing.

create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  name text not null,
  area text,
  address text,
  location geography(point, 4326) not null,
  amenities text[] not null default '{}',
  rules jsonb not null default '{}',
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table properties enable row level security;
create policy properties_read on properties for select using (owner_id = auth.uid() or is_staff());
create policy properties_write on properties for all using (owner_id = auth.uid() or is_staff()) with check (owner_id = auth.uid() or is_staff());

alter table listings add column if not exists property_id uuid references properties on delete set null;
alter table listings add column if not exists units_vacant int not null default 1;
alter table listings add column if not exists sharing_allowed boolean not null default false;

-- Recreate the view so it includes the new columns (a view's "l.*" is fixed when it is created).
drop view if exists listings_view;
create view listings_view with (security_invoker = true) as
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

-- Views per day, so landlords can see trends.
create table if not exists listing_daily (
  listing_id uuid references listings on delete cascade,
  day date not null default current_date,
  views int not null default 0,
  primary key (listing_id, day)
);
alter table listing_daily enable row level security;
create policy daily_owner on listing_daily for select using (exists (select 1 from listings l where l.id = listing_id and (l.owner_id = auth.uid() or is_staff())));

create or replace function increment_listing_views(lid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update listings set views = views + 1 where id = lid and status = 'published';
  if found then
    insert into listing_daily (listing_id, day, views) values (lid, current_date, 1)
    on conflict (listing_id, day) do update set views = listing_daily.views + 1;
  end if;
end $$;

-- Totals for the dashboard: one row per listing the caller owns.
create or replace function landlord_stats() returns table (listing_id uuid, views int, saves int, inquiries int, messages int)
language sql stable security definer set search_path = public as $$
  select l.id, l.views,
    (select count(*) from favourites f where f.listing_id = l.id)::int,
    (select count(*) from conversations c where c.listing_id = l.id and not c.is_group)::int,
    (select count(*) from messages m join conversations c on c.id = m.conversation_id where c.listing_id = l.id and m.sender_id <> l.owner_id and m.kind <> 'system')::int
  from listings l where l.owner_id = auth.uid()
$$;

-- Day-by-day numbers for one listing the caller owns.
create or replace function listing_series(p_listing uuid, p_days int default 30)
returns table (day date, views int, saves int, inquiries int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from listings where id = p_listing and owner_id = auth.uid()) then raise exception 'not_allowed'; end if;
  return query
  select d::date,
    coalesce((select ld.views from listing_daily ld where ld.listing_id = p_listing and ld.day = d::date), 0),
    (select count(*) from favourites f where f.listing_id = p_listing and f.created_at::date = d::date)::int,
    (select count(*) from conversations c where c.listing_id = p_listing and not c.is_group and c.created_at::date = d::date)::int
  from generate_series(current_date - (p_days - 1), current_date, interval '1 day') d
  order by 1;
end $$;
grant execute on function landlord_stats, listing_series to authenticated;

-- The wipe command also clears properties.
create or replace function wipe_seed_data() returns void language plpgsql security definer as $$
begin
  delete from messages where is_seed;
  delete from viewing_requests where is_seed;
  delete from conversations where is_seed;
  delete from listing_photos where is_seed;
  delete from nearby_places where is_seed;
  delete from boosts where is_seed;
  delete from seeker_posts where is_seed;
  delete from listings where is_seed;
  delete from properties where is_seed;
  delete from auth.users where id in (select id from profiles where is_seed);
  delete from profiles where is_seed;
end $$;
