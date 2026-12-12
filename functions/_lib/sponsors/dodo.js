/**
 * Dodo Payments client (checkout sessions + refunds).
 * Base URL by DODO_ENVIRONMENT: test -> https://test.dodopayments.com,
 * live -> https://live.dodopayments.com. API key only from env, never logged.
 */
import { dodoBaseUrl } from "./core.js";

async function dodoPost(env, path, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch(dodoBaseUrl(env) + path, {
      method: "POST",
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new Error(`dodo_unreachable:${err && err.name === "AbortError" ? "timeout" : "network"}`);
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    // Status + sanitized provider error code only — bodies can echo request
    // data; keep everything except a short machine code out of logs/DB.
    const rawCode = data && (data.code || data.error_code || (data.error && data.error.code));
    const code = typeof rawCode === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(rawCode) ? `:${rawCode}` : "";
    const err = new Error(`dodo_http_${res.status}${code}`);
    err.status = res.status;
    throw err;
  }
  return data || {};
}

/**
 * Create a hosted checkout session for one sponsor product.
 * Returns { sessionId, checkoutUrl } (tolerates session_id/id, checkout_url/url).
 */
export async function createCheckoutSession(env, { productId, booking, returnUrl, cancelUrl }) {
  const data = await dodoPost(env, "/checkouts", {
    product_cart: [{ product_id: productId, quantity: 1 }],
    customer: { name: booking.name, email: booking.email },
    metadata: {
      booking_id: booking.id,
      slot_id: booking.slotId,
      duration_days: String(booking.durationDays),
      start_date: booking.startDate,
      end_date: booking.endDate,
    },
    return_url: returnUrl,
    cancel_url: cancelUrl,
  });
  const sessionId = data.session_id || data.id || null;
  const checkoutUrl = data.checkout_url || data.url || null;
  if (!checkoutUrl) throw new Error("dodo_no_checkout_url");
  return { sessionId, checkoutUrl };
}

/** Full refund for a payment. Returns { refundId }. */
export async function createRefund(env, { paymentId, reason, bookingId }) {
  const data = await dodoPost(env, "/refunds", {
    payment_id: paymentId,
    reason: String(reason || "Sponsor booking refund").slice(0, 500),
    metadata: { booking_id: bookingId },
  });
  return { refundId: data.refund_id || data.id || null };
}
