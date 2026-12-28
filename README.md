# Urua — Your shop. One link.

Urua is a free storefront platform for small vendors in Nigeria. A vendor creates one shop, adds products, and shares a single link such as `https://your-domain/s/ada-accessories`. Customers browse on their phone, then tap once to open WhatsApp with a message that already names the item they want.

Built for accessory sellers in Uyo first. Web only, mobile first, light on small data plans, and free to run at the start.

## What is in this version

- **Landing page** with a live storefront mockup, how it works, and sign-up calls to action.
- **Shopper and seller accounts** with email and password (Supabase Auth). Shoppers can open a shop later on the same account.
- **Goal-led onboarding** with a public marketplace preview and an IndexedDB-backed store draft that survives refreshes.
- **Storefront setup**: shop name, unique URL-safe slug, short bio, Nigerian WhatsApp number, optional logo and one of six accent colours.
- **Product management**: add, edit, reorder, hide, delete, switch in stock or sold out, and manage up to six photos per product.
- **Dashboard**: total shop views, views for the last seven days (one simple chart), and WhatsApp taps per product. A signed-in owner’s own shop and product page views are excluded.
- **Marketplace**: a photo-led, searchable product and shop discovery experience with categories, service-area filters, and sorting. Vendors select a category for each product.
- **Exact branded morph loading state** based on the Urua SVG mark, with text hidden unless loading lasts longer than eight seconds and reduced-motion support.
- **Branded transactional emails** for chat alerts and support reports, plus a copy-ready Urua signup-confirmation template for Supabase Auth.
- **In-app customer chat** with persistent customer navigation, read/unread inbox indicators, product-context conversations, and optional email alerts.
- **Account settings** for display name, theme, password, preferred area, vendor email-alert preferences, and confirmed account deletion.
- **Storefront trust details**: public service area, delivery or pickup notes, optional public business email, and a customer reporting path.
- **Public storefront and product pages**, server rendered, with a sticky WhatsApp button and prefilled messages.
- **Rich link previews** for WhatsApp, X/Twitter and other apps: server-rendered Open Graph and Twitter tags plus a generated 1200×630 preview image for each shop.
- **Installable vendor dashboard (PWA)** with an offline fallback page.
- **No payments, cart or delivery in v1.** Orders finish in WhatsApp, the way vendors already sell.

## Stack

| Part | Choice |
| --- | --- |
| Framework | Next.js 15 App Router, React 19, TypeScript (strict) |
| Styling | Tailwind CSS v4, Instrument Sans Variable plus a local system-serif marketplace heading, CSS tokens in `src/app/globals.css` |
| Backend | Supabase: Postgres with Row Level Security, Auth, Storage |
| Validation | Zod on the client and on the server |
| Images | Browser canvas resize and compression, `sharp` for PWA icons and Open Graph JPEG conversion |
| Hosting | Vercel free tier and Supabase free tier |
| Icons | lucide-react |

Everything here can run on free tiers. No Supabase service-role key is used anywhere.

## Project layout

```text
src/
  app/
    page.tsx                      Landing page
    (auth)/login, signup         Role-aware log in and sign up
    auth/callback                 Email confirmation callback (code and token_hash flows)
    (vendor)/onboarding           Create a shop
    (vendor)/dashboard            Overview, products, storefront settings, messages and share link
    marketplace                   Public product and shop discovery
      messages                    Vendor chat inbox
    messages                      Customer conversations
    settings                      Shopper and vendor account settings
    s/[slug]                      Public storefront
    s/[slug]/p/[productId]        Public product page
    s/[slug]/opengraph-image      Generated 1200×630 preview image (route handler)
    api/events                    Anonymous event capture endpoint
    manifest.ts, offline/         PWA manifest and offline page
  features/                       Feature folders (UI, server actions, types) for auth, marketplace, storefront, products, dashboard, events, images, share
  lib/                            Data access, validation, Supabase clients, palette, phone, WhatsApp, formatting helpers
  middleware.ts                   Auth cookie refresh and role-aware homepage/auth redirects
supabase/migrations/              Eight SQL migrations (run in order)
public/sw.js                      Service worker
scripts/generate-icons.mjs        Generates PWA icons from the brand mark
public/images/                    Landing page photos + CREDITS.md
```

## Run locally

**Prerequisites:** Node.js 20 or newer (tested on Node 24), npm, and a free [Supabase](https://supabase.com) account. No Docker is required for the steps below.

### 1. Install packages

```bash
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com), create a free project, and wait for it to finish setting up.
2. Open **SQL Editor** and run each file in `supabase/migrations/` as its own query, in this order:

   | Order | File | What it does |
   | --- | --- | --- |
   | 1 | `20261225000100_schema.sql` | Tables, checks, indexes, `updated_at` triggers |
   | 2 | `20261225000200_rls.sql` | Row Level Security policies and table/column grants |
   | 3 | `20261225000300_functions.sql` | `save_product`, `get_storefront_analytics`, `record_storefront_event` |
   | 4 | `20261225000400_storage.sql` | Public `storefronts` bucket (2 MB limit) and storage policies |
   | 5 | `20261225000500_chat.sql` | Authenticated customer/vendor threads, messages, RLS and realtime |
   | 6 | `20261225000600_customer_chat_quality.sql` | Read states, service and delivery details, public contact email, and reports |
   | 7 | `20261226000100_marketplace.sql` | Product categories and public marketplace search functions |
   | 8 | `20261227000100_customer_accounts.sql` | Private vendor email-alert preferences and secure self-service account deletion |

   Migration 4 creates the storage bucket and its policies automatically. Migration 5–6 enable chat and customer trust features. Migration 7 adds marketplace categories and discovery. If you prefer the Supabase CLI, link the project and run `supabase db push`.

### 3. Configure Auth URLs and the signup email template

In Supabase, open **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` for local work (change it to your production URL before launch).
- **Redirect URLs:** add
  - `http://localhost:3000/auth/callback`
  - `https://your-domain.vercel.app/auth/callback` (your production domain)

The confirmation link can take two paths, and `/auth/callback` handles both:

- **Default Supabase template:** lands on `/auth/callback?code=...` and exchanges the PKCE code. This works when the user opens the email in the same browser where they signed up.
- **Recommended branded template** (works on any device): open **Authentication → Email Templates → Confirm signup**. Set the subject to `Confirm your Urua account`, then replace the message body with:

  ```html
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">One quick step to start shopping or open your Urua shop.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0;background:#f4f0e7;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#191713">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fffdf8;border:1px solid #e0d9cc;border-radius:20px;overflow:hidden">
        <tr><td style="padding:22px 28px;background:#191713">
          <span style="font-size:26px;font-weight:700;letter-spacing:-2px;color:#fffdf8">urua<span style="color:#c8f36b">.</span></span>
          <div style="margin-top:4px;font-size:12px;letter-spacing:1px;color:#c8c2b6">YOUR SHOP. ONE LINK.</div>
        </td></tr>
        <tr><td style="padding:32px 28px 12px">
          <h1 style="margin:0 0 14px;font-size:25px;line-height:1.25">Confirm your email</h1>
          <p style="margin:0;font-size:15px;line-height:1.65;color:#4d493f">You’re one step away. Confirm this email address to finish creating your Urua account.</p>
        </td></tr>
        <tr><td style="padding:20px 28px 8px">
          <a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=signup&amp;next=/onboarding" style="display:inline-block;padding:14px 22px;border-radius:999px;background:#191713;color:#fffdf8;font-size:15px;font-weight:700;text-decoration:none">Confirm my email</a>
        </td></tr>
        <tr><td style="padding:12px 28px 30px;font-size:13px;line-height:1.6;color:#6b6458">
          If the button doesn’t work, copy this link into your browser:<br>
          <a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=signup&amp;next=/onboarding" style="color:#191713;word-break:break-all">{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=signup&amp;next=/onboarding</a>
          <p style="margin:18px 0 0">If you didn’t create a Urua account, you can ignore this email.</p>
        </td></tr>
        <tr><td style="padding:18px 28px;border-top:1px solid #e0d9cc;font-size:12px;color:#6b6458">Urua · Your shop. One link.</td></tr>
      </table>
    </td></tr>
  </table>
  ```

  This calls `verifyOtp` on our callback route. The callback preserves the selected shopper or seller path, including a shopper's pending conversation, from signup metadata. Make sure **Site URL** is your real domain so `{{ .SiteURL }}` points to it. Keep the `token_hash`, `type`, and `next` query parameters intact when editing the template.

For first tests you can turn off **Confirm email** under **Authentication → Providers → Email**. Sign-up then goes straight to the marketplace for shoppers or shop setup for sellers. Turn confirmation back on before launch.

### 4. Add environment variables

Copy `.env.example` to `.env.local` and fill in the values from **Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
EVENT_RATE_SALT=replace-with-a-long-random-string
RESEND_API_KEY=re_xxxxxxxxx
CHAT_EMAIL_FROM=Urua <notifications@example.com>
SUPPORT_EMAIL=support@example.com
```

Generate a salt with `openssl rand -hex 32`, or on Windows:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the **anon / publishable** key. Do not add a service-role key.

### 5. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If the Supabase variables are missing, the login and sign-up pages show a friendly setup checklist instead of crashing.

### 6. Create your first shop

1. Go to `/signup` and choose **I’m selling**. Create an account and confirm your email if confirmation is on.
2. On `/onboarding`, enter a shop name, slug, bio, WhatsApp number (for example `0803 123 4567`), optional logo and accent colour.
3. Add a product with at least one photo, a price in whole naira, and a short description.
4. Open **Share link** or the public page at `/s/<your-slug>`.

## Environment variables

| Variable | Where it is used | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | Project URL. Public. `NEXT_PUBLIC_*` values are inlined into the browser bundle at build time, so redeploy after changing it. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server | Anon / publishable key. Public by design; RLS protects data. |
| `NEXT_PUBLIC_SITE_URL` | Metadata, canonical URLs, share links, auth redirects | No trailing slash. Example: `https://your-domain.vercel.app`. Falls back to Vercel's production URL, then `http://localhost:3000`. |
| `EVENT_RATE_SALT` | Server only | Secret for hashing visitor IP + user agent for rate limiting. Use a long random value in production. If omitted, each server instance uses a random salt, so limits are weaker. |
| `RESEND_API_KEY` | Server only | Resend API key for customer chat and support report emails. |
| `CHAT_EMAIL_FROM` | Server only | Sender address on a domain verified with Resend. |
| `SUPPORT_EMAIL` | Server only | Inbox for customer reports. |

Set the three Resend variables in `.env.local` and Vercel to enable chat alerts and report notifications. Email alerts are best-effort: messages and reports remain stored in Supabase if the email service is temporarily unavailable. Chat alerts to vendors use the optional **Public business email** set in storefront settings; that address is displayed on the public shop page. Customer reply alerts are separately opt-in.

## How it works

### For vendors

- **Log in** at `/login`. Sellers with a shop land on the dashboard; sellers still setting up resume onboarding. Shoppers land on the marketplace.
- **Products** at `/dashboard/products`: reorder with up/down buttons, toggle stock and visibility in place, edit or delete with confirmation.
- **Photos** are decoded, resized and re-encoded in the browser before upload. EXIF metadata (including location) is stripped. Uploads go straight to the vendor's own folder in Supabase Storage.
- **Overview** at `/dashboard`: total shop views, views this week, WhatsApp taps, a seven-day views chart and taps per product, plus copy and native share controls.
- **Share link** at `/dashboard/share`: copy the link, use the phone's share sheet where available, open WhatsApp with a ready message, and see a mock of how the preview looks.

### For customers

- `/s/<slug>` shows the logo or monogram, shop name, bio, product grid and a sticky WhatsApp button.
- `/s/<slug>/p/<productId>` shows a photo gallery, price, stock label, description and a WhatsApp button for that product.
- Product buttons send: `Hi, I’m interested in the <product name> from your storefront.` Shop-level buttons send: `Hi, I’m interested in the items from your storefront.`
- Prices are stored and shown as whole naira, for example `₦8,500`. They are never charged on Urua.

### Link previews

- `generateMetadata` on storefront and product pages sets Open Graph and Twitter tags, canonical URL, title, description and image.
- `/s/<slug>/opengraph-image` generates a 1200×630 PNG from the shop name, bio, accent colour, the first visible product photo (or logo, or monogram) and the two bundled Instrument Sans weights.
- The image is cached at the edge for an hour and versioned in metadata with `?v=<updated time>`, so a content change produces a new image URL. WhatsApp and other apps also keep their own preview caches, so an old preview may linger there for a while.
- Uploaded images can be WebP. The image renderer behind `next/og` cannot decode WebP data URLs, so the route converts the fetched photo to a small JPEG with `sharp` before drawing it. If the image cannot be fetched or converted, the card falls back to the logo or a monogram.

### Anonymous analytics

- Three event types are recorded: `storefront_view`, `product_view` and `whatsapp_tap`.
- **Shop views** count `storefront_view` events. A product page visit records a `product_view` and a `storefront_view`, so visitors who land directly on a product link still count as shop visitors.
- **View dedupe** keeps one `storefront_view` per shop and one `product_view` per product in a tab session (`sessionStorage`). Refreshing does not inflate counts; a new tab or browser does count again.
- **WhatsApp taps** are recorded when a WhatsApp button is clicked, with the product ID for product buttons or `NULL` for shop-level buttons. Total taps includes shop-level taps; the per-product list shows only products with at least one tap.
- **No personal data is stored:** no cookies for analytics, no raw IP address, no user agent. The API route builds an HMAC-SHA256 key from the request IP and user agent with `EVENT_RATE_SALT`, and the database stores only that hash temporarily.
- **Rate limit:** 60 events per hashed visitor key per 10-minute fixed window, enforced inside the `record_storefront_event` database function. Throttle rows older than a day are cleaned up opportunistically.
- **Day boundaries** in the dashboard use `Africa/Lagos` (UTC+1, no daylight saving).

### In-app conversations

- Customers can browse the marketplace without an account. They need an account to start or continue a conversation; shopper signup returns to the shop or product they came from and does not require opening a vendor storefront.
- The customer marketplace shows recent products, category browsing, shops to visit, and search, category, area and sort filters. A saved preferred area is used as the initial area filter.
- The customer’s account email is shared with the shop when they start a chat. They can separately opt in to email alerts when the vendor replies.
- Vendors can set an optional public business email and separately turn new-chat email alerts on or off in account settings. The address is shown on their public storefront; if left blank or alerts are off, unread indicators remain available in the dashboard.
- Messages are private to the customer and the shop owner under RLS. Message text is also sent to Resend for opted-in email alerts.
- Each participant has independent unread state. The dashboard shows unread conversation counts and the inbox highlights unanswered customer messages.
- Reports are accepted from signed-in customers and sent to `SUPPORT_EMAIL` when Resend is configured.
- The marketplace is the shopper home, with Marketplace, Messages and Settings navigation, unread message counts, and a mobile bottom bar. Shoppers can save a preferred area and open a shop on the same account.
- Account settings let either role update their display name, password and light/dark/system theme. Account deletion requires typing `DELETE` and removes the user's Urua records and uploaded shop photos. Vendors can manage chat email alerts without exposing that private preference on their public shop.

## Database and security

| Table / function | Purpose |
| --- | --- |
| `storefronts` | One row per vendor (`owner_id` unique). Public columns are readable by anonymous visitors; `owner_id` is not granted to `anon`. |
| `products` | Ordered products. Hidden products and their images are not readable by anonymous visitors. |
| `product_images` | Ordered image variants (`path_sm`, `path_md`, `path_lg`) and the large image's pixel size. |
| `storefront_events` | Anonymous funnel events. Vendors can read events only for their own shop. Clients cannot insert directly. |
| `event_throttle` | Fixed-window counters keyed by hashed visitor key. RLS enabled, no client grants and no policies. |
| `chat_threads`, `chat_messages` | Customer/vendor conversations with participant-only RLS and separate unread timestamps. |
| `storefront_reports` | Customer reports tied to a shop and optionally a conversation. |
| `vendor_preferences` | Private, owner-only notification settings. |
| `get_vendor_chat_notification_target(...)` | Returns an email target only to a chat participant and only when vendor alerts are enabled. |
| `delete_my_account()` | `SECURITY DEFINER`: deletes only the caller's account and owned storefront images. |
| `save_product(...)` | `SECURITY INVOKER`: creates or updates a product and replaces its ordered images in one transaction. RLS applies; image paths must live under the caller's own storage folder. |
| `get_storefront_analytics(...)` | `SECURITY INVOKER`: returns totals, seven daily view counts and per-product taps in one JSON response. RLS limits rows to the caller's shop. |
| `record_storefront_event(...)` | `SECURITY DEFINER` with `set search_path = ''`: validates the shop, event type, product visibility and rate limit before inserting. Exposed to `anon` so visitors can record events without an account. |

Rules that hold throughout:

- Every table has Row Level Security enabled.
- Vendors can only create, update or delete their own shop and its products and images.
- Storage object keys must start with the signed-in user's ID (`<uid>/...`), enforced by storage policies.
- All writes validate input with Zod on the server, and the database repeats the important checks as constraints.
- The public reads use a stateless anon client with no cookies, so cached data is shared safely across visitors.

Full reasoning and trade-offs are in [`ENGINEERING_DECISIONS.md`](./ENGINEERING_DECISIONS.md).

## Limits in v1

| Area | Limit |
| --- | --- |
| Shop name | 2–60 characters |
| Shop slug | 3–32 characters, lowercase letters, numbers and single hyphens; reserved words blocked |
| Bio | 12–160 characters |
| WhatsApp number | Nigerian mobile numbers only, normalised to `234[789][01]xxxxxxxx` |
| Product name | 1–80 characters |
| Product description | Up to 280 characters |
| Price | Whole naira from ₦1 to ₦99,999,999 |
| Product photos | 1–6 per product |
| Source photo size | Up to 12 MB before compression in the browser (8 MB for a logo) |
| Stored image variants | Longest edge capped at 480, 960 and 1600 px; WebP preferred, JPEG fallback; logo cropped to 320×320 |
| Stored object size | 2 MB per object (bucket limit); the browser shrinks images well below this |
| Events | 60 per hashed visitor key per 10 minutes |
| Public content freshness | Server actions revalidate immediately; direct edits in Supabase can take up to 5 minutes to show |

## Deploy to Vercel (free)

1. Push this project to a GitHub repository (the workspace is not a git repository yet; run `git init` or upload it to a new repository).
2. In [Vercel](https://vercel.com), choose **Add New → Project** and import the repository. Next.js is detected automatically; keep the default build command `next build` and install command `npm install`.
3. Add these environment variables for **Production** (and **Preview** if you want previews to work):

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon / publishable key |
   | `NEXT_PUBLIC_SITE_URL` | `https://your-domain.vercel.app` (or your custom domain), no trailing slash |
   | `EVENT_RATE_SALT` | A long random secret (same value everywhere) |

4. Deploy. Vercel's Node runtime bundles `sharp` and the two font files with the Open Graph route; no extra configuration is needed.
5. In Supabase → **Authentication → URL Configuration**, set **Site URL** to your production URL and add `https://your-domain.vercel.app/auth/callback` to **Redirect URLs**. Update the Confirm signup template as shown above if you use the reliable `token_hash` flow.
6. Open your production URL, sign up, create a shop and test a product link in a WhatsApp chat.

Notes:

- `NEXT_PUBLIC_*` variables are baked into browser bundles at build time. After changing any of them in Vercel, trigger a new deployment.
- `VERCEL_PROJECT_PRODUCTION_URL` or `VERCEL_URL` is used as a fallback if `NEXT_PUBLIC_SITE_URL` is missing, but setting `NEXT_PUBLIC_SITE_URL` explicitly is safer for preview links and auth redirects.
- Free plan limits change over time. Check current Supabase and Vercel limits before launch. Supabase free projects pause after a period of inactivity, and the built-in email service allows only a few confirmation emails per hour. Production sign-up reliability needs custom SMTP or an auth email provider.
- Vercel Hobby plan terms apply on the free tier; review them if the shop becomes a high-traffic commercial service.

## PWA

The vendor dashboard is installable:

- **Android (Chrome):** open the deployed dashboard, tap the menu, then **Install app** or **Add to Home screen**.
- **iPhone (Safari):** open the deployed dashboard, tap **Share**, then **Add to Home Screen**.

The service worker (`public/sw.js`) is registered only in production builds. It:

- shows the offline page when a page cannot be reached and no cached copy exists;
- caches public pages network-first (fresh when online, cached when not);
- caches hashed Next.js static files and public Supabase images cache-first;
- never stores `/dashboard`, `/onboarding`, `/messages`, `/settings`, `/marketplace`, `/login` or `/signup` HTML, and never caches redirected responses, so private or area-personalized content cannot leak on a shared phone.

`npm run build && npm run start` locally reproduces production caching behaviour.

## Checks and verification

Run these before shipping changes:

```bash
npm run typecheck
npm run build
```

Status of this version:

- **Passed here:** `tsc --noEmit` and `next build`, both without env and with the workspace `.env` (all vendor routes dynamic, marketing and offline pages static).
- **Passed in PGlite (Postgres in WASM):** the original four migrations applied, plus 44 checks covering the original schema, RLS, RPC permissions, storage policies and analytics. The chat, customer-quality, and marketplace migrations have not been run in that harness; this is not a replacement for testing against your real Supabase project.
- **Checked in the browser preview:** landing page (desktop and narrow mobile viewport), setup page when Supabase is not configured, a public storefront and a product page against a temporary local REST mock. The generated preview image was downloaded and viewed (1200×630 PNG); the Open Graph and Twitter tags and the prefilled `wa.me` links were checked in the rendered HTML. The event endpoint returned 202 for a valid event and 400 for an invalid one.
- **Remote database status:** migration application has not been verified for the current eight-file migration set. Check the Supabase project named by `NEXT_PUBLIC_SUPABASE_URL` and run any missing migrations in order before testing shop pages, chat, reports, marketplace category edits, or account settings.
- **Not run here:** real Supabase sign-up, email delivery, onboarding form submission, browser photo compression and upload to Storage, the authenticated dashboard with live data, PWA installation on a phone, and deployment to Vercel. The temporary test harness and mock were removed.

## Landing page photos

The landing page uses four free-licence stock photos stored locally as WebP files, with credits in [`public/images/CREDITS.md`](./public/images/CREDITS.md). The storefront shown in the landing mockup is illustrative. Replace the photos with your own shop photography before launch if you prefer.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Login or signup shows “Connect your database” | Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`, then restart `npm run dev`. |
| Confirmation link says it has expired | Use the `token_hash` email template above so the link works on any device. Also check that the callback URL is listed in Supabase Redirect URLs. |
| No confirmation email arrives | Supabase's built-in SMTP is heavily rate-limited on free projects. Wait and retry, or configure custom SMTP. For local testing, turn off Confirm email. |
| Shop page shows “We couldn't find that shop” | Check the slug, and make sure the migrations ran and the shop exists. In local development, the storefront also returns 404 when Supabase is not configured. |
| Shop link shows the error screen and the server log says “Could not load this storefront” | The migrations have not been run in the Supabase project named by `NEXT_PUBLIC_SUPABASE_URL`, or they were run in a different project. Run them in SQL Editor in order, then reload. |
| Photos upload but do not appear on the shop | Confirm migration 4 ran, the `storefronts` bucket is public, and `NEXT_PUBLIC_SUPABASE_URL` was set at build time. Redeploy after changing it. |
| Preview image is old in WhatsApp | The card URL is versioned and cached for an hour; WhatsApp caches previews on its side. Share the link again after a while or change a product to bump the version. |
| Preview image fails while the page works | Check Vercel function logs for `[og]`. If the photo cannot be fetched or converted, the card falls back to the logo or monogram; verify the storage bucket is public. |
| “That link is already taken” | Slugs are unique across all shops. Pick another one. |
| “Your session has ended” when saving | Log in again in the same browser. Sessions are refreshed by middleware on vendor routes. |
| Rate limit blocks test events | Wait for the next 10-minute window. In production set `EVENT_RATE_SALT` so all instances count the same visitors consistently. |
| Dashboard looks stale after editing data in Supabase directly | Public data is cached for up to 5 minutes with tag `storefront:<slug>`. Saving through the dashboard revalidates immediately. |

## What to build next

The short, prioritised list lives at the end of [`ENGINEERING_DECISIONS.md`](./ENGINEERING_DECISIONS.md): password reset, payment and deposit links, delivery zones, a QR poster for shops, collections and search, and multi-staff access.
