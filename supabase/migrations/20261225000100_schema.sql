-- Urua — initial schema
-- Run order: 00100 schema, 00200 RLS, 00300 functions, 00400 storage.

create extension if not exists pgcrypto;

-- Keep updated_at honest without trusting the client.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.storefronts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null,
  slug text not null unique,
  bio text not null default '',
  -- Digits only, international format without the plus, e.g. 2348031234567.
  whatsapp_number text not null,
  -- Storage object path inside the public "storefronts" bucket.
  logo_path text,
  accent text not null default 'ink',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint storefronts_name_length check (char_length(name) between 2 and 60),
  constraint storefronts_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and char_length(slug) between 3 and 32
  ),
  constraint storefronts_slug_not_reserved check (
    slug not in (
      'admin', 'api', 'app', 'auth', 'dashboard', 'help', 'login', 'manifest',
      'offline', 'onboarding', 's', 'signup', 'storefront', 'support', 'urua', 'www'
    )
  ),
  constraint storefronts_bio_length check (char_length(bio) between 0 and 160),
  constraint storefronts_whatsapp_format check (whatsapp_number ~ '^234[789][01][0-9]{8}$'),
  constraint storefronts_accent_allowed check (accent in ('ink', 'palm', 'clay', 'cobalt', 'plum', 'rose')),
  constraint storefronts_logo_path_length check (logo_path is null or char_length(logo_path) <= 300)
);

comment on table public.storefronts is 'One public shop per vendor. Publicly readable; writes are owner-only.';
comment on column public.storefronts.whatsapp_number is 'Normalised international digits, e.g. 2348031234567. Used to build wa.me links.';

create table public.products (
  id uuid primary key default gen_random_uuid(),
  storefront_id uuid not null references public.storefronts (id) on delete cascade,
  name text not null,
  description text not null default '',
  -- Whole naira. No kobo or floating point money in version one.
  price_naira integer not null,
  in_stock boolean not null default true,
  is_visible boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_name_length check (char_length(name) between 1 and 80),
  constraint products_description_length check (char_length(description) <= 280),
  constraint products_price_range check (price_naira between 1 and 99999999),
  constraint products_position_non_negative check (position >= 0)
);

create index products_storefront_order_idx
  on public.products (storefront_id, position, created_at);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  -- Denormalised so storage ownership policies stay simple and fast.
  storefront_id uuid not null references public.storefronts (id) on delete cascade,
  path_sm text not null,
  path_md text not null,
  path_lg text not null,
  -- Pixel size of the large variant, used to keep layout stable while loading.
  width integer not null,
  height integer not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint product_images_small_path_length check (char_length(path_sm) <= 300),
  constraint product_images_medium_path_length check (char_length(path_md) <= 300),
  constraint product_images_large_path_length check (char_length(path_lg) <= 300),
  constraint product_images_dimensions check (
    width between 1 and 10000 and height between 1 and 10000
  ),
  constraint product_images_position_non_negative check (position >= 0)
);

create index product_images_product_order_idx
  on public.product_images (product_id, position);
create index product_images_storefront_idx
  on public.product_images (storefront_id);

-- Anonymous, non-identifying funnel events. No IP address or user agent is stored.
create table public.storefront_events (
  id bigint generated always as identity primary key,
  storefront_id uuid not null references public.storefronts (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  type text not null,
  created_at timestamptz not null default now(),
  constraint storefront_events_type_allowed check (type in ('storefront_view', 'product_view', 'whatsapp_tap')),
  constraint storefront_events_product_required check (type <> 'product_view' or product_id is not null),
  constraint storefront_events_storefront_view_no_product check (type <> 'storefront_view' or product_id is null)
);

create index storefront_events_storefront_time_idx
  on public.storefront_events (storefront_id, created_at desc);
create index storefront_events_storefront_product_type_idx
  on public.storefront_events (storefront_id, product_id, type);

-- Short-lived rate limit windows keyed by a keyed hash (never a raw IP).
create table public.event_throttle (
  throttle_key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (throttle_key, window_start),
  constraint event_throttle_key_format check (throttle_key ~ '^[a-f0-9]{64}$'),
  constraint event_throttle_count_non_negative check (count >= 0)
);

create index event_throttle_window_idx on public.event_throttle (window_start);

create trigger storefronts_set_updated_at
  before update on public.storefronts
  for each row execute function public.set_updated_at();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();
