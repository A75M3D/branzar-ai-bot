-- Tighten application-controlled limits and enforce knowledge before activation.
begin;

update public.assistant_settings set max_replies_per_minute = 5 where max_replies_per_minute > 5;
alter table public.assistant_settings drop constraint if exists assistant_settings_max_replies_per_minute_check;
alter table public.assistant_settings add constraint assistant_settings_max_replies_per_minute_check check (max_replies_per_minute between 1 and 5);

alter table public.businesses drop constraint if exists assistant_requires_whatsapp;
alter table public.businesses add constraint assistant_requires_whatsapp check (
  not assistant_active or (
    whatsapp_phone_number_id is not null
    and whatsapp_business_account_id is not null
    and whatsapp_verified_at is not null
    and char_length(trim(business_knowledge)) >= 10
  )
);

alter table public.processing_events drop constraint if exists processing_events_status_check;
alter table public.processing_events add constraint processing_events_status_check
  check (status in ('pending', 'processing', 'done', 'skipped', 'rate_limited', 'failed', 'dead', 'delivery_unknown'));
alter table public.processing_events add column if not exists delivery_state text not null default 'not_started';
alter table public.processing_events add column if not exists delivery_started_at timestamptz;
alter table public.processing_events drop constraint if exists processing_events_delivery_state_check;
alter table public.processing_events add constraint processing_events_delivery_state_check
  check (delivery_state in ('not_started', 'sending', 'sent', 'unknown'));

-- A webhook message may be large; API validation is bounded in the Edge Function too.
create index if not exists messages_business_conversation_created_idx
  on public.messages (business_id, conversation_id, created_at desc);

commit;
