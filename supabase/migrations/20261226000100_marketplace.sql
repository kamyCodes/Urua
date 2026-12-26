alter table public.products
  add column category text not null default 'other',
  add constraint products_category_allowed check (
    category in (
      'fashion-accessories',
      'beauty-personal-care',
      'home-living',
      'food-drinks',
      'art-crafts',
      'electronics',
      'kids-baby',
      'other'
    )
  );

create function public.save_product_with_category(
  p_product_id uuid,
  p_storefront_id uuid,
  p_name text,
  p_description text,
  p_price_naira integer,
  p_in_stock boolean,
  p_category text,
  p_images jsonb
)
returns uuid
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_product_id uuid;
begin
  if p_category not in (
    'fashion-accessories',
    'beauty-personal-care',
    'home-living',
    'food-drinks',
    'art-crafts',
    'electronics',
    'kids-baby',
    'other'
  ) then
    raise exception 'Invalid product category' using errcode = '22023';
  end if;

  v_product_id := public.save_product(
    p_product_id,
    p_storefront_id,
    p_name,
    p_description,
    p_price_naira,
    p_in_stock,
    p_images
  );

  update public.products
     set category = p_category
   where id = v_product_id;

  return v_product_id;
end;
$$;

revoke all on function public.save_product_with_category(uuid, uuid, text, text, integer, boolean, text, jsonb)
  from public;
grant execute on function public.save_product_with_category(uuid, uuid, text, text, integer, boolean, text, jsonb)
  to authenticated;

create function public.search_marketplace_products(
  p_search text,
  p_category text,
  p_location text,
  p_sort text,
  p_limit integer,
  p_offset integer
)
returns table (
  product_id uuid,
  storefront_id uuid,
  product_name text,
  description text,
  price_naira integer,
  in_stock boolean,
  category text,
  product_position integer,
  product_created_at timestamptz,
  product_updated_at timestamptz,
  shop_slug text,
  shop_name text,
  shop_service_area text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id,
    p.storefront_id,
    p.name,
    p.description,
    p.price_naira,
    p.in_stock,
    p.category,
    p.position,
    p.created_at,
    p.updated_at,
    s.slug,
    s.name,
    s.service_area
  from public.products p
  join public.storefronts s on s.id = p.storefront_id
  where p.is_visible = true
    and (p_category is null or p.category = p_category)
    and (
      p_location is null
      or strpos(lower(coalesce(s.service_area, '')), lower(p_location)) > 0
    )
    and (
      p_search is null
      or strpos(lower(p.name), lower(p_search)) > 0
      or strpos(lower(p.description), lower(p_search)) > 0
      or strpos(lower(s.name), lower(p_search)) > 0
    )
  order by
    case when p_sort = 'price-asc' then p.price_naira end asc nulls last,
    case when p_sort = 'price-desc' then p.price_naira end desc nulls last,
    case when p_sort = 'name' then lower(p.name) end asc nulls last,
    p.created_at desc,
    p.id
  limit least(greatest(coalesce(p_limit, 25), 1), 49)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create function public.search_marketplace_shops(
  p_search text,
  p_category text,
  p_location text,
  p_sort text,
  p_limit integer,
  p_offset integer
)
returns table (
  shop_id uuid,
  slug text,
  name text,
  bio text,
  service_area text,
  logo_path text,
  accent text,
  product_count bigint,
  in_stock_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    s.id,
    s.slug,
    s.name,
    s.bio,
    s.service_area,
    s.logo_path,
    s.accent,
    count(p.id),
    count(p.id) filter (where p.in_stock)
  from public.storefronts s
  join public.products p
    on p.storefront_id = s.id
   and p.is_visible = true
   and (p_category is null or p.category = p_category)
  where (
      p_location is null
      or strpos(lower(coalesce(s.service_area, '')), lower(p_location)) > 0
    )
    and (
      p_search is null
      or strpos(lower(s.name), lower(p_search)) > 0
      or strpos(lower(s.bio), lower(p_search)) > 0
      or strpos(lower(p.name), lower(p_search)) > 0
      or strpos(lower(p.description), lower(p_search)) > 0
    )
  group by s.id, s.slug, s.name, s.bio, s.service_area, s.logo_path, s.accent, s.created_at
  order by
    case when p_sort = 'name' then lower(s.name) end asc nulls last,
    case when p_sort = 'products' then count(p.id) end desc nulls last,
    s.created_at desc,
    s.id
  limit least(greatest(coalesce(p_limit, 25), 1), 49)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function public.search_marketplace_products(text, text, text, text, integer, integer)
  from public;
grant execute on function public.search_marketplace_products(text, text, text, text, integer, integer)
  to anon, authenticated;

revoke all on function public.search_marketplace_shops(text, text, text, text, integer, integer)
  from public;
grant execute on function public.search_marketplace_shops(text, text, text, text, integer, integer)
  to anon, authenticated;
