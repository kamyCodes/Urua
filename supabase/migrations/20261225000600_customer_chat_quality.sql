alter table public.storefronts
  add column service_area text not null default '',
  add column delivery_info text not null default '',
  add column public_contact_email text;

alter table public.storefronts
  add constraint storefronts_service_area_length check (char_length(service_area) <= 100),
  add constraint storefronts_delivery_info_length check (char_length(delivery_info) <= 280),
  add constraint storefronts_public_contact_email_format check (
    public_contact_email is null
    or public_contact_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  );

grant select (service_area, delivery_info, public_contact_email) on public.storefronts to anon;

alter table public.chat_threads
  add column customer_email text,
  add column customer_email_notifications boolean not null default false,
  add column customer_last_read_at timestamptz,
  add column vendor_last_read_at timestamptz,
  add column last_message_sender_id uuid references auth.users (id) on delete set null;

alter table public.chat_threads
  add constraint chat_threads_customer_email_format check (
    customer_email is null
    or customer_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  );

revoke update on table public.chat_threads from authenticated;
grant update (customer_email_notifications, customer_last_read_at, vendor_last_read_at)
  on table public.chat_threads to authenticated;

create or replace function public.guard_chat_thread_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  storefront_owner uuid;
begin
  if new.id is distinct from old.id
    or new.storefront_id is distinct from old.storefront_id
    or new.customer_id is distinct from old.customer_id
    or new.product_id is distinct from old.product_id
    or new.customer_email is distinct from old.customer_email
    or new.status is distinct from old.status
    or (
      (
        new.last_message_at is distinct from old.last_message_at
        or new.last_message_sender_id is distinct from old.last_message_sender_id
      )
      and current_setting('app.chat_touching', true) is distinct from 'true'
    )
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Chat thread identity and state are immutable to participants';
  end if;

  select s.owner_id into storefront_owner
  from public.storefronts s
  where s.id = old.storefront_id;

  if (select auth.uid()) = old.customer_id then
    if new.vendor_last_read_at is distinct from old.vendor_last_read_at then
      raise exception 'Customers cannot update vendor read state';
    end if;
  elsif (select auth.uid()) = storefront_owner then
    if new.customer_last_read_at is distinct from old.customer_last_read_at then
      raise exception 'Vendors cannot update customer read state';
    end if;
    if new.customer_email_notifications is distinct from old.customer_email_notifications then
      raise exception 'Vendors cannot update customer notification preference';
    end if;
  else
    raise exception 'Only conversation participants can update read state';
  end if;

  return new;
end;
$$;

create trigger chat_threads_guard_update
  before update on public.chat_threads
  for each row execute function public.guard_chat_thread_update();

create or replace function public.touch_chat_thread_after_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('app.chat_touching', 'true', true);
  update public.chat_threads
  set last_message_at = new.created_at,
      last_message_sender_id = new.sender_id
  where id = new.thread_id;
  perform set_config('app.chat_touching', 'false', true);
  return new;
end;
$$;

create trigger chat_messages_touch_thread
  after insert on public.chat_messages
  for each row execute function public.touch_chat_thread_after_message();

drop policy if exists "Customers can create threads" on public.chat_threads;
create policy "Customers can create threads"
  on public.chat_threads
  for insert
  to authenticated
  with check (
    customer_id = (select auth.uid())
    and customer_email = (select auth.jwt() ->> 'email')
    and exists (
      select 1
      from public.storefronts s
      where s.id = chat_threads.storefront_id
        and s.owner_id <> (select auth.uid())
    )
    and (
      product_id is null
      or exists (
        select 1
        from public.products p
        where p.id = chat_threads.product_id
          and p.storefront_id = chat_threads.storefront_id
          and p.is_visible = true
      )
    )
  );

create table public.storefront_reports (
  id bigint generated always as identity primary key,
  storefront_id uuid not null references public.storefronts (id) on delete cascade,
  thread_id uuid references public.chat_threads (id) on delete set null,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null,
  details text not null default '',
  created_at timestamptz not null default now(),
  constraint storefront_reports_reason_allowed check (
    reason in ('misleading', 'unsafe', 'spam', 'other')
  ),
  constraint storefront_reports_details_length check (char_length(details) <= 1000),
  constraint storefront_reports_unique_reporter unique (storefront_id, reporter_id)
);

alter table public.storefront_reports enable row level security;
revoke all on table public.storefront_reports from anon, authenticated;
grant insert on table public.storefront_reports to authenticated;
grant select on table public.storefront_reports to authenticated;

create policy "Customers can report another storefront"
  on public.storefront_reports
  for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and exists (
      select 1 from public.storefronts s
      where s.id = storefront_reports.storefront_id
        and s.owner_id <> (select auth.uid())
    )
    and (
      thread_id is null
      or exists (
        select 1 from public.chat_threads t
        where t.id = storefront_reports.thread_id
          and t.storefront_id = storefront_reports.storefront_id
          and t.customer_id = (select auth.uid())
      )
    )
  );

create policy "Store owners can view reports about their storefront"
  on public.storefront_reports
  for select
  to authenticated
  using (
    exists (
      select 1 from public.storefronts s
      where s.id = storefront_reports.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );
