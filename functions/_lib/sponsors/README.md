# Sponsor slots — backend

Exclusive sponsor slots for Stackpile, sold via Dodo Payments hosted checkout,
with **manual owner approval before anything goes live**. Frontend renders the
slots and the visible "Sponsored" label / `rel="sponsored nofollow"` links;
this backend only serves data and money state.

## Dodo test wiring (12 Dec 2026)

Test-mode products created under the Stackpile brand (brand/product info
under review; identity + bank approved). IDs live in
`dodo-test.env.example` (hashes only in `core.js`) (Preview
env template). Test webhook endpoint `ep_3NN6liCHx706wFfPINYFlb7l69F` →
`https://stackpile.dev/api/sponsors/webhook`
(payment.succeeded/failed, refund.succeeded/failed).
**Guard:** `checkoutConfig()` refuses `DODO_ENVIRONMENT=live` when any
known test product ID is configured (`DODO_PRODUCT_IDS_LIVE_REQUIRED`),
so test IDs can never enable production checkout. Production stays
`checkoutEnabled:false` until compliance approval + live products/keys.

## Slots & final prices (USD, config in `core.js`)

| Slot id          | Placement            | 30 days | 90 days |
| ---------------- | -------------------- | ------- | ------- |
| `home-strip`     | Homepage strip       | 79      | 199     |
| `home-tile`      | Homepage tile        | 49      | 119     |
| `tool-strip`     | Tool pages strip     | 99      | 249     |
| `guide-category` | Guide category pages | 59      | 149     |

Dates are UTC `YYYY-MM-DD`; `endDate` is the **inclusive** last live day
(30 days from Jan 1 ends Jan 30). One booking per slot per day, enforced by
the `reservation_days` primary key `(slot_id, day)` inside atomic D1 batches.

## API

- `GET /api/sponsors` → `{ ok, checkoutEnabled, slots, active, serverDate }`.
  `active` = approved + paid + today within window; no PII.
- `GET /api/sponsors/availability?slotId=&startDate=&durationDays=` →
  `{ ok, available, slotId, startDate, endDate, price, currency, checkoutEnabled, reason? }`
- `POST /api/sponsors/bookings` — JSON intake, fields exactly:
  `brand, description, link, logo, name, email, note, slotId, durationDays,
  startDate` (+ optional honeypot `companyWebsite`, must be empty).
  - Checkout disabled → `503 { ok:false, error:"checkout_disabled",
    emailFallback:"hello@stackpile.dev" }`, **nothing reserved**.
  - Enabled → reserves every day for a 45-minute pending hold, creates a Dodo
    checkout (`POST /checkouts`, `product_cart`, customer, metadata
    `booking_id/slot_id/duration_days/start_date/end_date`,
    `return_url`/`cancel_url` = `https://stackpile.dev/page/sponsors?booking=<id>`)
    → `{ ok, bookingId, checkoutUrl, expiresAt }`. Dodo failure releases the hold.
  - `409 dates_unavailable`, `400 validation_failed` (+ per-field codes),
    `429 rate_limited` (5/hour per hashed IP; raw IPs never stored).
- `POST /api/sponsors/webhook` — Dodo webhook. Standard Webhooks verification
  on the raw body (`webhook-id`/`webhook-timestamp`/`webhook-signature`,
  `whsec_` base64 secret, HMAC-SHA256 over `id.timestamp.body`, timing-safe,
  5-minute tolerance), idempotent by `webhook-id` (`webhook_events` table).
  Handles `payment.succeeded` (→ `paid_pending_approval`, **never auto-live**;
  product/amount/currency validated when present), `payment.failed` (release),
  `refund.succeeded` (release), `refund.failed` (revert to previous status),
  `dispute.opened/won/lost`.
- Admin (`Authorization: Bearer <SPONSORS_ADMIN_TOKEN>`, constant-time):
  - `GET /api/sponsors/admin/bookings?status=&limit=&offset=`
  - `POST /api/sponsors/admin/bookings/:id/approve|reject|deactivate|refund`
    with optional JSON `{ reason, note }`.
    - **approve**: only `paid_pending_approval`. If approval is after the
      booked start, the full duration is preserved by shifting the window to
      start today — only if those days are free, else `409` and nothing changes.
    - **reject**: unpaid → released + `rejected`. Paid → full Dodo refund
      (`POST /refunds`), status `refund_pending`.
    - **refund**: paid/live/scheduled → `refund_pending` via Dodo.
    - **deactivate**: live/scheduled → stops showing, releases today+future
      days. Also the manual force-release for a stuck `refund_pending`.

### Refund day-hold policy (deliberate)

While `refund_pending`, the sponsor is **not public** (status left
`approved`) but its days **stay reserved**, so the slot can't be resold until
the refund actually succeeds (`refund.succeeded` releases). If the refund
fails, the booking reverts to its previous status with days intact. Admin
`deactivate` force-releases if a refund is stuck.

Expired pending holds are cleaned up lazily (on public/availability/booking/
admin requests) in one transaction; public expiry is derived from dates, so
a finished sponsor disappears with no cron.

## Go-live checklist (no secrets in repo — Cloudflare Pages env only)

Checkout is disabled unless **all** of these are set on the Pages project
(Production; use Preview separately for testing):

| Name | Value |
| --- | --- |
| `SPONSORS_CHECKOUT_ENABLED` | `true` |
| `SPONSORS_DODO_COMPLIANCE_APPROVED` | `true` — only after Dodo compliance/KYC approval for selling sponsorships |
| `DODO_PAYMENTS_API_KEY` | secret |
| `DODO_PAYMENTS_WEBHOOK_KEY` | secret, `whsec_...` from the Dodo webhook endpoint |
| `SPONSORS_ADMIN_TOKEN` | secret, long random string |
| `DODO_ENVIRONMENT` | `test` → `https://test.dodopayments.com`, `live` → `https://live.dodopayments.com` (defaults to `test`) |
| `DODO_PRODUCT_HOME_STRIP_30` / `_90` | Dodo product IDs matching the prices above |
| `DODO_PRODUCT_HOME_TILE_30` / `_90` | " |
| `DODO_PRODUCT_TOOL_STRIP_30` / `_90` | " |
| `DODO_PRODUCT_GUIDE_CATEGORY_30` / `_90` | " |
| `SPONSORS_DB` | D1 binding (Pages → Settings → Functions → D1 database bindings) |

Steps:

1. Create the D1 database, bind it as `SPONSORS_DB`, apply the schema:
   `npx wrangler d1 execute <db-name> --remote --file=migrations/0001_sponsors.sql`
2. In Dodo (test mode first): create the 8 products at the prices above, set
   the product-ID env vars, register webhook
   `https://stackpile.dev/api/sponsors/webhook` for payment/refund/dispute
   events, copy its `whsec_` key.
3. Set all env vars with `DODO_ENVIRONMENT=test` and both `*_ENABLED`/
   `*_APPROVED` gates `true`; run a test purchase end-to-end (reserve →
   pay → `paid_pending_approval` → admin approve → slot live → refund).
4. Only then switch to live keys/products, `DODO_ENVIRONMENT=live`, and
   confirm Dodo compliance approval before flipping the compliance gate.

Until every gate is present the API still serves slots/availability shape
with `checkoutEnabled:false`, and bookings return the email fallback.

## Files

- `core.js` — pure logic: `SLOTS`, `validateBooking`, `addDays`, `dateRange`,
  `priceFor`, `isCheckoutConfigured`/`checkoutConfig`, `verifyDodoSignature`,
  `parseDodoEvent`, `canTransition`.
- `db.js` — D1 queries/batches. `dodo.js` — Dodo client. `http.js` — JSON,
  body limits, same-origin, admin auth, IP hashing. `service.js` — booking,
  webhook and admin orchestration. Handlers: `functions/api/sponsors*`.
- Schema: `migrations/0001_sponsors.sql`.
