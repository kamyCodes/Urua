# Urua — Engineering decisions

This file records the main choices behind version 1, the reasons for them, and the trade-offs accepted so the next engineer can change them deliberately.

**Context.** Urua is for small accessory vendors in Nigeria, starting with Uyo, who sell through WhatsApp Status, group chats and DMs. They need one link that stays online, looks good on a cheap Android phone and slow data, and sends buyers into WhatsApp with the right item named. Everything must run on free tiers at the start, with no payments, cart or delivery in v1.

## 1. One Next.js app for everything

**Decision.** A single Next.js 15 App Router project holds the marketing landing page, vendor auth and dashboard, public storefront, generated preview images and the event API. UI and server actions live in feature folders (`src/features/*`), data access in `src/lib/data/*`, shared helpers and validation in `src/lib/*`, and the database on Supabase.

**Why.** One deploy, one set of types, one design system. Public pages are server rendered so WhatsApp and search engines see complete content immediately. Client JavaScript is kept to interactive islands (forms, gallery, product rows, share controls). Shared first-load JS is about 103 kB.

**Trade-off.** Public pages need a Node server rather than a static export. `unstable_cache` plus the Vercel free tier is enough for this scale.

## 2. Design system and brand

**Decision.** "Urua" is the Ibibio word for market. The tagline is "Your shop. One link." One typeface, Instrument Sans Variable (self-hosted with `@fontsource-variable/instrument-sans`), warm paper `#f4f0e7`, cream `#fffdf8`, ink `#191713` and lime `#c8f36b`. Each storefront picks one of six accents (`ink`, `palm`, `clay`, `cobalt`, `plum`, `rose`) from a curated palette; the accent is applied through CSS variables so buttons and soft backgrounds stay consistent and legible.

**Why.** Accessories are visual; a quiet neutral canvas lets vendor photos carry the colour. A fixed palette avoids unreadable combinations. One variable typeface keeps the brand coherent without extra font requests.

**Trade-off.** Light scheme only. There is no dark mode in v1, and `color-scheme: light` is set explicitly.

## 3. Data model

**Decision.** Tables: `storefronts` (one per vendor, `owner_id` unique), `products`, `product_images`, `storefront_events` and `event_throttle`.

- Prices are whole naira integers (`price_naira`, 1 to 99,999,999). No kobo and no floating point money.
- WhatsApp numbers are stored as international digits without `+` (for example `2348031234567`) and checked with `^234[789][01][0-9]{8}$`. The UI accepts local formats and normalises them.
- Slugs are lowercase, 3–32 characters, single hyphens, and a reserved-word list is blocked in both Zod and a database check. A unique index is the final guard; the live slug check is only a convenience.
- `product_images` stores three object paths per image plus the large image's pixel width and height. `storefront_id` is repeated on the image row so storage and RLS checks stay simple.
- `product_images` and `products` are ordered by `position`; `updated_at` is maintained by triggers.
- `storefront_events` uses `bigint generated always as identity`; `event_throttle` is keyed by `(throttle_key, window_start)`.

**Trade-off.** One account can own one shop. Supporting teams means adding a membership table and rewriting policies (see extension points). Reordering products uses separate owner-scoped updates from the server action rather than a dedicated transaction function; a partial failure is unlikely but possible, and moving it into one RPC would be a small improvement.

## 4. Authentication and authorisation

**Decision.**

- Supabase Auth with email and password, using `@supabase/ssr` for cookie-based sessions.
- Middleware matches only `/dashboard/:path*`, `/onboarding`, `/login` and `/signup`. It refreshes cookies for vendor routes, redirects signed-out vendors to login with a safe `next` path, and sends signed-in vendors away from auth pages. Public storefronts never run auth in middleware, keeping them cacheable and fast.
- `/auth/callback` handles both the PKCE `code` flow and the custom `token_hash` + `verifyOtp` flow.
- `/dashboard` and `/onboarding` are explicitly `force-dynamic` so they are never prerendered at build time, even if Supabase env vars are absent during a build.
- Server actions always take the user from `supabase.auth.getUser()`. No action trusts a user ID or owner ID from the form.
- **No service-role key is used.** The dashboard runs with the signed-in user's JWT, and RLS decides what is allowed.

**RLS and grants.**

- Every table has RLS enabled.
- `anon` can read only public storefront columns (`owner_id` is not granted) and visible products and their images.
- Vendors can read and write only rows that belong to their own shop. Hidden products and their images are not readable by anonymous visitors.
- `storefront_events` is readable only by the owning vendor; clients get no direct insert grant.
- `event_throttle` has no client grants and no policies, so only the definer function touches it.
- Storage objects must live under the signed-in user's ID folder (`<uid>/...`), checked with `storage.foldername(name)[1] = auth.uid()`.

**Function security.**

- `save_product` and `get_storefront_analytics` are `SECURITY INVOKER`: RLS applies inside them, so a bug in the function body cannot bypass tenant isolation.
- `record_storefront_event` is `SECURITY DEFINER` (anonymous visitors must be able to call it) with `set search_path = ''`. It validates the event type, slug, product visibility and rate limit before inserting. Execute is granted to `anon` and `authenticated`; table writes remain closed.
- All three functions use an empty search path so object resolution is explicit.

**Trade-off.** The default Supabase confirmation template uses a PKCE code tied to the sign-up browser. Opening the email on another device can fail. The README recommends a custom `token_hash` template that works everywhere. Password reset is not in v1.

## 5. Mutations and validation

**Decision.** Shared Zod schemas validate in the browser for fast feedback and again in every server action. Mutations are Next.js server actions; the anonymous event endpoint is a route handler.

- Product create/update runs through `save_product` so the product row and its ordered images change in one transaction.
- A product is saved with at least one image and at most six. Image paths must match `<uid>/products/<uuid>/(sm|md|lg).(webp|jpg)` and sit under the caller's prefix; both the action and the function reject anything else.
- Photos are uploaded directly from the browser to Supabase Storage before the product action runs. This avoids sending image bytes through Vercel functions, which have request size limits.
- When an image or product is removed, old files are removed after the database change. Cleanup is best effort: a failure is logged and does not undo a successful save.

**Trade-off.** If a browser closes between upload and save, orphaned files can be left in storage. They are not visible anywhere; a scheduled cleanup job is a sensible later addition. The path check proves the path belongs to the vendor's folder, while Storage RLS prevents a vendor from writing outside it.

## 6. Public caching and link previews

**Decision.**

- Public storefront reads use a stateless anon client (no cookies) inside `unstable_cache`, keyed by slug, tagged `storefront:<slug>`, with a 300-second revalidate window.
- After any shop or product change, server actions call `revalidateTag('storefront:<slug>')` and `revalidatePath` for the affected pages, so the vendor and next visitor see the change at once. Simple product edits refresh the whole `/s/<slug>` subtree.
- Vendor reads use the request-scoped authenticated client and React `cache()` so layout and page share a query within one request.
- Storefront and product metadata set title, description, canonical URL, Open Graph and Twitter tags, including a 1200×630 image at `/s/<slug>/opengraph-image?v=<content updated time>`.
- The preview image is generated at request time from the shop name, bio, accent, first visible product photo (or logo, or monogram) and the two bundled font weights. It is cached at the edge for an hour with `stale-while-revalidate`. The `v` parameter changes when the shop or any product changes, so the metadata points at a fresh URL after an edit.

**Why.** No-cookie reads are safe to share in a server cache. Tag invalidation gives instant updates without turning off caching for everyone. A generated card looks consistent across shops and needs no image editing by the vendor.

**Trade-off.** Edits made directly in Supabase (outside the app) can take up to five minutes to reach the public page. WhatsApp and other apps keep their own preview caches, so an old preview can persist on their side even after the `v` URL changes. The preview route bundles `sharp` and the fonts into the function, slightly increasing its size.

## 7. Image pipeline

**Decision.**

- The browser decodes a chosen file with `createImageBitmap` (falling back to an `<img>` object URL), draws it to a canvas, and re-encodes it. This strips EXIF metadata (including location) before upload.
- Three variants are produced, with the longest edge capped at 480, 960 and 1600 px. WebP is preferred; JPEG is the fallback where WebP encoding is unavailable.
- Small source photos are never upscaled. If two or more variants would have identical dimensions, they reuse one Blob and one stored object; the other paths point at that object.
- Logos are centre-cropped to a 320×320 square, WebP first with JPEG fallback.
- Objects are stored at `<uid>/products/<uuid>/{sm,md,lg}.{webp|jpg}` and `<uid>/logo/<uuid>.{webp|jpg}` with a one-year cache lifetime. The bucket is public, capped at 2 MB per object, and only accepts image/jpeg, image/png and image/webp.
- Pages use plain `<img>` elements with `srcset` and `sizes` from the three stored paths. Above-the-fold product photos load eagerly; the rest are lazy. The stored large-image dimensions reserve layout space.
- The Open Graph route converts the fetched image to a small JPEG with `sharp` before handing it to the image renderer. The renderer behind `next/og` in this Next version cannot decode WebP data URLs (it throws "u2 is not iterable"), and our uploads prefer WebP. Converting also caps the embedded image size. If conversion or fetching fails, the card falls back to the logo or monogram.

**Why.** Compression happens where the photo already is, saving vendor data and server cost. Pre-generated variants avoid a paid image CDN. Plain `<img>` with explicit `srcset` avoids routing every photo through the Next image optimiser on the free tier.

**Trade-off.** `sharp` is a production dependency only for the OG route and the icon script. Client-side compression uses CPU on low-end phones; the UI shows progress and yields between photos. There is no automatic clean-up of orphaned files yet.

## 8. Anonymous analytics and rate limiting

**Decision.**

- Events: `storefront_view`, `product_view`, `whatsapp_tap`.
- The storefront page records one `storefront_view` per tab session. A product page records one `product_view` per product and one `storefront_view` per shop in that tab session. `sessionStorage` keeps views stable across refreshes.
- WhatsApp buttons use a small client component that sends a fire-and-forget `POST /api/events` with `keepalive` before opening `wa.me` in a new tab. Product buttons include the product ID; shop-level buttons send `NULL`.
- The event API accepts JSON only, caps body size, validates with Zod, and builds `HMAC-SHA256(EVENT_RATE_SALT, ip + "|" + user-agent)` as the throttle key. Raw IP and user agent never leave the route or reach the database.
- `record_storefront_event` counts events per throttle key in fixed 10-minute windows and rejects anything over 60. It also rejects unknown shops, mismatched products, hidden products and bad keys. One percent of successful calls delete throttle rows older than a day.
- `get_storefront_analytics` returns totals, a seven-day series (always seven days, zero-filled, bucketed in `Africa/Lagos`) and per-product taps sorted by taps. Only products with at least one tap appear; the dashboard shows an empty state until the first tap arrives. Total taps includes shop-level taps; the per-product list cannot attribute those.
- The dashboard chart is server-rendered HTML and CSS with an `sr-only` data table.

**Why.** Vendors get a simple funnel without analytics cookies, consent banners or personal data. The database function keeps rate limiting atomic across serverless instances.

**Trade-off.** This is approximate analytics. Client-side dedupe can be bypassed, anonymous events can be inflated within the rate limit, and there is no unique-visitor count. If `EVENT_RATE_SALT` is not set in production, each instance generates its own salt, weakening the shared limit. The rate limit is a fixed window, not a sliding one.

## 9. PWA and offline behaviour

**Decision.** `app/manifest.ts` makes the dashboard installable (`start_url: /dashboard`, standalone, portrait, generated icons including a maskable icon). `public/sw.js`:

- shows `/offline` when a navigation fails and no cached page exists;
- uses network-first for public pages, caching successful non-redirected responses (max 20);
- uses cache-first for hashed `/_next/static/*` assets and public Supabase Storage images (max 60), including opaque image responses;
- never caches `/dashboard`, `/onboarding`, `/login` or `/signup` HTML, and never caches redirected responses;
- ignores non-GET requests, so server actions and event posts always go to the network;
- versions its caches (`urua-v1`) and cleans old versions on activation.

Registration runs only in production builds. `next.config.ts` serves `/sw.js` with `Cache-Control: max-age=0, must-revalidate` and `Service-Worker-Allowed: /`.

**Trade-off.** Offline browsing covers only public pages that were opened before. There is no background sync or push. The service worker is intentionally simple to keep it auditable on shared phones.

## 10. Performance, accessibility and low-end phones

**Decision.**

- The landing page is static, uses local WebP images at 480/800 px widths with `srcset`, and lazy-loads everything below the hero. Hero text is plain HTML for a fast largest contentful paint.
- Storefront and product pages are server rendered. Only the gallery, share controls, forms, product rows and event trackers are client components.
- No chart library, no animation library, no UI kit. Icons are tree-shaken from lucide-react. Fonts are bundled locally.
- Tap targets are at least 48 px (`.btn`, `.icon-btn`, switches, gallery controls, thumbnail buttons). Focus styles use `:focus-visible`. Forms have labels, inline errors linked with `aria-describedby`, and live status regions. Switches expose `role="switch"` and `aria-checked`. Decorative images have empty alt text; product photos have descriptive alt text. Motion is subtle and disabled under `prefers-reduced-motion`.
- Security headers: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.

**Trade-off.** No full Lighthouse run or screen-reader audit was completed in this environment, and there is no Content-Security-Policy yet (Next's inline hydration scripts make it a separate task). Both are listed for follow-up.

## 11. Verification performed

- `npm run typecheck` and `npm run build` pass. All vendor routes build as dynamic; landing, offline, manifest and 404 build as static.
- The four migrations were applied to PGlite (Postgres in WASM) with stubbed Supabase `auth` and `storage` schemas. 44 checks passed, covering constraints, RLS isolation between two vendors, anonymous column grants, RPC permissions, product save/update, image path rejection, storage folder policies, event validation, the 60-event rate limit and analytics results. This caught and fixed a real syntax error in the throttle window expression.
- In the local browser preview: landing page (desktop full page and a narrow mobile-width view), setup page when Supabase is missing, public storefront and product page using a temporary local REST mock. Open Graph and Twitter tags and the `wa.me` message were checked in rendered output. The generated preview image was downloaded and viewed as a 1200×630 PNG. The event endpoint returned 202 for a valid event and 400 for an invalid one.
- Not run: hosted Supabase sign-up and email delivery, onboarding form submission, real browser photo compression and Storage upload, authenticated dashboard with live data, PWA install/offline on a phone, Vercel deployment. The PGlite harness and REST mock were temporary and have been removed.

## 12. Known limits and trade-offs

- One storefront per account; no staff, roles or transfers.
- No password reset, no magic links, no social login.
- No payments, cart, delivery, reviews or search in v1. Orders complete in WhatsApp.
- Anonymous analytics are approximate and cannot identify unique people.
- Event rate limit depends on `EVENT_RATE_SALT` being set in production; behind a proxy that rewrites forwarding headers it is only as accurate as those headers.
- Direct Supabase edits can lag up to five minutes on public pages.
- Orphaned storage objects are possible if uploads succeed but the product is never saved.
- Reordering is not one atomic transaction.
- Bulk product actions and drag-and-drop are intentionally absent; buttons are more reliable on cheap touchscreens and keyboards.
- Landing page photography is free-licence stock for presentation, credited in `public/images/CREDITS.md`.
- No automated test suite or CI is shipped. The SQL harness and REST mock were temporary validation tools. Adding regression tests is the first hardening task.

## 13. Extension points

- **Payments and deposits:** add `orders`, `order_items`, `payments` tables with provider references; products already carry integer naira prices. Keep the WhatsApp CTA as the fallback for vendors who prefer it.
- **Cart:** an order draft table with a JSON snapshot of selected products, plus server-side price and stock checks at checkout. Do not trust prices from the browser.
- **Delivery and pickup:** add fulfilment fields to `storefronts` (delivery zones, fees, pickup notes) and snapshot them on the order.
- **Teams:** add `storefront_members (storefront_id, user_id, role)` and replace owner checks in RLS policies and RPCs with membership checks.
- **Collections and search:** add `collections` and a nullable `products.collection_id`; enable Postgres full-text or trigram search on name and description.
- **Variants and stock counts:** add product options tables and a stock quantity column; keep the `in_stock` boolean as a quick toggle.
- **More event types:** alter the `storefront_events` check constraint and the RPC validation; the analytics function can add new aggregates without changing the table.
- **QR posters and share kits:** a server route can generate a QR poster from the shop URL and brand accent, reusing the OG image layout.
- **Custom domains:** map a verified host to a storefront slug in middleware or via Vercel's domains API, with the canonical URL derived from the request host.
- **Notifications:** WhatsApp Cloud API or transactional email can notify a vendor about an order or low stock. Keep notifications optional and privacy-conscious.
- **Privacy-friendly unique visitors:** add a rotating salted visitor hash only if vendors need it, with a clear privacy note and retention window.

## 14. What to build next

1. **Password reset and reliable auth email.** Add the forgot/reset flow using Supabase's recovery templates and the existing `token_hash` callback, then move production email to a proper SMTP provider so confirmations do not hit the built-in hourly cap.
2. **Automated checks in CI.** Make the SQL/RLS harness and REST contract checks permanent, add a few browser flows (sign up, create shop, add product, share link), and run typecheck, build and tests on every push.
3. **Shop QR poster and Status kit.** Let vendors download a branded QR poster and a square "new piece" card. It is cheap to build with existing images and directly helps offline and WhatsApp sharing.
4. **Payment and deposit links.** Add verified Paystack or Flutterwave payments for vendors who want money before handoff. Keep WhatsApp-only selling as the default.
5. **Collections, search and variants.** Help shops with more than a handful of products: categories, search, size or colour options and per-option stock.
6. **Hardening and scale.** Content-Security-Policy, orphan image cleanup, a transactional reorder RPC, unique-visitor analytics and rate-limit tuning, then multi-staff access if vendors ask for it.
