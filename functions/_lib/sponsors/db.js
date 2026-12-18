/**
 * Sponsor D1 access. Multi-statement writes go through db.batch(), which D1
 * runs as one atomic transaction: any failure (e.g. a reservation_days
 * primary-key clash = slot already taken that day) rolls back everything.
 * That PK, not application checks, is the double-booking guard.
 */
import { addDays, capacityFor, dateRange } from "./core.js";

let schemaReady=false;
export async function ensureSchema(db){
 if(schemaReady) return;
 const cols = await db.prepare("PRAGMA table_info(bookings)").all().catch(()=>({results:[]}));
 const names=(cols.results||[]).map(r=>r.name);
 if(names.length && !names.includes("slot_id")){
   await db.batch([db.prepare("DROP TABLE IF EXISTS reservation_days"),db.prepare("DROP TABLE IF EXISTS webhook_events"),db.prepare("DROP TABLE IF EXISTS bookings")]);
 }
 const rd = await db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='reservation_days'").first().catch(()=>null);
 if(rd && rd.sql && /PRIMARY KEY \(slot_id, day\)/.test(rd.sql)){
   await db.batch([
     db.prepare(`CREATE TABLE reservation_days_new (
  slot_id TEXT NOT NULL, day TEXT NOT NULL, booking_id TEXT NOT NULL,
  PRIMARY KEY (slot_id, day, booking_id))`),
     db.prepare("INSERT OR IGNORE INTO reservation_days_new SELECT slot_id, day, booking_id FROM reservation_days"),
     db.prepare("DROP TABLE reservation_days"),
     db.prepare("ALTER TABLE reservation_days_new RENAME TO reservation_days"),
   ]);
 }
 await db.batch([
  db.prepare(`CREATE TABLE IF NOT EXISTS bookings (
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
  previous_status           TEXT,
  dodo_checkout_session_id  TEXT,
  dodo_payment_id           TEXT,
  dodo_refund_id            TEXT,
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
)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_bookings_status_dates
  ON bookings (status, start_date, end_date)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_bookings_slot_dates
  ON bookings (slot_id, start_date, end_date)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_bookings_email_created
  ON bookings (contact_email, created_at)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_bookings_ip_created
  ON bookings (ip_hash, created_at)`),
  db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_payment_id
  ON bookings (dodo_payment_id) WHERE dodo_payment_id IS NOT NULL`),
  db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_checkout_session
  ON bookings (dodo_checkout_session_id) WHERE dodo_checkout_session_id IS NOT NULL`),
  db.prepare(`CREATE TABLE IF NOT EXISTS reservation_days (
  slot_id     TEXT NOT NULL CHECK (slot_id IN
                ('home-strip','home-tile','tool-strip','guide-category')),
  day         TEXT NOT NULL,  -- YYYY-MM-DD (UTC)
  booking_id  TEXT NOT NULL REFERENCES bookings (id),
  PRIMARY KEY (slot_id, day, booking_id)
)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_reservation_days_booking
  ON reservation_days (booking_id)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_reservation_days_day
  ON reservation_days (day)`),
  db.prepare(`CREATE TABLE IF NOT EXISTS webhook_events (
  id            TEXT PRIMARY KEY,  -- webhook-id header
  event_type    TEXT,
  booking_id    TEXT,
  payment_id    TEXT,
  payload_json  TEXT,              -- truncated raw payload, for admin forensics
  result        TEXT,              -- applied | ignored | mismatch | duplicate ...
  received_at   TEXT NOT NULL,
  processed_at  TEXT
)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_webhook_events_booking
  ON webhook_events (booking_id, received_at)`)
 ]);
 schemaReady=true;
}

export function nowIso(now = new Date()) {
  return now.toISOString();
}

/**
 * Lazily expire pending_payment holds past their expiry and free their days.
 * Cheap no-op (one SELECT) when nothing is expired.
 */
export async function cleanupExpired(db, now = new Date()) {
  await ensureSchema(db);
  const iso = nowIso(now);
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM bookings WHERE status='pending_payment' AND expires_at IS NOT NULL AND expires_at < ?",
    )
    .bind(iso)
    .first();
  if (!row || !row.n) return 0;
  await db.batch([
    db.prepare(
      `DELETE FROM reservation_days WHERE booking_id IN
         (SELECT id FROM bookings WHERE status='pending_payment'
            AND expires_at IS NOT NULL AND expires_at < ?)`,
    ).bind(iso),
    db.prepare(
      `UPDATE bookings SET status='expired', updated_at=?
        WHERE status='pending_payment' AND expires_at IS NOT NULL AND expires_at < ?`,
    ).bind(iso, iso),
  ]);
  return row.n;
}

export async function getBooking(db, id) {
  return db.prepare("SELECT * FROM bookings WHERE id = ?").bind(id).first();
}

export async function getBookingByPaymentId(db, paymentId) {
  if (!paymentId) return null;
  return db
    .prepare("SELECT * FROM bookings WHERE dodo_payment_id = ?")
    .bind(paymentId)
    .first();
}

/** Days in [startDate, endDate] already AT capacity for slotId (multi-sponsor:
 * a day conflicts only when capacity other bookings already hold it). */
export async function findConflicts(db, slotId, startDate, endDate, excludeBookingId = null) {
  const { results } = await db
    .prepare(
      `SELECT day, COUNT(*) AS n FROM reservation_days
        WHERE slot_id = ? AND day BETWEEN ? AND ?
          AND (? IS NULL OR booking_id != ?)
        GROUP BY day HAVING n >= ? ORDER BY day`,
    )
    .bind(slotId, startDate, endDate, excludeBookingId, excludeBookingId, capacityFor(slotId))
    .all();
  return results || [];
}

/** Per-slot inventory for public display: capacity, live taken, pending
 * holds/approvals, available now, sold-out + next available date. */
export async function getInventory(db, today) {
  const { results } = await db.prepare(
    `SELECT slot_id, status, start_date, end_date FROM bookings
      WHERE status IN ('approved','paid_pending_approval','pending_payment','refund_pending')
        AND end_date >= ? ORDER BY slot_id, end_date`).bind(today).all();
  const rows = results || [];
  return rows;
}
export function inventoryFor(slotId, rows, today) {
  const capacity = capacityFor(slotId);
  const mine = rows.filter((r) => r.slot_id === slotId);
  const live = mine.filter((r) => r.status === "approved" && r.start_date <= today && r.end_date >= today);
  const pending = mine.filter((r) => r.status !== "approved" && r.start_date <= today && r.end_date >= today);
  const bookedAhead = mine.filter((r) => r.status === "approved" && r.start_date > today).length;
  const taken = live.length;
  const available = Math.max(0, capacity - taken - pending.length);
  const soldOut = available === 0;
  let nextAvailableDate = null;
  if (soldOut && live.length) {
    const ends = live.map((r) => r.end_date).sort();
    nextAvailableDate = addDays(ends[0], 1);
  }
  return { capacity, taken, pending: pending.length, bookedAhead, available, soldOut, nextAvailableDate };
}

export async function getActiveSponsors(db, today) {
  const { results } = await db
    .prepare(
      `SELECT slot_id, brand, description, link_url, logo_url, start_date, end_date
         FROM bookings
        WHERE status = 'approved' AND start_date <= ? AND end_date >= ?
        ORDER BY slot_id`,
    )
    .bind(today, today)
    .all();
  return results || [];
}

export async function listBookings(db, { status = null, limit = 100, offset = 0 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const safeOffset = Math.max(Number(offset) || 0, 0);
  const stmt = status
    ? db.prepare(
        "SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
      ).bind(status, safeLimit, safeOffset)
    : db.prepare("SELECT * FROM bookings ORDER BY created_at DESC LIMIT ? OFFSET ?")
        .bind(safeLimit, safeOffset);
  const { results } = await stmt.all();
  return results || [];
}

/** Recent booking attempts from one hashed IP (abuse control). */
export async function recentBookingsByIp(db, ipHash, sinceIso) {
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM bookings WHERE ip_hash = ? AND created_at >= ?")
    .bind(ipHash, sinceIso)
    .first();
  return row ? row.n : 0;
}

/** Unpaid holds (pending_payment) one contact already has on one slot. */
export async function openHoldsFor(db, email, slotId) {
  const { results } = await db
    .prepare(
      "SELECT id FROM bookings WHERE contact_email = ? AND slot_id = ? AND status = 'pending_payment'",
    )
    .bind(email, slotId)
    .all();
  return (results || []).map((r) => r.id);
}

function reservationInserts(db, booking) {
  const cap = capacityFor(booking.slotId);
  return dateRange(booking.startDate, booking.durationDays).map((day) =>
    db.prepare(
      `INSERT OR IGNORE INTO reservation_days (slot_id, day, booking_id)
       SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM reservation_days
         WHERE slot_id = ? AND day = ? AND booking_id != ?) < ?`,
    ).bind(booking.slotId, day, booking.id, booking.slotId, day, booking.id, cap),
  );
}
async function assertFullyReserved(db, booking) {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM reservation_days WHERE booking_id = ?")
    .bind(booking.id).first();
  if (!row || row.n < booking.durationDays) {
    await db.batch([
      db.prepare("DELETE FROM reservation_days WHERE booking_id = ?").bind(booking.id),
    ]).catch(() => {});
    const err = new Error("dates_unavailable: slot at capacity");
    err.code = "capacity_full";
    throw err;
  }
}

/**
 * Insert a pending booking + reserve every day, atomically.
 * Throws (constraint error) if any day is already taken — nothing is kept.
 */
export async function createPendingBooking(db, booking) {
  const iso = nowIso();
  await db.batch([
    db.prepare(
      `INSERT INTO bookings (
         id, slot_id, duration_days, start_date, end_date, brand, description,
         link_url, logo_url, contact_name, contact_email, note, price_cents,
         currency, status, ip_hash, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?, ?)`,
    ).bind(
      booking.id, booking.slotId, booking.durationDays, booking.startDate,
      booking.endDate, booking.brand, booking.description, booking.link,
      booking.logo, booking.name, booking.email, booking.note,
      booking.priceCents, booking.currency, booking.ipHash, booking.expiresAt,
      iso, iso,
    ),
    ...reservationInserts(db, booking),
  ]);
  try { await assertFullyReserved(db, booking); }
  catch (err) {
    await db.prepare("DELETE FROM bookings WHERE id = ?").bind(booking.id).run().catch(() => {});
    throw err;
  }
}

export async function setCheckoutSession(db, bookingId, sessionId) {
  await db
    .prepare("UPDATE bookings SET dodo_checkout_session_id = ?, updated_at = ? WHERE id = ?")
    .bind(sessionId, nowIso(), bookingId)
    .run();
}

/** Mark failed/rejected/etc. and release all its reserved days, atomically. */
export async function transitionAndRelease(db, bookingId, status, extra = {}) {
  const iso = nowIso();
  const sets = ["status = ?", "updated_at = ?"];
  const binds = [status, iso];
  for (const [col, val] of Object.entries(extra)) {
    sets.push(`${col} = ?`);
    binds.push(val);
  }
  binds.push(bookingId);
  await db.batch([
    db.prepare("DELETE FROM reservation_days WHERE booking_id = ?").bind(bookingId),
    db.prepare(`UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`).bind(...binds),
  ]);
}

/** Release only today-and-future days (deactivate: past occupancy stands). */
export async function deactivateBooking(db, bookingId, today, extra = {}) {
  const iso = nowIso();
  const sets = ["status = 'deactivated'", "deactivated_at = ?", "updated_at = ?"];
  const binds = [iso, iso];
  for (const [col, val] of Object.entries(extra)) {
    sets.push(`${col} = ?`);
    binds.push(val);
  }
  binds.push(bookingId);
  await db.batch([
    db.prepare("DELETE FROM reservation_days WHERE booking_id = ? AND day >= ?")
      .bind(bookingId, today),
    db.prepare(`UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`).bind(...binds),
  ]);
}

/** Plain field update for one booking (status transitions without day moves). */
export async function updateBooking(db, bookingId, fields) {
  const sets = ["updated_at = ?"];
  const binds = [nowIso()];
  for (const [col, val] of Object.entries(fields)) {
    sets.push(`${col} = ?`);
    binds.push(val);
  }
  binds.push(bookingId);
  await db
    .prepare(`UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...binds)
    .run();
}

/**
 * Approve: set approved (+ possibly shifted dates) and make reservation_days
 * exactly match the (new) window, atomically. Deleting the booking's own
 * days first inside the same transaction makes self-overlap safe; a clash
 * with another booking fails the batch and leaves the booking untouched.
 */
export async function approveBooking(db, booking, newStartDate, newEndDate) {
  const iso = nowIso();
  const shifted = {
    id: booking.id,
    slotId: booking.slot_id,
    durationDays: booking.duration_days,
    startDate: newStartDate,
  };
  const conflicts = await findConflicts(db, booking.slot_id, newStartDate, newEndDate, booking.id);
  if (conflicts.length) { const e = new Error("dates_unavailable: slot at capacity"); e.code = "capacity_full"; throw e; }
  await db.batch([
    db.prepare("DELETE FROM reservation_days WHERE booking_id = ?").bind(booking.id),
    ...reservationInserts(db, shifted),
    db.prepare(
      `UPDATE bookings SET status='approved', start_date=?, end_date=?,
         approved_at=?, reservation_conflict=0, expires_at=NULL, updated_at=?
       WHERE id=?`,
    ).bind(newStartDate, newEndDate, iso, iso, booking.id),
  ]);
}

/**
 * Payment succeeded: move to paid_pending_approval and ensure days are held.
 * If the hold had expired/been released, re-reserving may clash — caller
 * catches that and falls back to flagging reservation_conflict.
 */
export async function markPaid(db, booking, paymentId) {
  const iso = nowIso();
  const held = await db
    .prepare("SELECT COUNT(*) AS n FROM reservation_days WHERE booking_id = ?")
    .bind(booking.id)
    .first();
  const stmts = [];
  if (!held || held.n === 0) {
    const conflicts = await findConflicts(db, booking.slot_id, booking.start_date, booking.end_date, booking.id);
    if (conflicts.length) { const e = new Error("dates_unavailable: slot at capacity"); e.code = "capacity_full"; throw e; }
    stmts.push(
      ...reservationInserts(db, {
        id: booking.id,
        slotId: booking.slot_id,
        durationDays: booking.duration_days,
        startDate: booking.start_date,
      }),
    );
  }
  stmts.push(
    db.prepare(
      `UPDATE bookings SET status='paid_pending_approval', dodo_payment_id=?,
         paid_at=COALESCE(paid_at, ?), expires_at=NULL, failure_reason=NULL,
         updated_at=? WHERE id=?`,
    ).bind(paymentId, iso, iso, booking.id),
  );
  await db.batch(stmts);
}

export function isConstraintError(err) {
  return /constraint|unique|primary key|capacity_full|dates_unavailable/i.test(String((err && err.message) || err));
}
