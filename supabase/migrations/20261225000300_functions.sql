-- Urua — database functions
-- 1. record_storefront_event: anonymous, rate-limited event capture
-- 2. get_storefront_analytics: one round trip for the vendor dashboard
-- 3. save_product: atomic product + ordered images (create or update)

-- ---------------------------------------------------------------------------
-- 1. Event capture
-- ---------------------------------------------------------------------------

create or replace function public.record_storefront_event(
  p_slug text,
  p_product_id uuid,
  p_event_type text,
  p_throttle_key text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_storefront_id uuid;
  v_product_id uuid;
  v_window timestamptz := pg_catalog.to_timestamp(
    pg_catalog.floor(extract(epoch from pg_catalog.now()) / 600) * 600
  );
  v_count integer;
  v_limit constant integer := 60; -- events per hashed visitor key per 10-minute window
begin
  if p_event_type is null or p_event_type not in ('storefront_view', 'product_view', 'whatsapp_tap') then
    return false;
  end if;

  if p_throttle_key is null or p_throttle_key !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  if p_slug is null or char_length(p_slug) > 64 then
    return false;
  end if;

  select s.id
    into v_storefront_id
    from public.storefronts s
   where s.slug = p_slug;

  if v_storefront_id is null then
    return false;
  end if;

  if p_event_type = 'storefront_view' then
    v_product_id := null;
  elsif p_event_type = 'product_view' then
    if p_product_id is null then
      return false;
    end if;

    select p.id
      into v_product_id
      from public.products p
     where p.id = p_product_id
       and p.storefront_id = v_storefront_id
       and p.is_visible = true;

    if v_product_id is null then
      return false;
    end if;
  else
    -- whatsapp_tap: p_product_id is optional (the sticky shop button has no product)
    if p_product_id is not null then
      select p.id
        into v_product_id
        from public.products p
       where p.id = p_product_id
         and p.storefront_id = v_storefront_id
         and p.is_visible = true;

      if v_product_id is null then
        return false;
      end if;
    end if;
  end if;

  insert into public.event_throttle as et (throttle_key, window_start, count)
  values (p_throttle_key, v_window, 1)
  on conflict (throttle_key, window_start)
  do update set count = et.count + 1
  returning et.count into v_count;

  if v_count > v_limit then
    return false;
  end if;

  insert into public.storefront_events (storefront_id, product_id, type)
  values (v_storefront_id, v_product_id, p_event_type);

  -- Occasional cleanup keeps the throttle table small without a cron job.
  if random() < 0.01 then
    delete from public.event_throttle old where old.window_start < now() - interval '1 day';
  end if;

  return true;
end;
$$;

revoke all on function public.record_storefront_event(text, uuid, text, text) from public;
grant execute on function public.record_storefront_event(text, uuid, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Dashboard analytics
-- Security invoker: RLS on storefront_events and products limits rows to the caller.
-- ---------------------------------------------------------------------------

create or replace function public.get_storefront_analytics(p_storefront_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select
      ((now() at time zone 'Africa/Lagos')::date - 6) as first_day,
      (now() at time zone 'Africa/Lagos')::date as today
  ),
  days as (
    select generate_series(b.first_day, b.today, interval '1 day')::date as day
    from bounds b
  ),
  view_counts as (
    select
      (e.created_at at time zone 'Africa/Lagos')::date as day,
      count(*)::integer as views
    from public.storefront_events e
    where e.storefront_id = p_storefront_id
      and e.type = 'storefront_view'
    group by 1
  ),
  tap_counts as (
    select e.product_id, count(*)::integer as taps
    from public.storefront_events e
    where e.storefront_id = p_storefront_id
      and e.type = 'whatsapp_tap'
      and e.product_id is not null
    group by e.product_id
  ),
  product_taps as (
    -- Only products that have at least one WhatsApp tap. The dashboard shows an
    -- empty state until the first tap arrives.
    select
      p.id,
      p.name,
      p.position,
      t.taps
    from public.products p
    join tap_counts t on t.product_id = p.id
    where p.storefront_id = p_storefront_id
  )
  select jsonb_build_object(
    'total_views', (
      select count(*)::integer
      from public.storefront_events e
      where e.storefront_id = p_storefront_id and e.type = 'storefront_view'
    ),
    'total_taps', (
      select count(*)::integer
      from public.storefront_events e
      where e.storefront_id = p_storefront_id and e.type = 'whatsapp_tap'
    ),
    'views_last_7_days', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'views', coalesce(v.views, 0)
        )
        order by d.day
      )
      from days d
      left join view_counts v on v.day = d.day
    ), '[]'::jsonb),
    'taps_by_product', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'product_id', pt.id,
          'product_name', pt.name,
          'taps', pt.taps
        )
        order by pt.taps desc, pt.position asc, pt.name asc
      )
      from product_taps pt
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.get_storefront_analytics(uuid) from public;
grant execute on function public.get_storefront_analytics(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Atomic product save
-- Create when p_product_id is null, update otherwise. Images are replaced in order.
-- Security invoker: RLS policies still apply to every statement inside.
-- ---------------------------------------------------------------------------

create or replace function public.save_product(
  p_product_id uuid,
  p_storefront_id uuid,
  p_name text,
  p_description text,
  p_price_naira integer,
  p_in_stock boolean,
  p_images jsonb
)
returns uuid
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_storefront_id uuid;
  v_product_id uuid;
  v_position integer;
  v_img jsonb;
  v_idx integer := 0;
  v_count integer;
  v_prefix text;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if p_images is null or jsonb_typeof(p_images) <> 'array' then
    raise exception 'At least one image is required' using errcode = '22023';
  end if;

  v_count := jsonb_array_length(p_images);
  if v_count < 1 or v_count > 6 then
    raise exception 'Products need between 1 and 6 images' using errcode = '22023';
  end if;

  v_prefix := v_uid::text || '/products/';

  if p_product_id is null then
    if p_storefront_id is null then
      raise exception 'Storefront is required' using errcode = '22023';
    end if;

    select s.id
      into v_storefront_id
      from public.storefronts s
     where s.id = p_storefront_id
       and s.owner_id = v_uid;

    if v_storefront_id is null then
      raise exception 'Storefront not found' using errcode = 'P0002';
    end if;

    select coalesce(max(p.position), -1) + 1
      into v_position
      from public.products p
     where p.storefront_id = v_storefront_id;

    insert into public.products (storefront_id, name, description, price_naira, in_stock, is_visible, position)
    values (v_storefront_id, p_name, p_description, p_price_naira, p_in_stock, true, v_position)
    returning id into v_product_id;
  else
    select p.id, p.storefront_id
      into v_product_id, v_storefront_id
      from public.products p
      join public.storefronts s on s.id = p.storefront_id
     where p.id = p_product_id
       and s.owner_id = v_uid;

    if v_product_id is null then
      raise exception 'Product not found' using errcode = 'P0002';
    end if;

    update public.products p
       set name = p_name,
           description = p_description,
           price_naira = p_price_naira,
           in_stock = p_in_stock
     where p.id = v_product_id;

    delete from public.product_images pi where pi.product_id = v_product_id;
  end if;

  for v_img in select value from jsonb_array_elements(p_images) loop
    -- Image files must live under the caller's own storage folder.
    if v_img->>'pathSm' is null
       or v_img->>'pathMd' is null
       or v_img->>'pathLg' is null
       or not (v_img->>'pathSm' like v_prefix || '%')
       or not (v_img->>'pathMd' like v_prefix || '%')
       or not (v_img->>'pathLg' like v_prefix || '%') then
      raise exception 'Invalid image path' using errcode = '42501';
    end if;

    insert into public.product_images
      (product_id, storefront_id, path_sm, path_md, path_lg, width, height, position)
    values
      (v_product_id, v_storefront_id, v_img->>'pathSm', v_img->>'pathMd', v_img->>'pathLg',
       (v_img->>'width')::integer, (v_img->>'height')::integer, v_idx);

    v_idx := v_idx + 1;
  end loop;

  return v_product_id;
end;
$$;

revoke all on function public.save_product(uuid, uuid, text, text, integer, boolean, jsonb) from public;
grant execute on function public.save_product(uuid, uuid, text, text, integer, boolean, jsonb) to authenticated;
