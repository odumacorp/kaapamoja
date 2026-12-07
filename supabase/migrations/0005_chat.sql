-- Chat: conversations, viewing requests, roommates, notifications.

alter table conversation_members add column if not exists share_phone boolean not null default false;
alter table conversation_members add column if not exists last_emailed_at timestamptz;
alter table reports alter column reporter_id drop not null;
alter table reports add column if not exists auto_flagged boolean not null default false;

create table if not exists listing_roommates (
  listing_id uuid references listings on delete cascade,
  user_id uuid references profiles on delete cascade,
  primary key (listing_id, user_id)
);
alter table listing_roommates enable row level security;
create policy roommates_read on listing_roommates for select
  using (user_id = auth.uid() or exists (select 1 from listings l where l.id = listing_id and l.owner_id = auth.uid()));

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
create policy push_own on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Nobody can send while either side has blocked the conversation.
create or replace function is_blocked(conv uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = conv and blocked)
$$;
drop policy if exists msg_send on messages;
create policy msg_send on messages for insert with check (sender_id = auth.uid() and is_member(conversation_id) and not is_blocked(conversation_id));

-- Viewing requests are created and answered through functions, so the other side decides.
drop policy if exists view_write on viewing_requests;

-- Message safety: slow down floods, and flag scam wording for the moderators.
create or replace function check_message() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from messages where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'rate_limited';
  end if;
  return new;
end $$;
drop trigger if exists messages_check on messages;
create trigger messages_check before insert on messages for each row execute function check_message();

create or replace function flag_risky_message() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'text' and lower(coalesce(new.body, '')) ~ '(western union|send (me )?(the )?(deposit|money|fee) (first|before|now)|pay before (viewing|you see)|advance fee|mpesa me first|i am abroad|wire transfer)' then
    insert into reports (reporter_id, target_type, target_id, reason, details, auto_flagged)
    values (null, 'message', new.id, 'Auto-flagged: possible scam wording', left(new.body, 300), true);
  end if;
  return new;
end $$;
drop trigger if exists messages_flag on messages;
create trigger messages_flag after insert on messages for each row execute function flag_risky_message();

-- Messages with plain lat/lng for shared locations.
create or replace view messages_view with (security_invoker = true) as
select id, conversation_id, sender_id, kind, body, media_url, created_at,
       case when location is not null then st_y(location::geometry) end as lat,
       case when location is not null then st_x(location::geometry) end as lng
from messages;

create or replace function start_conversation(p_listing uuid, p_other uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  other uuid;
  cid uuid;
  l listings;
  mp profiles;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_listing is not null then
    select * into l from listings where id = p_listing and status = 'published';
    if not found then raise exception 'listing_unavailable'; end if;
    other := l.owner_id;
  else
    other := p_other;
  end if;
  if other is null or other = me then raise exception 'invalid_target'; end if;
  select * into mp from profiles where id = me;
  if p_listing is not null then
    if l.contact_pref = 'verified' and not (mp.phone_verified or mp.id_verified or mp.landlord_verified) then raise exception 'verified_only'; end if;
    if l.contact_pref = 'students' and mp.campus is null then raise exception 'students_only'; end if;
    if l.contact_pref = 'professionals' and mp.occupation is null then raise exception 'professionals_only'; end if;
  end if;
  select c.id into cid from conversations c
   where not c.is_group and c.listing_id is not distinct from p_listing
     and exists (select 1 from conversation_members where conversation_id = c.id and user_id = me)
     and exists (select 1 from conversation_members where conversation_id = c.id and user_id = other)
   limit 1;
  if cid is null then
    insert into conversations (listing_id) values (p_listing) returning id into cid;
    insert into conversation_members (conversation_id, user_id) values (cid, me), (cid, other);
  end if;
  return cid;
end $$;

create or replace function conversation_list() returns table (
  id uuid, listing_id uuid, listing_title text, listing_cover text, is_group boolean,
  other_id uuid, other_name text, other_verified boolean,
  last_body text, last_kind text, last_at timestamptz, unread int
) language sql stable security definer set search_path = public as $$
  select c.id, c.listing_id, l.title,
    (select p.url from listing_photos p where p.listing_id = l.id order by p.is_cover desc, p.position limit 1),
    c.is_group, o.user_id,
    case when c.is_group then coalesce(l.title, 'House chat') else pr.first_name end,
    coalesce(pr.phone_verified or pr.id_verified or pr.landlord_verified, false),
    lm.body, lm.kind, coalesce(lm.created_at, c.created_at),
    (select count(*) from messages m where m.conversation_id = c.id and m.sender_id <> auth.uid() and m.created_at > me.last_read_at)::int
  from conversation_members me
  join conversations c on c.id = me.conversation_id
  left join listings l on l.id = c.listing_id
  left join lateral (select x.user_id from conversation_members x where x.conversation_id = c.id and x.user_id <> auth.uid() order by x.user_id limit 1) o on true
  left join profiles pr on pr.id = o.user_id
  left join lateral (select m.body, m.kind, m.created_at from messages m where m.conversation_id = c.id order by m.created_at desc limit 1) lm on true
  where me.user_id = auth.uid()
  order by coalesce(lm.created_at, c.created_at) desc
$$;

create or replace function unread_total() returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum((select count(*) from messages m where m.conversation_id = me.conversation_id and m.sender_id <> auth.uid() and m.created_at > me.last_read_at)), 0)::int
  from conversation_members me where me.user_id = auth.uid()
$$;

create or replace function request_viewing(p_conv uuid, p_at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare vid uuid; lid uuid;
begin
  if not is_member(p_conv) or is_blocked(p_conv) then raise exception 'not_allowed'; end if;
  if p_at < now() then raise exception 'past_time'; end if;
  select listing_id into lid from conversations where id = p_conv;
  if lid is null then raise exception 'no_listing'; end if;
  insert into viewing_requests (listing_id, conversation_id, requester_id, proposed_at) values (lid, p_conv, auth.uid(), p_at) returning id into vid;
  insert into messages (conversation_id, sender_id, kind, body) values (p_conv, auth.uid(), 'viewing', vid::text);
  return vid;
end $$;

create or replace function respond_viewing(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v viewing_requests;
begin
  select * into v from viewing_requests where id = p_id and status = 'pending';
  if not found or not is_member(v.conversation_id) or v.requester_id = auth.uid() then raise exception 'not_allowed'; end if;
  update viewing_requests set status = case when p_accept then 'accepted' else 'declined' end where id = p_id;
  insert into messages (conversation_id, sender_id, kind, body) values (v.conversation_id, auth.uid(), 'system',
    case when p_accept then 'Viewing accepted' else 'Viewing declined' end);
end $$;

create or replace function shared_phone(p_conv uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare ph text;
begin
  if not is_member(p_conv) then return null; end if;
  if exists (select 1 from conversation_members where conversation_id = p_conv and not share_phone) then return null; end if;
  select pr.phone into ph from conversation_members m join profiles pr on pr.id = m.user_id
   where m.conversation_id = p_conv and m.user_id <> auth.uid() limit 1;
  return ph;
end $$;

-- The host confirms the person they are chatting with as a roommate; everyone confirmed shares a house group chat.
create or replace function confirm_roommate(p_conv uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare lid uuid; other uuid; gid uuid;
begin
  select c.listing_id into lid from conversations c where c.id = p_conv and not c.is_group;
  if lid is null or not exists (select 1 from listings where id = lid and owner_id = auth.uid()) then raise exception 'not_allowed'; end if;
  select user_id into other from conversation_members where conversation_id = p_conv and user_id <> auth.uid() limit 1;
  insert into listing_roommates (listing_id, user_id) values (lid, other) on conflict do nothing;
  select id into gid from conversations where listing_id = lid and is_group limit 1;
  if gid is null then
    insert into conversations (listing_id, is_group) values (lid, true) returning id into gid;
    insert into conversation_members (conversation_id, user_id) values (gid, auth.uid());
    insert into messages (conversation_id, sender_id, kind, body) values (gid, auth.uid(), 'system', 'House chat created');
  end if;
  insert into conversation_members (conversation_id, user_id) values (gid, other) on conflict do nothing;
  return gid;
end $$;

grant execute on function start_conversation, conversation_list, unread_total, request_viewing, respond_viewing, shared_phone, confirm_roommate to authenticated;

-- Private chat photos: only members of the conversation in the path can read them. Path: <user>/<conversation>/<file>.
create policy chat_media_read on storage.objects for select to authenticated
  using (bucket_id = 'chat-media' and case when (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$' then is_member(((storage.foldername(name))[2])::uuid) else false end);

alter publication supabase_realtime add table messages, conversation_members, viewing_requests;
