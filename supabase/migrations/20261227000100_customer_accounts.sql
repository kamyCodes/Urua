-- Private vendor notification preference; never expose it through public storefront reads.
create table public.vendor_preferences (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  chat_email_notifications boolean not null default true
);

alter table public.vendor_preferences enable row level security;
revoke all on table public.vendor_preferences from anon, authenticated;
grant select, insert, update on table public.vendor_preferences to authenticated;

create policy "Vendors can read their own preferences"
  on public.vendor_preferences
  for select
  to authenticated
  using (owner_id = (select auth.uid()));

create policy "Vendors can create their own preferences"
  on public.vendor_preferences
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Vendors can update their own preferences"
  on public.vendor_preferences
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

insert into public.vendor_preferences (owner_id)
select owner_id from public.storefronts
on conflict (owner_id) do nothing;

create function public.get_vendor_chat_notification_target(p_thread_id uuid)
returns table (shop_name text, recipient_email text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.name, s.public_contact_email
  from public.chat_threads t
  join public.storefronts s on s.id = t.storefront_id
  left join public.vendor_preferences v on v.owner_id = s.owner_id
  where t.id = p_thread_id
    and (t.customer_id = (select auth.uid()) or s.owner_id = (select auth.uid()))
    and coalesce(v.chat_email_notifications, true)
    and s.public_contact_email is not null;
$$;

revoke all on function public.get_vendor_chat_notification_target(uuid) from public, anon;
grant execute on function public.get_vendor_chat_notification_target(uuid) to authenticated;

create function public.delete_my_account()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'An authenticated user is required' using errcode = '28000';
  end if;

  delete from auth.users
   where id = v_user_id;

  if not found then
    raise exception 'The current account could not be deleted';
  end if;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
