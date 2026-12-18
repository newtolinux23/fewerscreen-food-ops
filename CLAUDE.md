# FewerScreen Food Ops

Multi-tenant meal-prep storefront + kitchen ops. Tenant #1: **The Chef By The Cooper** (`cooper`), Puerto Rican meal prep & catering, Arlington/DFW.

## Stack
- Next.js 15 App Router, React 19, Tailwind 4, framer-motion
- Deployed to **Cloudflare Workers** via `@opennextjs/cloudflare` (`wrangler.jsonc`, worker `fewerscreen-food-ops`)
- Supabase Postgres (`supabase/schema.sql`), accessed server-side over PostgREST `fetch` (no SDK, edge-safe)
- Square Payment Links via REST (`src/lib/square.ts`)

## Commands
```bash
npm run dev          # local Next dev
npm run typecheck    # tsc --noEmit
npm test             # pricing rules + copy checks
npm run build        # next build
npm run preview      # OpenNext build + local workerd preview
npm run deploy       # OpenNext build + wrangler deploy
```

## Layout
- `tenants/<id>.json` — tenant config: contact, pricing (cents), cutoff, Monday windows, domains, attribution keys, media flags. **Single source of truth.** Read via `src/lib/tenant.ts`.
- `src/data/storefront.ts` — menu + bilingual copy (EN/ES). Prices/contact come from tenant config.
- `src/lib/pricing.ts` — `quotePlates()`: official price for any count up to `maxPlatesPerOrder` (singles, 3-plate combo, combo + 1, 5 box or 10 boxes + extra plates at the box rate + `extraPlateSurchargeCents`). Shared by the cart and `validateOrder()`. `tierSize` in an order = number of plates.
- `src/lib/delivery.ts` — `estimateDelivery(text)`: fee estimate from a ZIP/city/address (offline, `src/data/dfw-places.json`). `ordering.deliveryEstimate`: base covers the first miles, then per mile (lower rate on long trips), from the kitchen ZIP, tuned to Chef's quotes; `deliveryZones` holds fixed prices (Irving, Heath/Forney) and the Tuesday route. Always a suggestion: the customer can propose another fee (`delivery.feeOfferCents`), Chef settles it, and it is never charged automatically.
- `src/components/DeliveryEstimator.tsx` — the calculator, shown under "How the week works" and in checkout; state (`DeliveryPlan`) is shared with the chat.
- Dish photos: one path per dish, `public/images/menu/<dish-id>.jpg`. `next.config.ts` lists the files at build time; a missing file shows "Photo coming soon".
- `src/components/BilingualAIChatDrawer.tsx` — scripted (not LLM) bilingual ordering chat. Slot-filling intake per order path:
  - `weekly_prep`: cart (any number of plates) → Volcan Mofongo protein (if in box) → mods/allergies → Monday window → address → delivery fee (accept / propose) → name+phone → review → `/api/checkout`
  - `special_order`: details → (mofongo) → mods → when → address → contact → `/api/orders`
  - `catering`: event type → headcount → date → dietary → address → contact → `/api/orders`
  - Any failure offers SMS/WhatsApp to the kitchen with a prefilled summary.
- `src/lib/attribution.ts` — captures `?src=fb|ig|tt|wa|repeat`, `utm_*`, `fbclid|gclid|ttclid` (last touch, 30 days, localStorage `fs_attr_<tenant>`) → included in every order payload → stored on `orders` and in Square order metadata.
- `src/lib/orders.ts` — `OrderPayload` contract + server-side `validateOrder()` (pricing computed server-side from tenant config; client prices ignored).
- `src/app/api/checkout` — weekly box → Square Payment Link (+ records order). `src/app/api/orders` — special/catering requests.
- `supabase/schema.sql` — idempotent; run in the Supabase SQL editor.

## Env (Worker vars / secrets)
| Name | Kind | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | var | canonical/OG base URL |
| `SQUARE_ENVIRONMENT` | var | `sandbox` (default) or `production` |
| `SQUARE_LOCATION_ID` | var | per environment |
| `SQUARE_ACCESS_TOKEN` | secret | `wrangler secret put SQUARE_ACCESS_TOKEN` |
| `SUPABASE_URL` | secret | |
| `SUPABASE_SERVICE_ROLE_KEY` | secret | server only, never `NEXT_PUBLIC_` |

Local: put them in `.dev.vars` (gitignored). Without Square → orders are recorded and the kitchen texts a pay link. Without Square *and* Supabase → API returns 503 and the chat falls back to SMS/WhatsApp.

## Rules
- No runtime `fs` / Node-only APIs in routes: everything must run on Workers. Media flags live in tenant config (e.g. `media.heroVideo`).
- Every table has `tenant_id`; RLS = tenant membership (`is_tenant_member`). Storefront writes only through `create_order()` with the service role.
- Copy voice: warm Boricua family kitchen, light Spanglish, "Chef" (no pronouns). Never fabricate scarcity stats, reviews or "AI" claims.
- DNS changes: back up first (`dns-backup-YYYYMMDD.json`, gitignored), show diff, get approval.

## Domains
- `thechefbythecooper.com` (+ `www`) — storefront, live on the Worker since 2026-12-17. Registered at Porkbun, DNS on **Cloudflare** (NS sage/stella). Keep `links.thechefbythecooper.com` (CNAME → GitHub Pages, DNS only).
- `eats.fewerscreen.com` — the app (`/ops`, `/tv`, `/route` in Phase 2). Attached to the Worker as a custom domain; `fewerscreen.com` DNS on **Cloudflare**. Also serves the storefront until the chef domain is cut over.
- `thechefbythecooper.com` stays the canonical customer URL (`NEXT_PUBLIC_SITE_URL`). Never point canonical at a fewerscreen.com host.
- Custom domains are added in `wrangler.jsonc` `routes` (`custom_domain: true`) once the zone is on Cloudflare.

## Phase 2 plug-in points (no refactor needed)
- `/ops` — reads `orders`, `order_items`, `customers`, `inventory_notes`, `catering_leads`, `menu_items` as an authenticated `tenant_members` user.
- `/tv` — `kitchen_production` view + realtime on `orders`/`order_items`.
- `/route` — `delivery_routes` + `delivery_stops` (realtime enabled).
- Host → tenant: resolve `tenants.storefront_domains` / `ops_domain`; `TENANT` in `src/lib/tenant.ts` becomes a per-request lookup with the same shape.
- Catering leads: load treg.to CSV into `catering_leads_staging`, then `select promote_catering_leads('cooper','treg');`.
