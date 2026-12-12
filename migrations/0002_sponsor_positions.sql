-- Sponsor positions: several positions per placement (home-strip-1..3,
-- home-tile-1..2, tool-strip-1..2, guide-category-1).
--
-- SQLite cannot alter a CHECK constraint, so bookings and reservation_days are
-- rebuilt WITHOUT the 4-value slot_id CHECK (core.js validates slot ids) and
-- the four legacy ids are renamed to position 1 of their placement.
-- Exclusivity is unchanged: reservation_days PRIMARY KEY (slot_id, day).
--
-- Apply after 0001 (take a D1 export first):
--   npx wrangler d1 execute <db-name> --remote --file=migrations/0002_sponsor_positions.sql
--
-- Safe order: apply this BEFORE deploying the matching code. The code also
-- accepts the legacy ids as aliases, so a short overlap does not break bookings.

-- Ordered so no foreign key is ever violated (child table first), which also
-- works when the runner executes each statement on its own.

CREATE TABLE bookings_new (
  id                        TEXT PRIMARY KEY,
  slot_id                   TEXT NOT NULL,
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
  previous_status           TEXT,
  dodo_checkout_session_id  TEXT,
  dodo_payment_id           TEXT,
  dodo_refund_id            TEXT,
  reservation_conflict      INTEGER NOT NULL DEFAULT 0,
  failure_reason            TEXT,
  admin_note                TEXT,
  ip_hash                   TEXT,
  expires_at                TEXT,
  paid_at                   TEXT,
  approved_at               TEXT,
  rejected_at               TEXT,
  deactivated_at            TEXT,
  refunded_at               TEXT,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL
);

INSERT INTO bookings_new
SELECT id,
       CASE slot_id
         WHEN 'home-strip' THEN 'home-strip-1'
         WHEN 'home-tile' THEN 'home-tile-1'
         WHEN 'tool-strip' THEN 'tool-strip-1'
         WHEN 'guide-category' THEN 'guide-category-1'
         ELSE slot_id
       END,
       duration_days, start_date, end_date, brand, description, link_url, logo_url,
       contact_name, contact_email, note, price_cents, currency, status, previous_status,
       dodo_checkout_session_id, dodo_payment_id, dodo_refund_id, reservation_conflict,
       failure_reason, admin_note, ip_hash, expires_at, paid_at, approved_at, rejected_at,
       deactivated_at, refunded_at, created_at, updated_at
  FROM bookings;

CREATE TABLE reservation_days_tmp AS
SELECT CASE slot_id
         WHEN 'home-strip' THEN 'home-strip-1'
         WHEN 'home-tile' THEN 'home-tile-1'
         WHEN 'tool-strip' THEN 'tool-strip-1'
         WHEN 'guide-category' THEN 'guide-category-1'
         ELSE slot_id
       END AS slot_id,
       day, booking_id
  FROM reservation_days;

DROP TABLE reservation_days;
DROP TABLE bookings;
ALTER TABLE bookings_new RENAME TO bookings;

CREATE TABLE reservation_days (
  slot_id     TEXT NOT NULL,
  day         TEXT NOT NULL,  -- YYYY-MM-DD (UTC)
  booking_id  TEXT NOT NULL REFERENCES bookings (id),
  PRIMARY KEY (slot_id, day)
);

INSERT INTO reservation_days (slot_id, day, booking_id)
SELECT slot_id, day, booking_id FROM reservation_days_tmp;

DROP TABLE reservation_days_tmp;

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
CREATE INDEX IF NOT EXISTS idx_reservation_days_booking
  ON reservation_days (booking_id);
CREATE INDEX IF NOT EXISTS idx_reservation_days_day
  ON reservation_days (day);
