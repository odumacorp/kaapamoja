-- Kaa Pamoja schema. Every seeded row carries is_seed = true so it can be wiped with one command.
create extension if not exists postgis;
create extension if not exists pgcrypto;

create type user_role as enum ('seeker', 'host', 'landlord', 'admin', 'moderator');
create type listing_type as enum ('shared_room', 'landlord_unit');
create type listing_status as enum ('draft', 'pending', 'published', 'paused', 'filled', 'expired', 'hidden');
create type split_method as enum ('equal', 'by_room', 'percent', 'fixed');
create type gender_pref as enum ('any', 'women', 'men', 'mixed');
create type contact_pref as enum ('everyone', 'verified', 'students', 'professionals');
create type house_type as enum ('bedsitter', 'studio', '1br', '2br', '3br_plus', 'maisonette');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role user_role not null default 'seeker',
  active_mode text not null default 'seeker' check (active_mode in ('seeker', 'host')),
  first_name text,
  photo_url text,
  age_range text,
  gender text,
  occupation text,
  campus text,
  bio text,
  habits jsonb not null default '{}',
  home_area text,
  budget_min int,
  budget_max int,
  property_type house_type,
  phone text,
  phone_verified boolean not null default false,
  id_verified boolean not null default false,
  landlord_verified boolean not null default false,
  onboarded boolean not null default false,
  suspended boolean not null default false,
  permissions text[] not null default '{}',
  locale text not null default 'en',
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);

create table listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  type listing_type not null default 'shared_room',
  status listing_status not null default 'draft',
  title text not null,
  description text,
  area text,
  address text,
  location geography(point, 4326) not null,
  public_exact boolean not null default false,
  house house_type,
  furnished boolean not null default false,
  available_from date,
  total_rent int not null check (total_rent >= 0),
  deposit int,
  utilities jsonb not null default '{}',
  utilities_split_separately boolean not null default false,
  people_total int not null default 2,
  spots_open int not null default 1,
  split split_method not null default 'equal',
  rooms jsonb not null default '[]',
  rules jsonb not null default '{}',
  rules_text text,
  gender_pref gender_pref not null default 'any',
  contact_pref contact_pref not null default 'everyone',
  amenities text[] not null default '{}',
  featured boolean not null default false,
  boosted_until timestamptz,
  expires_at timestamptz default (now() + interval '30 days'),
  views int not null default 0,
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_loc_idx on listings using gist (location);
create index listings_status_idx on listings (status, created_at desc);

create table listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings on delete cascade,
  url text not null,
  blur_data text,
  image_hash text,
  position int not null default 0,
  is_cover boolean not null default false,
  is_seed boolean not null default false
);

create table seeker_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  budget_max int,
  areas jsonb not null default '[]',
  move_in date,
  habits jsonb not null default '{}',
  bio text,
  active boolean not null default true,
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);

create table nearby_places (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings on delete cascade,
  category text not null,
  name text not null,
  location geography(point, 4326) not null,
  note text,
  source text not null default 'osm' check (source in ('osm', 'owner')),
  is_seed boolean not null default false
);

create table favourites (
  user_id uuid references profiles on delete cascade,
  listing_id uuid references listings on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  name text,
  filters jsonb not null,
  alerts boolean not null default true,
  created_at timestamptz not null default now()
);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references listings on delete set null,
  is_group boolean not null default false,
  phone_shared boolean not null default false,
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);
create table conversation_members (
  conversation_id uuid references conversations on delete cascade,
  user_id uuid references profiles on delete cascade,
  last_read_at timestamptz not null default now(),
  blocked boolean not null default false,
  primary key (conversation_id, user_id)
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id uuid not null references profiles on delete cascade,
  kind text not null default 'text' check (kind in ('text', 'photo', 'location', 'viewing', 'system')),
  body text,
  media_url text,
  location geography(point, 4326),
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_conv_idx on messages (conversation_id, created_at);

create table viewing_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings on delete cascade,
  conversation_id uuid references conversations on delete cascade,
  requester_id uuid not null references profiles on delete cascade,
  proposed_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  is_seed boolean not null default false
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles on delete cascade,
  target_type text not null check (target_type in ('listing', 'profile', 'message')),
  target_id uuid not null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'resolved', 'banned', 'dismissed')),
  created_at timestamptz not null default now()
);

create table verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  kind text not null check (kind in ('id', 'business')),
  document_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason text,
  reviewed_by uuid references profiles,
  created_at timestamptz not null default now()
);

create table boosts (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings on delete cascade,
  days int not null check (days in (3, 7, 30)),
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'active', 'ended', 'failed')),
  is_seed boolean not null default false
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles,
  boost_id uuid references boosts,
  amount int not null,
  phone text,
  checkout_request_id text unique,
  mpesa_receipt text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  created_at timestamptz not null default now()
);
create table price_history (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings on delete cascade,
  old_price int,
  new_price int not null,
  changed_at timestamptz not null default now()
);

create table landing_content (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table faqs (id uuid primary key default gen_random_uuid(), question text not null, answer text not null, position int not null default 0, published boolean not null default true);
create table testimonials (id uuid primary key default gen_random_uuid(), name text not null, role text, quote text not null, published boolean not null default false);
create table page_events (id bigint generated always as identity primary key, path text not null, event text not null, target text, session_id text, created_at timestamptz not null default now());
create table admin_audit_log (id bigint generated always as identity primary key, admin_id uuid references profiles, action text not null, target text, meta jsonb, created_at timestamptz not null default now());
create table app_settings (key text primary key, value jsonb not null);

insert into app_settings (key, value) values
  ('stats_threshold', '{"rooms": 50, "areas": 8}'),
  ('show_store_badges', 'false'),
  ('boost_prices', '{"3": 300, "7": 600, "30": 2000}'),
  ('max_photos', '15'),
  ('listing_expiry_days', '30');

-- Create a profile row whenever someone signs up.
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, phone, first_name)
  values (new.id, new.phone, coalesce(new.raw_user_meta_data->>'first_name', null))
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- One command to remove all demo data before launch: select wipe_seed_data();
create function wipe_seed_data() returns void language plpgsql security definer as $$
begin
  delete from messages where is_seed;
  delete from viewing_requests where is_seed;
  delete from conversations where is_seed;
  delete from listing_photos where is_seed;
  delete from nearby_places where is_seed;
  delete from boosts where is_seed;
  delete from seeker_posts where is_seed;
  delete from listings where is_seed;
  delete from auth.users where id in (select id from profiles where is_seed);
  delete from profiles where is_seed;
end $$;
