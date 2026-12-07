-- Lock down helper/trigger RPC execution, optimize RLS plans and cover the composite FK.
begin;

alter function public.set_updated_at() set search_path = public;

revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to service_role;
revoke all on function public.handle_new_business() from public, anon, authenticated;
grant execute on function public.handle_new_business() to service_role;

create or replace function public.owns_business(b uuid)
returns boolean language sql stable security invoker set search_path = public as $$
  select exists (select 1 from public.businesses where id = b and owner_id = (select auth.uid()));
$$;
revoke execute on function public.owns_business(uuid) from public, anon;
grant execute on function public.owns_business(uuid) to authenticated;

-- Replace policies to evaluate the JWT identity once per statement rather than per row.
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists businesses_select_own on public.businesses;
drop policy if exists businesses_insert_own on public.businesses;
drop policy if exists businesses_update_own on public.businesses;
create policy businesses_select_own on public.businesses for select to authenticated using (owner_id = (select auth.uid()));
create policy businesses_insert_own on public.businesses for insert to authenticated with check (owner_id = (select auth.uid()));
create policy businesses_update_own on public.businesses for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists settings_select_own on public.assistant_settings;
drop policy if exists settings_update_own on public.assistant_settings;
create policy settings_select_own on public.assistant_settings for select to authenticated using ((select public.owns_business(business_id)));
create policy settings_update_own on public.assistant_settings for update to authenticated
  using ((select public.owns_business(business_id))) with check ((select public.owns_business(business_id)));

drop policy if exists conversations_select_own on public.conversations;
drop policy if exists messages_select_own on public.messages;
create policy conversations_select_own on public.conversations for select to authenticated using ((select public.owns_business(business_id)));
create policy messages_select_own on public.messages for select to authenticated using ((select public.owns_business(business_id)));

create index if not exists messages_conversation_business_fk_idx
  on public.messages (conversation_id, business_id);

commit;
