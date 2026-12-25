-- Urua — row level security and table privileges
-- Rule of thumb: public data is readable, every write is owner-only, event writes go through one RPC.

alter table public.storefronts enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.storefront_events enable row level security;
alter table public.event_throttle enable row level security;

-- ---------------------------------------------------------------------------
-- Table privileges
-- ---------------------------------------------------------------------------

-- Storefronts: anonymous visitors get public columns only. owner_id stays private.
revoke all on table public.storefronts from anon, authenticated;
grant select (
  id, name, slug, bio, whatsapp_number, logo_path, accent, created_at, updated_at
) on table public.storefronts to anon;
grant select, insert, update, delete on table public.storefronts to authenticated;

revoke all on table public.products from anon, authenticated;
grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;

revoke all on table public.product_images from anon, authenticated;
grant select on table public.product_images to anon, authenticated;
grant insert, update, delete on table public.product_images to authenticated;

-- Events are written only by record_storefront_event(); vendors can read their own.
revoke all on table public.storefront_events from anon, authenticated;
grant select on table public.storefront_events to authenticated;

-- Throttle rows are only touched by the security definer function.
revoke all on table public.event_throttle from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storefronts
-- ---------------------------------------------------------------------------

create policy "Storefronts are publicly readable"
  on public.storefronts
  for select
  to anon, authenticated
  using (true);

create policy "Vendors can create their own storefront"
  on public.storefronts
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Vendors can update their own storefront"
  on public.storefronts
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Vendors can delete their own storefront"
  on public.storefronts
  for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------

create policy "Anyone can view visible products"
  on public.products
  for select
  to anon, authenticated
  using (is_visible = true);

create policy "Vendors can view their own products"
  on public.products
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.storefronts s
      where s.id = products.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Vendors can add products to their storefront"
  on public.products
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.storefronts s
      where s.id = products.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Vendors can update their own products"
  on public.products
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.storefronts s
      where s.id = products.storefront_id
        and s.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.storefronts s
      where s.id = products.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Vendors can delete their own products"
  on public.products
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.storefronts s
      where s.id = products.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Product images
-- ---------------------------------------------------------------------------

create policy "Anyone can view images of visible products"
  on public.product_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_images.product_id
        and p.is_visible = true
    )
  );

create policy "Vendors can view images of their products"
  on public.product_images
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.storefronts s
      where s.id = product_images.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Vendors can add images to their products"
  on public.product_images
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.products p
      join public.storefronts s on s.id = p.storefront_id
      where p.id = product_images.product_id
        and p.storefront_id = product_images.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Vendors can update images of their products"
  on public.product_images
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.storefronts s
      where s.id = product_images.storefront_id
        and s.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.products p
      join public.storefronts s on s.id = p.storefront_id
      where p.id = product_images.product_id
        and p.storefront_id = product_images.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

create policy "Vendors can delete images of their products"
  on public.product_images
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.storefronts s
      where s.id = product_images.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Events and throttle
-- ---------------------------------------------------------------------------

create policy "Vendors can view events for their storefront"
  on public.storefront_events
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.storefronts s
      where s.id = storefront_events.storefront_id
        and s.owner_id = (select auth.uid())
    )
  );

-- No insert/update/delete policies exist on purpose:
-- * storefront_events inserts happen only inside record_storefront_event()
-- * event_throttle has RLS enabled with no policies, so only the definer function can touch it
