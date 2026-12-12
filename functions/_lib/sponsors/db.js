/**
 * Sponsor D1 access. Multi-statement writes go through db.batch(), which D1
 * runs as one atomic transaction: any failure (e.g. a reservation_days
 * primary-key clash = slot already taken that day) rolls back everything.
 * That PK, not application checks, is the double-booking guard.
 */
import { dateRange } from "./core.js";

export function nowIso(now = new Date()) {
  return now.toISOString();
}

/**
 * Lazily expire pending_payment holds past their expiry and free their days.
 * Cheap no-op (one SELECT) when nothing is expired.
 */
export async function cleanupExpired(db, now = new Date()) {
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

/** Days in [startDate, endDate] already reserved for slotId by someone else. */
export async function findConflicts(db, slotId, startDate, endDate, excludeBookingId = null) {
  const { results } = await db
    .prepare(
      `SELECT day, booking_id FROM reservation_days
        WHERE slot_id = ? AND day BETWEEN ? AND ?
          AND (? IS NULL OR booking_id != ?)
        ORDER BY day`,
    )
    .bind(slotId, startDate, endDate, excludeBookingId, excludeBookingId)
    .all();
  return results || [];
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

/* Reserved day-ranges per slot from today on (paid, approved or on a pending
   hold). Public timeline only: slot + dates, no brand, contact or payment data. */
export async function getBookedRanges(db, today) {
  const { results } = await db
    .prepare(
      `SELECT slot_id, MIN(day) AS start_date, MAX(day) AS end_date
         FROM reservation_days
        WHERE day >= ?
        GROUP BY slot_id, booking_id
        ORDER BY slot_id, start_date`,
    )
    .bind(today)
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

function reservationInserts(db, booking) {
  return dateRange(booking.startDate, booking.durationDays).map((day) =>
    db.prepare(
      "INSERT INTO reservation_days (slot_id, day, booking_id) VALUES (?, ?, ?)",
    ).bind(booking.slotId, day, booking.id),
  );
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
  return /constraint|unique|primary key/i.test(String((err && err.message) || err));
}
