create table public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  storefront_id uuid not null references public.storefronts (id) on delete cascade,
  customer_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  status text not null default 'open',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chat_threads_status_allowed check (status in ('open', 'closed')),
  constraint chat_threads_unique_participants unique (storefront_id, customer_id)
);

create index chat_threads_storefront_latest_idx
  on public.chat_threads (storefront_id, last_message_at desc);
create index chat_threads_customer_latest_idx
  on public.chat_threads (customer_id, last_message_at desc);

create table public.chat_messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references public.chat_threads (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  constraint chat_messages_body_length check (
    char_length(body) between 1 and 2000
  )
);

create index chat_messages_thread_latest_idx
  on public.chat_messages (thread_id, created_at desc);

create trigger chat_threads_set_updated_at
  before update on public.chat_threads
  for each row execute function public.set_updated_at();

alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;

revoke all on table public.chat_threads from anon, authenticated;
revoke all on table public.chat_messages from anon, authenticated;

grant select, insert, update on table public.chat_threads to authenticated;
grant select, insert on table public.chat_messages to authenticated;

create policy "Participants can view their threads"
  on public.chat_threads
  for select
  to authenticated
  using (
    customer_id = (select auth.uid())
    or exists (
      select 1
      from public.storefronts s
      where s.id = chat_threads.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Customers can create threads"
  on public.chat_threads
  for insert
  to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1
      from public.storefronts s
      where s.id = chat_threads.storefront_id
    )
  );

create policy "Participants can update threads"
  on public.chat_threads
  for update
  to authenticated
  using (
    customer_id = (select auth.uid())
    or exists (
      select 1
      from public.storefronts s
      where s.id = chat_threads.storefront_id
        and s.owner_id = (select auth.uid())
    )
  )
  with check (
    customer_id = (select auth.uid())
    or exists (
      select 1
      from public.storefronts s
      where s.id = chat_threads.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Participants can view messages"
  on public.chat_messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.chat_threads t
      where t.id = chat_messages.thread_id
        and (
          t.customer_id = (select auth.uid())
          or exists (
            select 1
            from public.storefronts s
            where s.id = t.storefront_id
              and s.owner_id = (select auth.uid())
          )
        )
    )
  );

create policy "Participants can send messages"
  on public.chat_messages
  for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1
      from public.chat_threads t
      where t.id = chat_messages.thread_id
        and t.status = 'open'
        and (
          t.customer_id = (select auth.uid())
          or exists (
            select 1
            from public.storefronts s
            where s.id = t.storefront_id
              and s.owner_id = (select auth.uid())
          )
        )
    )
  );

alter publication supabase_realtime add table public.chat_threads, public.chat_messages;
