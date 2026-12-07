-- Row Level Security. Admin and moderator checks use is_staff().
create function is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'moderator') and not suspended)
$$;
create function is_member(conv uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = conv and user_id = auth.uid())
$$;

alter table profiles enable row level security;
alter table listings enable row level security;
alter table listing_photos enable row level security;
alter table seeker_posts enable row level security;
alter table nearby_places enable row level security;
alter table favourites enable row level security;
alter table saved_searches enable row level security;
alter table conversations enable row level security;
alter table conversation_members enable row level security;
alter table messages enable row level security;
alter table viewing_requests enable row level security;
alter table reports enable row level security;
alter table verifications enable row level security;
alter table boosts enable row level security;
alter table payments enable row level security;
alter table price_history enable row level security;
alter table landing_content enable row level security;
alter table faqs enable row level security;
alter table testimonials enable row level security;
alter table page_events enable row level security;
alter table admin_audit_log enable row level security;
alter table app_settings enable row level security;

-- Profiles: anyone can read the public card; people edit only their own row, and cannot promote themselves.
create policy profiles_read on profiles for select using (true);
create policy profiles_update on profiles for update using (id = auth.uid() or is_staff())
  with check (
    is_staff() or (id = auth.uid() and role in ('seeker', 'host', 'landlord') and not suspended
      and not phone_verified and not id_verified and not landlord_verified)
  );

-- Listings: published ones are public; owners manage their own; staff manage all.
create policy listings_read on listings for select using (status = 'published' or owner_id = auth.uid() or is_staff());
create policy listings_write on listings for all using (owner_id = auth.uid() or is_staff()) with check (owner_id = auth.uid() or is_staff());
create policy photos_read on listing_photos for select using (exists (select 1 from listings l where l.id = listing_id and (l.status = 'published' or l.owner_id = auth.uid() or is_staff())));
create policy photos_write on listing_photos for all using (exists (select 1 from listings l where l.id = listing_id and (l.owner_id = auth.uid() or is_staff())));
create policy places_read on nearby_places for select using (true);
create policy places_write on nearby_places for all using (exists (select 1 from listings l where l.id = listing_id and (l.owner_id = auth.uid() or is_staff())));
create policy history_read on price_history for select using (true);

create policy seekers_read on seeker_posts for select using (active or user_id = auth.uid());
create policy seekers_write on seeker_posts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy fav_own on favourites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy saved_own on saved_searches for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Chat: only members see a conversation.
create policy conv_read on conversations for select using (is_member(id) or is_staff());
create policy members_read on conversation_members for select using (user_id = auth.uid() or is_member(conversation_id));
create policy members_update on conversation_members for update using (user_id = auth.uid());
create policy msg_read on messages for select using (is_member(conversation_id));
create policy msg_send on messages for insert with check (sender_id = auth.uid() and is_member(conversation_id));
create policy view_read on viewing_requests for select using (is_member(conversation_id) or requester_id = auth.uid());
create policy view_write on viewing_requests for all using (requester_id = auth.uid() or is_member(conversation_id));

create policy reports_insert on reports for insert with check (reporter_id = auth.uid());
create policy reports_staff on reports for select using (is_staff() or reporter_id = auth.uid());
create policy reports_staff_update on reports for update using (is_staff());

create policy verif_own on verifications for select using (user_id = auth.uid() or is_staff());
create policy verif_insert on verifications for insert with check (user_id = auth.uid());
create policy verif_staff on verifications for update using (is_staff());

create policy boosts_read on boosts for select using (exists (select 1 from listings l where l.id = listing_id and (l.owner_id = auth.uid() or is_staff())));
create policy payments_read on payments for select using (user_id = auth.uid() or is_staff());

-- Public content
create policy content_read on landing_content for select using (true);
create policy faqs_read on faqs for select using (published or is_staff());
create policy testimonials_read on testimonials for select using (published or is_staff());
create policy content_staff on landing_content for all using (is_staff());
create policy faqs_staff on faqs for all using (is_staff());
create policy testimonials_staff on testimonials for all using (is_staff());
create policy settings_read on app_settings for select using (true);
create policy settings_staff on app_settings for all using (is_staff());
create policy events_insert on page_events for insert with check (true);
create policy events_staff on page_events for select using (is_staff());
create policy audit_staff on admin_audit_log for select using (is_staff());

-- Storage buckets (public photos, private verification documents)
insert into storage.buckets (id, name, public) values ('listing-photos', 'listing-photos', true), ('avatars', 'avatars', true), ('verification-docs', 'verification-docs', false), ('chat-media', 'chat-media', false) on conflict do nothing;
create policy photos_upload on storage.objects for insert to authenticated with check (bucket_id in ('listing-photos', 'avatars', 'chat-media') and (storage.foldername(name))[1] = auth.uid()::text);
create policy docs_upload on storage.objects for insert to authenticated with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy docs_read on storage.objects for select using (bucket_id = 'verification-docs' and ((storage.foldername(name))[1] = auth.uid()::text or is_staff()));
create policy public_media_read on storage.objects for select using (bucket_id in ('listing-photos', 'avatars'));
