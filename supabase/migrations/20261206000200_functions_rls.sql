-- Functions, triggers, Row Level Security and grants

-- Profile row for every new auth user (role is never taken from user metadata)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to service_role;

-- Default assistant settings for every new business
create or replace function public.handle_new_business()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.assistant_settings (business_id) values (new.id) on conflict (business_id) do nothing;
  return new;
end $$;

create trigger on_business_created after insert on public.businesses
  for each row execute function public.handle_new_business();
revoke all on function public.handle_new_business() from public, anon, authenticated;
grant execute on function public.handle_new_business() to service_role;

-- Atomic per-customer rate limit (fixed one-minute window).
-- The single INSERT .. ON CONFLICT DO UPDATE .. WHERE is atomic: concurrent calls
-- cannot exceed p_limit. Returns true if a reply slot was granted.
create or replace function public.consume_reply_quota(p_business_id uuid, p_customer_phone text, p_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  p_limit := least(greatest(coalesce(p_limit, 1), 1), 5);
  insert into public.rate_limits as r (business_id, customer_phone, window_start, reply_count)
  values (p_business_id, p_customer_phone, date_trunc('minute', now()), 1)
  on conflict (business_id, customer_phone, window_start)
  do update set reply_count = r.reply_count + 1
  where r.reply_count < p_limit
  returning reply_count into v_count;
  return v_count is not null;
end $$;

-- Atomically claim an event for processing (idempotency + retry guard)
create or replace function public.claim_processing_event(p_wamid text, p_max_attempts int default 5)
returns setof public.processing_events language sql security definer set search_path = public as $$
  update public.processing_events
  set status = 'processing', attempts = attempts + 1
  where whatsapp_message_id = p_wamid
    and attempts < p_max_attempts
    and (
      status in ('pending', 'failed')
      or (status = 'processing' and updated_at < now() - interval '2 minutes')
    )
  returning *;
$$;

revoke execute on function public.consume_reply_quota(uuid, text, int) from public, anon, authenticated;
revoke execute on function public.claim_processing_event(text, int) from public, anon, authenticated;
grant execute on function public.consume_reply_quota(uuid, text, int) to service_role;
grant execute on function public.claim_processing_event(text, int) to service_role;

-- Ownership helper used by RLS policies
create or replace function public.owns_business(b uuid)
returns boolean language sql stable security invoker set search_path = public as $$
  select exists (select 1 from public.businesses where id = b and owner_id = auth.uid());
$$;
revoke execute on function public.owns_business(uuid) from public, anon;
grant execute on function public.owns_business(uuid) to authenticated;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.assistant_settings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.processing_events enable row level security; -- no policies: service role only
alter table public.rate_limits enable row level security;       -- no policies: service role only

create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy businesses_select_own on public.businesses for select to authenticated using (owner_id = (select auth.uid()));
create policy businesses_insert_own on public.businesses for insert to authenticated with check (owner_id = (select auth.uid()));
create policy businesses_update_own on public.businesses for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy settings_select_own on public.assistant_settings for select to authenticated using ((select public.owns_business(business_id)));
create policy settings_update_own on public.assistant_settings for update to authenticated
  using ((select public.owns_business(business_id))) with check ((select public.owns_business(business_id)));

create policy conversations_select_own on public.conversations for select to authenticated using ((select public.owns_business(business_id)));
create policy messages_select_own on public.messages for select to authenticated using ((select public.owns_business(business_id)));

-- Column-level grants: the browser can never write WhatsApp identifiers or verification
-- (prevents claiming another tenant's phone_number_id), role, or message data.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

grant select on public.businesses to authenticated;
grant insert (owner_id, business_name, business_category, country, whatsapp_phone_number, business_knowledge, onboarding_completed)
  on public.businesses to authenticated;
grant update (business_name, business_category, country, whatsapp_phone_number, business_knowledge, assistant_active, onboarding_completed)
  on public.businesses to authenticated;

grant select on public.assistant_settings to authenticated;
grant update (response_language, response_tone, max_replies_per_minute) on public.assistant_settings to authenticated;

grant select on public.conversations to authenticated;
grant select on public.messages to authenticated;
