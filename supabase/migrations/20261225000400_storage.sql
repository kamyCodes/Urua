-- Urua — storage bucket and policies
-- Files live at: <auth-user-id>/products/<uuid>/{sm,md,lg}.{webp,jpg}
--                <auth-user-id>/logo/<uuid>.webp
-- Object keys are unguessable, but the bucket is public because storefronts are public.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'storefronts',
  'storefronts',
  true,
  2097152, -- 2 MB per object; the browser compresses well below this
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public storefront images are readable" on storage.objects;
create policy "Public storefront images are readable"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'storefronts');

drop policy if exists "Vendors can upload their own storefront images" on storage.objects;
create policy "Vendors can upload their own storefront images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'storefronts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Vendors can update their own storefront images" on storage.objects;
create policy "Vendors can update their own storefront images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'storefronts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'storefronts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Vendors can delete their own storefront images" on storage.objects;
create policy "Vendors can delete their own storefront images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'storefronts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
