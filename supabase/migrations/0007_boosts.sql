-- Boosts and M-Pesa payments. Prices live in app_settings.boost_prices and are always read on the server.

alter table payments add column if not exists failure_reason text;
alter table payments add column if not exists paid_at timestamptz;
alter table payments add column if not exists simulated boolean not null default false;

-- Called only by the server (service role) once M-Pesa confirms a payment. Safe to call twice.
create or replace function activate_boost(p_boost uuid) returns void language plpgsql security definer set search_path = public as $$
declare b boosts; base timestamptz;
begin
  select * into b from boosts where id = p_boost for update;
  if not found or b.status = 'active' then return; end if;
  select greatest(coalesce(boosted_until, now()), now()) into base from listings where id = b.listing_id;
  update boosts set status = 'active', starts_at = now(), ends_at = base + make_interval(days => b.days) where id = p_boost;
  update listings set boosted_until = base + make_interval(days => b.days) where id = b.listing_id;
end $$;
revoke execute on function activate_boost(uuid) from public, anon, authenticated;

create policy boosts_staff on boosts for all using (is_staff());
create policy payments_staff on payments for all using (is_staff());
