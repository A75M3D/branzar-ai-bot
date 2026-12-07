begin;

alter table public.businesses drop constraint if exists assistant_requires_whatsapp;
alter table public.businesses add constraint assistant_requires_whatsapp check (
  not assistant_active or (
    whatsapp_phone_number_id is not null
    and whatsapp_business_account_id is not null
    and whatsapp_verified_at is not null
    and char_length(trim(business_knowledge)) >= 10
  )
);

commit;
