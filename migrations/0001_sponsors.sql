-- Sponsor slots (Stackpile) — D1 schema, migration 0001.
--
-- Apply (after creating the D1 database and binding it as SPONSORS_DB in the
-- Cloudflare Pages project — see functions/_lib/sponsors/README.md):
--   npx wrangler d1 execute <db-name> --remote --file=migrations/0001_sponsors.sql
--
-- Exclusivity is enforced by reservation_days PRIMARY KEY (slot_id, day, booking_id):
-- one booking per slot per calendar day. Booking creation inserts the
-- booking row + every reserved day in ONE D1 batch (atomic transaction), so
-- a concurrent double-booking fails the whole batch and rolls back.
-- Dates are UTC YYYY-MM-DD; end_date is the inclusive last live day.

CREATE TABLE IF NOT EXISTS bookings (
  id                        TEXT PRIMARY KEY,
  slot_id                   TEXT NOT NULL CHECK (slot_id IN
                              ('home-strip','home-tile','tool-strip','guide-category')),
  duration_days             INTEGER NOT NULL CHECK (duration_days IN (30, 90)),
  start_date                TEXT NOT NULL,
  end_date                  TEXT NOT NULL CHECK (end_date >= start_date),
  brand                     TEXT NOT NULL,
  description               TEXT NOT NULL,
  link_url                  TEXT NOT NULL,
  logo_url                  TEXT NOT NULL DEFAULT '',
  contact_name              TEXT NOT NULL,
  contact_email             TEXT NOT NULL,
  note                      TEXT NOT NULL DEFAULT '',
  price_cents               INTEGER NOT NULL CHECK (price_cents > 0),
  currency                  TEXT NOT NULL DEFAULT 'USD',
  status                    TEXT NOT NULL CHECK (status IN
                              ('pending_payment','paid_pending_approval','approved',
                               'rejected','expired','failed','refund_pending',
                               'refunded','deactivated','disputed')),
  -- Status to restore if a refund fails / dispute is won.
  previous_status           TEXT,
  dodo_checkout_session_id  TEXT,
  dodo_payment_id           TEXT,
  dodo_refund_id            TEXT,
  -- Set when payment arrived but the original days could no longer be
  -- re-reserved; approval then needs shifted free dates or a refund.
  reservation_conflict      INTEGER NOT NULL DEFAULT 0,
  failure_reason            TEXT,
  admin_note                TEXT,
  ip_hash                   TEXT,
  expires_at                TEXT,  -- pending_payment hold expiry (ISO 8601 UTC)
  paid_at                   TEXT,
  approved_at               TEXT,
  rejected_at               TEXT,
  deactivated_at            TEXT,
  refunded_at               TEXT,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bookings_status_dates
  ON bookings (status, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_bookings_slot_dates
  ON bookings (slot_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_bookings_email_created
  ON bookings (contact_email, created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_ip_created
  ON bookings (ip_hash, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_payment_id
  ON bookings (dodo_payment_id) WHERE dodo_payment_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_checkout_session
  ON bookings (dodo_checkout_session_id) WHERE dodo_checkout_session_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS reservation_days (
  slot_id     TEXT NOT NULL CHECK (slot_id IN
                ('home-strip','home-tile','tool-strip','guide-category')),
  day         TEXT NOT NULL,  -- YYYY-MM-DD (UTC)
  booking_id  TEXT NOT NULL REFERENCES bookings (id),
  PRIMARY KEY (slot_id, day, booking_id)
);

CREATE INDEX IF NOT EXISTS idx_reservation_days_booking
  ON reservation_days (booking_id);
CREATE INDEX IF NOT EXISTS idx_reservation_days_day
  ON reservation_days (day);

-- Webhook idempotency: one row per Standard Webhooks webhook-id.
-- processed_at NULL = claimed but not finished (sender should retry).
CREATE TABLE IF NOT EXISTS webhook_events (
  id            TEXT PRIMARY KEY,  -- webhook-id header
  event_type    TEXT,
  booking_id    TEXT,
  payment_id    TEXT,
  payload_json  TEXT,              -- truncated raw payload, for admin forensics
  result        TEXT,              -- applied | ignored | mismatch | duplicate ...
  received_at   TEXT NOT NULL,
  processed_at  TEXT
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_booking
  ON webhook_events (booking_id, received_at);
