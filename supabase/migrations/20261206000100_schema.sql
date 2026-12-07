-- BranZar AI Bot: core schema
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  business_name text not null check (char_length(business_name) between 1 and 120),
  business_category text check (char_length(business_category) <= 80),
  country text check (char_length(country) <= 80),
  whatsapp_phone_number text check (whatsapp_phone_number ~ '^[+]?[0-9]{7,15}$'),
  whatsapp_phone_number_id text unique check (whatsapp_phone_number_id ~ '^[0-9]{5,30}$'),
  whatsapp_business_account_id text check (whatsapp_business_account_id ~ '^[0-9]{5,30}$'),
  whatsapp_verified_at timestamptz,
  business_knowledge text not null default '' check (char_length(business_knowledge) <= 20000),
  assistant_active boolean not null default false,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assistant_requires_whatsapp check (
    not assistant_active or (whatsapp_phone_number_id is not null and whatsapp_business_account_id is not null and whatsapp_verified_at is not null and char_length(trim(business_knowledge)) >= 10)
  )
);
create trigger businesses_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();

create table public.assistant_settings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  response_language text not null default 'ar' check (response_language in ('ar', 'en', 'auto')),
  response_tone text not null default 'friendly' check (response_tone in ('friendly', 'professional', 'brief')),
  max_replies_per_minute int not null default 5 check (max_replies_per_minute between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger assistant_settings_updated_at before update on public.assistant_settings
  for each row execute function public.set_updated_at();

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_phone text not null check (char_length(customer_phone) between 5 and 30),
  last_message text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (business_id, customer_phone),
  unique (id, business_id)
);
create index conversations_business_last_idx on public.conversations (business_id, last_message_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  conversation_id uuid not null,
  customer_phone text not null,
  direction text not null check (direction in ('incoming', 'outgoing')),
  message_text text not null check (char_length(message_text) <= 5000),
  whatsapp_message_id text unique,
  created_at timestamptz not null default now(),
  -- a message can only belong to a conversation of the SAME business
  foreign key (conversation_id, business_id) references public.conversations (id, business_id) on delete cascade
);
create index messages_conversation_idx on public.messages (conversation_id, created_at desc);
create index messages_business_direction_idx on public.messages (business_id, direction);

create table public.processing_events (
  id uuid primary key default gen_random_uuid(),
  whatsapp_message_id text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'done', 'skipped', 'rate_limited', 'failed', 'dead', 'delivery_unknown')),
  attempts int not null default 0,
  last_error text,
  payload jsonb not null,
  reply_wamid text,
  reply_text text,
  delivery_state text not null default 'not_started'
    check (delivery_state in ('not_started', 'sending', 'sent', 'unknown')),
  delivery_started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index processing_events_retry_idx on public.processing_events (status, updated_at)
  where status in ('pending', 'failed', 'processing');
create trigger processing_events_updated_at before update on public.processing_events
  for each row execute function public.set_updated_at();

create table public.rate_limits (
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_phone text not null,
  window_start timestamptz not null,
  reply_count int not null default 0,
  primary key (business_id, customer_phone, window_start)
);
