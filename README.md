# Basketly

A mobile-first grocery shopping app for Bhimavaram, India. Customers can plan meals around ingredients they already have, buy missing items and track delivery in English, Telugu or Hindi.

[Live demo](https://basketly-mobile.vercel.app) · [Local setup](#start-locally) · [Architecture](#architecture) · [Hosted setup](#hosted-staging-instructions)

## Features

- **Shopping** — Search by text or photo, compare packs, build a budget basket and save favourites.
- **My Kitchen** — Choose ingredients, track quantities and expiry dates, and explore 100 recipes.
- **Cross-device sync** — Signed-in customers can access their cart, wishlist, kitchen, profile and addresses across devices.
- **Store operations** — Manage products, pricing, stock and delivery stages through a dashboard protected by an authenticator app.

Built with Next.js, React, TypeScript and Zustand. Local development uses SQLite. The hosted MVP uses Supabase Auth and PostgreSQL on Vercel.

> **Demo data only.** Use fictional personal details. The hosted MVP offers cash on delivery. Local payment simulations do not move money.

## Start locally

Install Node 24 (tested on 24.18) and npm. In this folder run

```sh
npm ci
npm run dev -- -H 127.0.0.1
```

Open http://127.0.0.1:3000. No environment file is needed. For the production preview and automated browser tests run

```sh
npm run build
npm start -- -H 127.0.0.1 -p 3125
```

Use one hostname consistently. The first visit creates an isolated demo customer and an HTTP-only session cookie. Browser storage holds the cart, wishlist, recently viewed items, profile name, saved list and addresses per account. SQLite persists accounts, sessions, household membership, catalog overrides, order records and audit events in basketly.sqlite. Demo sessions expire in seven days. Keep the server on loopback. Use fictional details. Local registration creates a separate customer without demo role switching.

## Language, menu and recipe finder

Select English, తెలుగు or हिन्दी in the header or through the left menu. The preference is stored in this browser. Enter menu or language in search and press Enter for shortcuts. My Kitchen combines ingredient selection, recipe suggestions and missing packs for 100 dishes. Old /recipes links redirect to /my-kitchen. Add individual missing packs or review the whole list with Add missing to cart.

## Phone preview and photo search

Run npm run build once after changes, then npm run mobile. On the same trusted Wi-Fi, open the printed pairing URL. If several private adapters exist, specify the PC Wi-Fi address with npm run mobile -- <private-ip>. Keep the terminal open. Use only fictional data over HTTP. Port 3126 uses a separate demo database. Ctrl+C ends access.

Tap the camera in search to take a picture on supported phones or select a gallery image. Local matching compares appearance with catalog photos and can return unrelated results. Rebuild the photo index with node lib/index-photos.mjs after changing images. On the regular server with vision configured, a resized JPEG goes to the vision service. The private phone demo uses local matching only.

## Order missing ingredients

Choose Order now from a recipe result or detail to review only the missing groceries. Existing matching packs count toward the order and remain in the main cart until checkout succeeds. Unrelated items stay in the main cart. Delivery and coupon adjustments are shown in checkout before confirmation. The selection is scoped to the current browser tab, store and account. Run node tests/direct.cjs against the local demo for the recipe-only ordering flow.

## My Kitchen

Open /my-kitchen from the header, the side menu or the fourth smart shopping tool. Choose ingredients, then tap a selected chip to set an optional quantity or use-by date. The X removes it. Use the Saved button or the link from Wishlist for saved dishes. Cooking mode offers a manual countdown and requests a wake lock on supported browsers. Finish opens a review before pantry deductions.

The shared recipe catalog in lib/kitchen.ts extends existing dish IDs with ingredient quantities, new recipes, optional items and cooking methods. Ingredient IDs refer to catalog types or pantry-only entries. Keep IDs stable when editing ingredient groups. Photography is AI generated. Recipes are original illustrative home-cooking instructions and have not been kitchen tested. Dietary labels reflect the specified ingredients. Check actual packaged ingredients for allergens. See [FoodSafety.gov cooking temperatures](https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures) and [FSA use-by guidance](https://www.food.gov.uk/safety-hygiene/best-before-and-use-by-dates).

Only mandatory ingredients count toward the match. Unspecified quantity means sufficient. Use-by dates follow the India calendar. Piece weights for produce are estimates. A tomato or onion is estimated at 90 g, potato 150 g and coconut 300 g. Cost is the cheapest available single pack type multiplied to cover each shortfall after subtracting the cart. It excludes delivery and coupons. Unavailable items disqualify a recipe under any finite budget. Popularity uses personal cooking history. Substitution notes do not silently change shopping decisions.

Guest data stays in browser storage. Signed-in customers sync their pantry, recipe saves, exclusions and cooking history to the existing SQLite user record or the RLS-protected user_pantry document in hosted mode. Apply migration 002 before hosting. Last saved state wins across devices. Review purchases and scans manually. Scan requires configured OpenAI Vision, and voice depends on browser recognition and microphone permission. Basic matching uses neither. Some new recipe content is English only.

Run node tests/kitchen.cjs and node tests/kitchen-account.cjs against the demo on 127.0.0.1:3125. Run npm test for deterministic matching, stock and migration checks.

## Try the flows

- Search for milk, pick the 500 ml Amul pack, add it and visit Smart Swap. Try a multi-line list with 2 litres milk, 5 kg rice and 1 kg onions in Snap & Shop. Confirm quantities before adding. Budget Basket limits product cost before delivery.
- Try SAVE10 on ₹300 or more. Delivery is ₹35 below ₹499. Use a sample mobile number like 9876543210 and PIN 534201 through 534204. Simulated UPI and card options never ask for bank details. The failure option allows retry.
- On the default Delta Fresh store place an order. Open Account from the menu. Select seller and advance it to Packed, then switch to delivery to complete the trip. Return to customer to inspect Orders. To test refunds, cancel a second prepaid demo order before packing and approve the request as admin. The local seller and driver serve store zero. The admin can advance other stores.
- For household sharing use two independent local sessions, create a household under Account, and enter the invite code in the second session. Treat it as a secret. Refresh to see replacements. Sharing does not reveal addresses or orders.
- With no OpenAI key, type a list. If enabled, image submissions go to OpenAI. Only upload lists you have permission to send. The app processes images in memory, strips metadata during conversion and does not save originals. Provider retention applies.

## Architecture

Next App Router serves the catch-all storefront, metadata, sitemap and API endpoints. app/shop.tsx owns the client views, Zustand cart, navigation and checkout. app/style.css contains responsive styles. lib/catalog.ts is the common catalog, search, shopping and pricing module. Products have stable numeric IDs. Preserve these IDs across releases. Prices use whole integer rupees and provider calls use integer paise. Images in public are generated WebP illustrations of product types. They are not photos of the exact branded SKU.

app/api/route.ts validates requests with Zod and runs local changes inside SQLite immediate transactions. Demo stock and orders are per workspace. Staff views operate on the same workspace through explicit role switching. The hosted path in lib/hosted.ts uses Supabase Auth, server-only database access and SQL functions for reservations and order transitions. Payment callbacks and webhooks use separate signature checks. app/api/vision handles optional image extraction. No model has authority to order or pay. Tracking polls every 15 seconds while visible.

## Hosted staging instructions

For new deployments generate a separate random 32-byte key encoded as hex. Store the text as BASKETLY_RATE_KEY in sensitive server settings and provision the SHA-256 digest of that text in basketly_private.limiter_config.digest after migration 008. Never put the key in a migration, browser bundle or log. Verify the staged checkout sign-in gate and counter updates before promoting. If the shared limiter is unavailable, reads and logout remain available while protected writes return 503.

Admin access requires a Supabase TOTP factor. Complete enrollment at /admin and keep the authenticator private. Configure custom SMTP and the /login redirect before enabling Confirm email. Verify delivery with a non-team test address and confirm existing accounts separately. Enabling confirmation for new registrations does not verify older accounts.

1. Use a fresh Supabase project. Apply all SQL files in supabase/migrations in numeric order through 008, then supabase/seed.sql. Existing rows are preserved. On upgrades apply only outstanding migrations.
2. Configure Supabase email and password authentication and email redirect URLs. Assign staff by inserting trusted Auth UUIDs into public.staff with role admin, seller or delivery and a valid store number (0, 1 or 2). Assign drivers before creating orders. Public signup creates customers only.
3. Import the folder into Vercel with the Next.js preset and Node 24. Configure .env.example values in server environment settings. Set SITE_URL to the staging HTTPS origin and BASKETLY_LIVE=true for Supabase. The SQLite demo is blocked on Vercel. Keep the service role, payment and model secrets private. Redeploy after changes.
4. Leave the payment variables unset for the cash-on-delivery MVP. Review and test the optional gateway integration separately before enabling online payments.
5. Optionally supply OPENAI_API_KEY and a vision model supporting structured responses. Verify extraction with non-sensitive samples. Supabase Storage is unused because uploads are transient.

## Verification

Run the checks below with Node.js 24. To enable GitHub Actions, move `.github/ci.yml.example` to `.github/workflows/ci.yml` in a commit with workflow permissions.

```sh
npm run lint
npm test
npm run build
```

The unit suite uses an isolated PostgreSQL-compatible database for authorization, order integrity and shared rate limits. Browser checks in `tests/*.cjs` require Chrome. Use a dedicated test deployment for scripts that create accounts.

## Contributing

Create a feature branch from `main`, run the checks above and open a pull request. Include mobile screenshots for visual changes and a migration for schema changes. Keep credentials, personal data and local databases out of commits and issues.
