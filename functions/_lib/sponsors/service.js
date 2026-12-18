/**
 * Sponsor service layer: booking creation, webhook processing, admin actions.
 * Handlers in functions/api/sponsors/** are thin wrappers around these.
 *
 * Money/safety rules enforced here:
 *  - Checkout disabled (any gate missing) => 503, nothing reserved/written.
 *  - Payment success NEVER makes a sponsor live: paid_pending_approval only.
 *    A human approves via the admin API.
 *  - Refund/reject-paid: sponsor stops being public immediately (status
 *    leaves 'approved') but its days stay RESERVED while refund_pending, so
 *    the slot cannot be resold until the refund actually succeeds. If the
 *    refund fails, the booking reverts to previous_status. Admin
 *    'deactivate' on a refund_pending booking is the manual force-release.
 */
import {
  EMAIL_FALLBACK, PENDING_EXPIRY_MINUTES, addDays, canTransition,
  checkoutConfig, endDateFor, parseDodoEvent, productEnvName, publicSlots,
  todayUTC, validateAvailability, validateBooking,
} from "./core.js";
import {
  approveBooking, cleanupExpired, createPendingBooking, deactivateBooking,
  findConflicts, getActiveSponsors, getBooking, getBookingByPaymentId, getInventory, inventoryFor,
  isConstraintError, listBookings, markPaid, nowIso, openHoldsFor, recentBookingsByIp,
  setCheckoutSession, transitionAndRelease, updateBooking,
} from "./db.js";
import { createCheckoutSession, createRefund } from "./dodo.js";
import { clientIp, hashIp, json } from "./http.js";

const SITE_ORIGIN = "https://stackpile.dev";
const RATE_LIMIT_PER_HOUR = 5;

// ------------------------------------------------------------ public API ---

export async function publicSponsors(env) {
  const config = checkoutConfig(env);
  const today = todayUTC();
  let active = [];
  let inventoryRows = [];
  if (env.SPONSORS_DB && typeof env.SPONSORS_DB.prepare === "function") {
    try {
      await cleanupExpired(env.SPONSORS_DB);
      inventoryRows = await getInventory(env.SPONSORS_DB, today).catch(() => []);
      const rows = await getActiveSponsors(env.SPONSORS_DB, today);
      // Public shape only — no contact name/email/note/payment ids, ever.
      active = rows.map((r) => ({
        slotId: r.slot_id,
        brand: r.brand,
        description: r.description,
        url: r.link_url,
        logoUrl: r.logo_url || null,
        startDate: r.start_date,
        endDate: r.end_date,
      }));
    } catch {
      active = []; // DB hiccup must not break the public slots listing.
    }
  }
  const slots = publicSlots(true).map((slot) => ({
    ...slot,
    inventory: inventoryFor(slot.id, inventoryRows, today),
  }));
  const totals = slots.reduce((t, s) => ({
    capacity: t.capacity + s.inventory.capacity,
    taken: t.taken + s.inventory.taken,
    pending: t.pending + s.inventory.pending,
    available: t.available + s.inventory.available,
  }), { capacity: 0, taken: 0, pending: 0, available: 0 });
  return json(
    {
      ok: true,
      checkoutEnabled: config.enabled,
      slots,
      inventory: totals,
      active,
      serverDate: today,
    },
    200,
    { "cache-control": "public, max-age=60" },
  );
}

export async function availability(env, params) {
  const config = checkoutConfig(env);
  const checked = validateAvailability(params);
  if (!checked.ok) {
    return json({ ok: false, error: "validation_failed", fields: checked.errors }, 400);
  }
  const v = checked.value;
  const base = {
    ok: true,
    slotId: v.slotId,
    startDate: v.startDate,
    endDate: v.endDate,
    price: v.price,
    currency: v.currency,
    checkoutEnabled: config.enabled,
  };
  if (!env.SPONSORS_DB || typeof env.SPONSORS_DB.prepare !== "function") {
    return json({ ...base, available: false, reason: "checkout_disabled" });
  }
  let conflicts;
  try {
    await cleanupExpired(env.SPONSORS_DB);
    conflicts = await findConflicts(env.SPONSORS_DB, v.slotId, v.startDate, v.endDate);
  } catch (err) {
    // Public endpoint: never echo the raw D1 error (schema/table names).
    console.error("sponsors availability db_error", err);
    return json({ ok: false, error: "db_error" }, 500);
  }
  const invRows = await getInventory(env.SPONSORS_DB, todayUTC()).catch(() => []);
  const inventory = inventoryFor(v.slotId, invRows, todayUTC());
  if (!config.enabled) {
    // Checkout off: never claim bookable availability. datesFree is
    // indicative only for the email-enquiry path; nothing is held.
    return json({ ...base, available: false, reason: "checkout_disabled", datesFree: conflicts.length === 0, inventory });
  }
  if (conflicts.length > 0) {
    return json({ ...base, available: false, reason: "dates_unavailable", inventory });
  }
  return json({ ...base, available: true, inventory });
}

// -------------------------------------------------------------- bookings ---

export async function createBooking(env, request, input) {
  const checked = validateBooking(input);
  if (!checked.ok) {
    return json({ ok: false, error: "validation_failed", fields: checked.errors }, 400);
  }
  const config = checkoutConfig(env);
  if (!config.enabled) {
    // Reserve nothing, write nothing — email is the fallback path.
    return json(
      { ok: false, error: "checkout_disabled", emailFallback: EMAIL_FALLBACK },
      503,
    );
  }
  const db = env.SPONSORS_DB;
  const v = checked.value;
  await cleanupExpired(db);

  const ipHash = await hashIp(clientIp(request), env.SPONSORS_ADMIN_TOKEN);
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  if ((await recentBookingsByIp(db, ipHash, since)) >= RATE_LIMIT_PER_HOUR) {
    return json({ ok: false, error: "rate_limited" }, 429);
  }

  /* A buyer who backs out of Dodo checkout and tries again must not hold a
     second unit (every slot has capacity > 1): release their earlier unpaid
     hold on this slot first. A late payment on the old session still lands
     in the approval queue through the normal reservation-conflict path. */
  const staleHolds = await openHoldsFor(db, v.email, v.slotId);
  for (const holdId of staleHolds) {
    await transitionAndRelease(db, holdId, "expired", {
      failure_reason: "superseded_by_new_booking",
    });
  }

  const booking = {
    ...v,
    id: crypto.randomUUID(),
    ipHash,
    expiresAt: new Date(Date.now() + PENDING_EXPIRY_MINUTES * 60 * 1000).toISOString(),
  };
  try {
    await createPendingBooking(db, booking);
  } catch (err) {
    if (isConstraintError(err)) {
      return json({ ok: false, error: "dates_unavailable" }, 409);
    }
    throw err;
  }

  let session;
  try {
    session = await createCheckoutSession(env, {
      productId: env[productEnvName(v.slotId, v.durationDays)],
      booking,
      returnUrl: `${SITE_ORIGIN}/page/sponsors?booking=${booking.id}`,
      cancelUrl: `${SITE_ORIGIN}/page/sponsors?booking=${booking.id}&cancelled=1`,
    });
  } catch (err) {
    // Release the hold so the slot is sellable again.
    await transitionAndRelease(db, booking.id, "failed", {
      failure_reason: String((err && err.message) || "dodo_error").slice(0, 200),
    }).catch(() => {});
    return json(
      { ok: false, error: "checkout_failed", emailFallback: EMAIL_FALLBACK },
      502,
    );
  }
  if (session.sessionId) {
    // Best-effort: webhook matches on metadata booking_id regardless.
    await setCheckoutSession(db, booking.id, session.sessionId).catch(() => {});
  }
  return json({
    ok: true,
    bookingId: booking.id,
    checkoutUrl: session.checkoutUrl,
    expiresAt: booking.expiresAt,
  });
}

// --------------------------------------------------------------- webhook ---

/**
 * Process one verified Dodo event. Returns a result string recorded on the
 * webhook_events row. Never throws for business mismatches (recorded as
 * 'mismatch' for admin follow-up); throws only on infra errors so the
 * sender retries.
 */
export async function processDodoEvent(env, payload) {
  const db = env.SPONSORS_DB;
  const event = parseDodoEvent(payload);
  if (!event) return "ignored:unparseable";

  let booking = event.bookingId ? await getBooking(db, event.bookingId) : null;
  if (!booking && event.paymentId) booking = await getBookingByPaymentId(db, event.paymentId);
  if (!booking) return "ignored:unknown_booking";

  const type = event.type;

  if (type === "payment.succeeded") {
    // Validate product/amount/currency when the payload provides them.
    const expectedProduct = env[productEnvName(booking.slot_id, booking.duration_days)];
    if (
      expectedProduct && event.productIds.length > 0 &&
      !event.productIds.includes(expectedProduct)
    ) {
      await updateBooking(db, booking.id, { failure_reason: "webhook_product_mismatch" });
      return "mismatch:product";
    }
    /* Adaptive currency: Dodo may convert USD price and add tax (INR+GST);
       matching product + booking metadata is authoritative then. */
    const productVerified = expectedProduct && event.productIds.includes(expectedProduct);
    // Settlement check: tax-exclusive settled amount in the booking currency
    // equals the booked price (works for INR/GST etc. without product ids).
    const settlementVerified =
      event.settlementAmount !== null &&
      !!event.settlementCurrency &&
      event.settlementCurrency.toUpperCase() === booking.currency &&
      event.settlementAmount - event.settlementTax === booking.price_cents;
    const verified = productVerified || settlementVerified;
    if (!verified && event.amount !== null &&
      event.amount !== booking.price_cents && event.amount !== booking.price_cents / 100) {
      await updateBooking(db, booking.id, { failure_reason: "webhook_amount_mismatch" });
      return "mismatch:amount";
    }
    if (!verified && event.currency && event.currency.toUpperCase() !== booking.currency) {
      await updateBooking(db, booking.id, { failure_reason: "webhook_currency_mismatch" });
      return "mismatch:currency";
    }
    if (booking.dodo_payment_id && event.paymentId && booking.dodo_payment_id !== event.paymentId) {
      return "mismatch:payment_id";
    }
    if (["paid_pending_approval", "approved"].includes(booking.status)) {
      return "ignored:already_paid";
    }
    if (!canTransition(booking.status, "paid_pending_approval")) {
      return `ignored:status_${booking.status}`;
    }
    try {
      await markPaid(db, booking, event.paymentId || booking.dodo_payment_id);
    } catch (err) {
      if (!isConstraintError(err)) throw err;
      // Paid, but original days were taken after the hold lapsed. Keep the
      // money visible in the approval queue; approve will need shifted free
      // dates (409 otherwise) or admin refunds.
      await updateBooking(db, booking.id, {
        status: "paid_pending_approval",
        dodo_payment_id: event.paymentId || booking.dodo_payment_id,
        paid_at: booking.paid_at || nowIso(),
        expires_at: null,
        reservation_conflict: 1,
      });
      return "applied:paid_reservation_conflict";
    }
    return "applied:paid_pending_approval";
  }

  if (type === "payment.failed") {
    if (booking.status !== "pending_payment") return `ignored:status_${booking.status}`;
    await transitionAndRelease(db, booking.id, "failed", {
      failure_reason: "payment_failed",
      dodo_payment_id: event.paymentId || booking.dodo_payment_id,
    });
    return "applied:failed_released";
  }

  if (type === "refund.succeeded") {
    if (booking.status === "refunded") return "ignored:already_refunded";
    if (!canTransition(booking.status, "refunded") && booking.status !== "paid_pending_approval") {
      // A refund landing from any paid-ish state still ends the booking.
      if (!["refund_pending", "approved", "disputed"].includes(booking.status)) {
        return `ignored:status_${booking.status}`;
      }
    }
    await transitionAndRelease(db, booking.id, "refunded", {
      refunded_at: nowIso(),
      dodo_refund_id: event.refundId || booking.dodo_refund_id,
    });
    return "applied:refunded_released";
  }

  if (type === "refund.failed") {
    if (booking.status !== "refund_pending") return `ignored:status_${booking.status}`;
    // Days were held during refund_pending, so reverting is safe.
    const revertTo = ["approved", "paid_pending_approval"].includes(booking.previous_status)
      ? booking.previous_status
      : "paid_pending_approval";
    await updateBooking(db, booking.id, {
      status: revertTo,
      previous_status: null,
      failure_reason: "refund_failed",
    });
    return `applied:refund_failed_reverted_${revertTo}`;
  }

  if (type.startsWith("dispute.")) {
    if (type === "dispute.opened" || type === "dispute.created") {
      if (!canTransition(booking.status, "disputed")) return `ignored:status_${booking.status}`;
      await updateBooking(db, booking.id, {
        status: "disputed",
        previous_status: booking.status,
        failure_reason: "dispute_opened",
      });
      return "applied:disputed";
    }
    if (booking.status !== "disputed") return `ignored:status_${booking.status}`;
    if (type === "dispute.won") {
      const revertTo = ["approved", "paid_pending_approval"].includes(booking.previous_status)
        ? booking.previous_status
        : "paid_pending_approval";
      await updateBooking(db, booking.id, { status: revertTo, previous_status: null });
      return `applied:dispute_won_${revertTo}`;
    }
    if (type === "dispute.lost") {
      await transitionAndRelease(db, booking.id, "refunded", {
        refunded_at: nowIso(),
        failure_reason: "dispute_lost",
      });
      return "applied:dispute_lost_released";
    }
    return "ignored:dispute_event";
  }

  return "ignored:unhandled_type";
}

// ----------------------------------------------------------------- admin ---

export async function adminListBookings(env, params) {
  if (!env.SPONSORS_DB || typeof env.SPONSORS_DB.prepare !== "function") {
    return json({ ok: false, error: "db_not_configured" }, 503);
  }
  await cleanupExpired(env.SPONSORS_DB);
  const rows = await listBookings(env.SPONSORS_DB, {
    status: params.status || null,
    limit: params.limit,
    offset: params.offset,
  });
  return json({ ok: true, bookings: rows, serverDate: todayUTC() });
}

async function startRefund(env, booking, reason, extra = {}) {
  if (!booking.dodo_payment_id) {
    return json({ ok: false, error: "no_payment_id" }, 409);
  }
  let refund;
  try {
    refund = await createRefund(env, {
      paymentId: booking.dodo_payment_id,
      reason,
      bookingId: booking.id,
    });
  } catch (err) {
    return json(
      { ok: false, error: "refund_failed", detail: String((err && err.message) || err) },
      502,
    );
  }
  await updateBooking(env.SPONSORS_DB, booking.id, {
    status: "refund_pending",
    previous_status: booking.status,
    dodo_refund_id: refund.refundId,
    ...extra,
  });
  const updated = await getBooking(env.SPONSORS_DB, booking.id);
  return json({ ok: true, booking: updated });
}

/** POST /api/sponsors/admin/bookings/:id/(approve|reject|deactivate|refund) */
export async function adminAction(env, bookingId, action, body = {}) {
  const db = env.SPONSORS_DB;
  if (!db || typeof db.prepare !== "function") {
    return json({ ok: false, error: "db_not_configured" }, 503);
  }
  if (!["approve", "reject", "deactivate", "refund"].includes(action)) {
    return json({ ok: false, error: "unknown_action" }, 404);
  }
  await cleanupExpired(db);
  const booking = await getBooking(db, bookingId);
  if (!booking) return json({ ok: false, error: "booking_not_found" }, 404);
  const reason =
    typeof body.reason === "string" && body.reason.trim()
      ? body.reason.trim().slice(0, 500)
      : null;
  const adminNote =
    typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 1000) : null;
  const noteFields = adminNote ? { admin_note: adminNote } : {};
  const today = todayUTC();

  if (action === "approve") {
    if (booking.status !== "paid_pending_approval") {
      return json(
        { ok: false, error: "not_approvable", status: booking.status },
        409,
      );
    }
    // Approval after the booked start preserves the full duration by
    // shifting the window to start today — only if those days are free.
    let newStart = booking.start_date;
    if (today > booking.start_date) newStart = today;
    const newEnd = endDateFor(newStart, booking.duration_days);
    const conflicts = await findConflicts(db, booking.slot_id, newStart, newEnd, booking.id);
    if (conflicts.length > 0) {
      return json(
        { ok: false, error: "dates_unavailable", startDate: newStart, endDate: newEnd },
        409,
      );
    }
    try {
      await approveBooking(db, booking, newStart, newEnd);
    } catch (err) {
      if (isConstraintError(err)) {
        return json({ ok: false, error: "dates_unavailable" }, 409);
      }
      throw err;
    }
    if (adminNote) await updateBooking(db, booking.id, noteFields);
    const updated = await getBooking(db, booking.id);
    return json({
      ok: true,
      booking: updated,
      live: newStart <= today && today <= newEnd,
      shifted: newStart !== booking.start_date,
    });
  }

  if (action === "reject") {
    if (["pending_payment", "failed", "expired"].includes(booking.status)) {
      await transitionAndRelease(db, booking.id, "rejected", {
        rejected_at: nowIso(),
        ...noteFields,
      });
      return json({ ok: true, booking: await getBooking(db, booking.id) });
    }
    if (["paid_pending_approval", "approved"].includes(booking.status)) {
      // Paid rejection = full refund; days held until refund succeeds.
      return startRefund(env, booking, reason || "Sponsor booking rejected", {
        rejected_at: nowIso(),
        ...noteFields,
      });
    }
    return json({ ok: false, error: "not_rejectable", status: booking.status }, 409);
  }

  if (action === "deactivate") {
    // Live/scheduled (approved), a stuck refund_pending (manual force
    // release), or an unpaid hold. paid_pending_approval must go through
    // refund/reject so money is never stranded.
    if (!["approved", "refund_pending", "pending_payment"].includes(booking.status)) {
      return json({ ok: false, error: "not_deactivatable", status: booking.status }, 409);
    }
    await deactivateBooking(db, booking.id, today, noteFields);
    return json({ ok: true, booking: await getBooking(db, booking.id) });
  }

  // action === "refund"
  if (!["paid_pending_approval", "approved"].includes(booking.status)) {
    return json({ ok: false, error: "not_refundable", status: booking.status }, 409);
  }
  return startRefund(env, booking, reason || "Sponsor booking refund", noteFields);
}

export { addDays };
