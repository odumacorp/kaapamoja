-- Per-person starting price, kept in step with the rent split so search can filter and sort on it.
alter table listings add column if not exists price_from int;

-- Recreate the view so it picks up the new column (a view's "l.*" is fixed when it is created).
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

create or replace function compute_price_from(total int, method split_method, rooms jsonb, people int) returns int
language plpgsql immutable as $$
declare
  n int := coalesce(jsonb_array_length(rooms), 0);
  col text;
  sum_v numeric;
  min_v numeric;
begin
  if n = 0 or method = 'equal' then return round(total::numeric / greatest(people, 1)); end if;
  col := case method when 'by_room' then 'weight' when 'percent' then 'percent' else 'fixed' end;
  select sum((r->>col)::numeric), min((r->>col)::numeric) into sum_v, min_v from jsonb_array_elements(rooms) r;
  if coalesce(sum_v, 0) <= 0 then return round(total::numeric / greatest(people, 1)); end if;
  return round(total * (min_v / sum_v));
end $$;

create or replace function set_price_from() returns trigger language plpgsql as $$
begin
  new.price_from := compute_price_from(new.total_rent, new.split, new.rooms, new.people_total);
  return new;
end $$;
drop trigger if exists listings_price_from on listings;
create trigger listings_price_from before insert or update on listings for each row execute function set_price_from();

create index if not exists listings_price_idx on listings (price_from);

-- Search used by the map and list. Reads listings_view, so Row Level Security and pin blurring apply.
create or replace function search_listings(
  p_bbox float8[] default null,         -- west, south, east, north
  p_center float8[] default null,       -- lng, lat
  p_radius_km float8 default null,
  p_polygon text default null,          -- GeoJSON geometry for a drawn zone
  p_max_price int default null,
  p_area text default null,
  p_gender gender_pref default null,
  p_min_open int default null,
  p_house house_type[] default null,
  p_furnished boolean default null,
  p_move_in date default null,
  p_no_smoking boolean default false,
  p_pets boolean default false,
  p_verified boolean default false,
  p_sort text default 'newest',
  p_limit int default 300
) returns table (
  id uuid, owner_id uuid, title text, area text, lat float8, lng float8, price_from int, total_rent int,
  people_total int, spots_open int, house house_type, furnished boolean, available_from date, gender_pref gender_pref,
  rules jsonb, boosted boolean, featured boolean, created_at timestamptz, cover_url text, cover_blur text,
  host_verified boolean, price_dropped boolean, distance_km float8
) language plpgsql stable as $$
declare
  c geometry := case when p_center is not null then ST_SetSRID(ST_MakePoint(p_center[1], p_center[2]), 4326) end;
  poly geometry := case when p_polygon is not null then ST_SetSRID(ST_GeomFromGeoJSON(p_polygon), 4326) end;
begin
  return query
  select * from (
    select v.id, v.owner_id, v.title, v.area, v.lat, v.lng, v.price_from, v.total_rent, v.people_total, v.spots_open,
      v.house, v.furnished, v.available_from, v.gender_pref, v.rules,
      (v.boosted_until is not null and v.boosted_until > now()) as boosted, v.featured, v.created_at,
      (select p.url from listing_photos p where p.listing_id = v.id order by p.is_cover desc, p.position limit 1) as cover_url,
      (select p.blur_data from listing_photos p where p.listing_id = v.id order by p.is_cover desc, p.position limit 1) as cover_blur,
      coalesce(pr.phone_verified or pr.id_verified or pr.landlord_verified, false) as host_verified,
      exists (select 1 from price_history h where h.listing_id = v.id and h.old_price is not null and h.new_price < h.old_price and h.changed_at > now() - interval '14 days') as price_dropped,
      case when c is not null then ST_DistanceSphere(c, ST_SetSRID(ST_MakePoint(v.lng, v.lat), 4326)) / 1000.0 end as distance_km
    from listings_view v
    join profiles pr on pr.id = v.owner_id
    where v.status = 'published' and (v.expires_at is null or v.expires_at > now())
      and (p_bbox is null or (v.lng between p_bbox[1] and p_bbox[3] and v.lat between p_bbox[2] and p_bbox[4]))
      and (poly is null or ST_Contains(poly, ST_SetSRID(ST_MakePoint(v.lng, v.lat), 4326)))
      and (p_max_price is null or v.price_from <= p_max_price)
      and (p_area is null or v.area ilike '%' || p_area || '%')
      and (p_gender is null or v.gender_pref in ('any', p_gender))
      and (p_min_open is null or v.spots_open >= p_min_open)
      and (p_house is null or v.house = any(p_house))
      and (p_furnished is null or v.furnished = p_furnished)
      and (p_move_in is null or v.available_from is null or v.available_from <= p_move_in)
      and (not p_no_smoking or coalesce((v.rules->>'no_smoking')::boolean, false))
      and (not p_pets or coalesce((v.rules->>'pets_ok')::boolean, false))
      and (not p_verified or coalesce(pr.phone_verified or pr.id_verified or pr.landlord_verified, false))
  ) s
  where (p_radius_km is null or s.distance_km is null or s.distance_km <= p_radius_km)
  order by s.boosted desc,
    case when p_sort = 'cheapest' then s.price_from end asc,
    case when p_sort = 'closest' then s.distance_km end asc,
    s.created_at desc
  limit p_limit;
end $$;
grant execute on function search_listings to anon, authenticated;

-- Back-fill for rows created before this migration.
update listings set price_from = compute_price_from(total_rent, split, rooms, people_total) where price_from is null;
