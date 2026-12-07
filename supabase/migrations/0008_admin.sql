-- Admin: metrics, moderation rules driven by settings, listing expiry reminders.

alter table listings add column if not exists renewal_reminded_at timestamptz;
create index if not exists page_events_idx on page_events (created_at, event);

insert into app_settings (key, value) values
  ('moderation', '{"keywords": ["western union", "advance fee", "wire transfer", "pay before viewing", "send deposit first", "i am abroad", "i am out of the country"], "profanity": [], "duplicate_photos": true}'),
  ('brand_overrides', '{}'),
  ('landing_stats', '{}')
on conflict (key) do nothing;

-- One regular expression built from the admin-edited keyword lists.
create or replace function moderation_pattern() returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(string_agg(regexp_replace(lower(trim(k)), '([.^$*+?()\[\]{}|\\])', '\\\1', 'g'), '|'), ''), '(?!x)x')
  from (
    select jsonb_array_elements_text(value->'keywords') k from app_settings where key = 'moderation'
    union all
    select jsonb_array_elements_text(value->'profanity') from app_settings where key = 'moderation'
  ) t where trim(k) <> ''
$$;

create or replace function flag_risky_listing() returns trigger language plpgsql as $$
declare txt text := lower(coalesce(new.title, '') || ' ' || coalesce(new.description, '') || ' ' || coalesce(new.rules_text, ''));
begin
  if new.status = 'published' and txt ~ moderation_pattern() then
    new.status := 'pending';
    insert into reports (reporter_id, target_type, target_id, reason, auto_flagged)
    select null, 'listing', new.id, 'Auto-flagged: keyword match', true where new.id is not null
    and not exists (select 1 from reports r where r.target_id = new.id and r.auto_flagged and r.status = 'open');
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function flag_risky_message() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'text' and lower(coalesce(new.body, '')) ~ moderation_pattern() then
    insert into reports (reporter_id, target_type, target_id, reason, details, auto_flagged)
    values (null, 'message', new.id, 'Auto-flagged: keyword match', left(new.body, 300), true);
  end if;
  return new;
end $$;

-- A photo whose fingerprint already belongs to a different person's listing is flagged for review.
create or replace function flag_duplicate_photo() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  if new.image_hash is null or new.image_hash like 'seed-%' then return new; end if;
  if not coalesce((select (value->>'duplicate_photos')::boolean from app_settings where key = 'moderation'), true) then return new; end if;
  select owner_id into owner from listings where id = new.listing_id;
  if exists (select 1 from listing_photos p join listings l on l.id = p.listing_id where p.image_hash = new.image_hash and l.owner_id <> owner and p.id <> new.id) then
    insert into reports (reporter_id, target_type, target_id, reason, auto_flagged)
    values (null, 'listing', new.listing_id, 'Auto-flagged: photo already used by another host', true);
  end if;
  return new;
end $$;
drop trigger if exists photos_duplicate on listing_photos;
create trigger photos_duplicate after insert on listing_photos for each row execute function flag_duplicate_photo();

-- Dashboard numbers for a period, with the previous period of the same length for comparison.
create or replace function admin_metrics(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  span interval := p_to - p_from;
  pf timestamptz := p_from - span;
  res jsonb;
begin
  if not is_staff() then raise exception 'not_allowed'; end if;
  select jsonb_build_object(
    'kpis', jsonb_build_object(
      'total_users', (select count(*) from profiles),
      'new_today', (select count(*) from profiles where created_at >= date_trunc('day', now())),
      'new_week', (select count(*) from profiles where created_at >= now() - interval '7 days'),
      'new_users', jsonb_build_array((select count(*) from profiles where created_at >= p_from and created_at < p_to), (select count(*) from profiles where created_at >= pf and created_at < p_from)),
      'visits', jsonb_build_array((select count(*) from page_events where event = 'page_view' and path = '/' and created_at >= p_from and created_at < p_to), (select count(*) from page_events where event = 'page_view' and path = '/' and created_at >= pf and created_at < p_from)),
      'active_listings', (select count(*) from listings where status = 'published'),
      'filled_listings', (select count(*) from listings where status = 'filled'),
      'landlords', (select count(*) from profiles where role = 'landlord'),
      'verified_users', (select count(*) from profiles where phone_verified or id_verified or landlord_verified),
      'messages', jsonb_build_array((select count(*) from messages where created_at >= p_from and created_at < p_to and kind <> 'system'), (select count(*) from messages where created_at >= pf and created_at < p_from and kind <> 'system')),
      'revenue', jsonb_build_array(coalesce((select sum(amount) from payments where status = 'paid' and paid_at >= p_from and paid_at < p_to), 0), coalesce((select sum(amount) from payments where status = 'paid' and paid_at >= pf and paid_at < p_from), 0))
    ),
    'signups', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'users', (select count(*) from profiles where created_at::date = d::date))), '[]') from generate_series(p_from::date, p_to::date, interval '1 day') d),
    'traffic', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'visits', (select count(*) from page_events where event = 'page_view' and path = '/' and created_at::date = d::date))), '[]') from generate_series(p_from::date, p_to::date, interval '1 day') d),
    'top_buttons', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(target, 'unknown') as name, count(*) as clicks from page_events where event = 'cta_click' and created_at >= p_from and created_at < p_to group by 1 order by 2 desc limit 8) x),
    'by_area', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(area, 'Unknown') as area, count(*) as listings, round(avg(price_from)) as avg_rent from listings where status = 'published' group by 1 order by 2 desc limit 12) x),
    'gender_pref', (select coalesce(jsonb_agg(x), '[]') from (select gender_pref::text as name, count(*) as value from listings where status = 'published' group by 1) x),
    'roles', (select coalesce(jsonb_agg(x), '[]') from (select case when role = 'landlord' then 'Landlords' when active_mode = 'host' then 'Hosts' else 'Seekers' end as name, count(*) as value from profiles where role in ('seeker', 'host', 'landlord') group by 1) x),
    'monthly_revenue', (select coalesce(jsonb_agg(x order by x.month), '[]') from (select to_char(date_trunc('month', paid_at), 'YYYY-MM') as month, sum(amount) as revenue from payments where status = 'paid' and paid_at >= now() - interval '12 months' group by 1) x),
    'funnel', jsonb_build_object(
      'inquiries', (select count(*) from conversations where listing_id is not null and not is_group and created_at >= p_from and created_at < p_to),
      'viewings', (select count(*) from viewing_requests where proposed_at is not null and exists (select 1 from conversations c where c.id = conversation_id and c.created_at >= p_from and c.created_at < p_to)),
      'accepted', (select count(*) from viewing_requests where status = 'accepted' and exists (select 1 from conversations c where c.id = conversation_id and c.created_at >= p_from and c.created_at < p_to))
    )
  ) into res;
  return res;
end $$;

create or replace function admin_heat_points() returns table (kind text, lat float8, lng float8)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'not_allowed'; end if;
  return query
    select 'listing'::text, st_y(location::geometry), st_x(location::geometry) from listings where status = 'published'
    union all
    select 'seeker'::text, (a->>'lat')::float8, (a->>'lng')::float8 from seeker_posts sp, jsonb_array_elements(sp.areas) a where sp.active;
end $$;
grant execute on function admin_metrics, admin_heat_points to authenticated;

-- Expire old listings; list the ones expiring soon so owners can be reminded. Called daily by /api/cron/expire.
create or replace function expire_listings() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update listings set status = 'expired' where status = 'published' and expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function expire_listings() from public, anon, authenticated;

-- Listings stay live for the number of days set in admin settings (default 30), counted from when they go live.
create or replace function set_listing_expiry() returns trigger language plpgsql as $$
declare days int := coalesce((select (value #>> '{}')::int from app_settings where key = 'listing_expiry_days'), 30);
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.expires_at := now() + make_interval(days => days);
    new.renewal_reminded_at := null;
  end if;
  return new;
end $$;
drop trigger if exists listings_expiry on listings;
create trigger listings_expiry before insert or update of status on listings for each row execute function set_listing_expiry();
