/**
 * Sponsor slots — pure logic (no DB, no network, no env mutation).
 *
 * 4 placements with capped multi-sponsor capacity, 30/90-day durations, owner-approved final USD prices
 * (published publicly 12 Dec 2026; checkout still gated separately).
 * Prices are config here (single source of truth); the matching Dodo product
 * IDs come from env vars (see productEnvName / README.md). Checkout stays
 * disabled unless every gate in checkoutConfig() is present.
 *
 * Date semantics: startDate is the first live day, endDate is the LAST live
 * day (inclusive), so a 30-day booking starting 2027-01-01 ends 2027-01-30
 * and reserves exactly 30 calendar days. All dates are UTC YYYY-MM-DD.
 */

export const CURRENCY = "USD";
export const EMAIL_FALLBACK = "hello@stackpile.dev";
export const DURATIONS = [30, 90];
export const PENDING_EXPIRY_MINUTES = 45;
export const MAX_START_DAYS_AHEAD = 365;

export const SLOTS = [
  {
    id: "home-strip",
    capacity: 2,
    label: "Home strip",
    placement: "Homepage strip",
    prices: { 30: 79, 90: 199 },
  },
  {
    id: "home-tile",
    capacity: 4,
    label: "Home tile",
    placement: "Homepage tile",
    prices: { 30: 49, 90: 119 },
  },
  {
    id: "tool-strip",
    capacity: 2,
    label: "Tool strip",
    placement: "Tool pages strip",
    prices: { 30: 99, 90: 249 },
  },
  {
    id: "guide-category",
    capacity: 2,
    label: "Guide category",
    placement: "Guide category pages",
    prices: { 30: 59, 90: 149 },
  },
];

export const SLOT_IDS = SLOTS.map((s) => s.id);

/**
 * FNV-1a-64 hashes of the Dodo TEST-mode product IDs (created 12 Dec 2026;
 * the IDs themselves live only in dodo-test.env.example / Preview env).
 * checkoutConfig() refuses to enable checkout when DODO_ENVIRONMENT=live
 * and any configured product ID hashes to one of these, so test products
 * can never take production money. Live IDs are created separately after
 * compliance approval and supplied via the same env vars in Production.
 */
export const TEST_DODO_PRODUCT_ID_HASHES = Object.freeze(new Set([
  "ff006c18b4557756", "6d43f41f684445a5", "e9f172075abf009e",
  "601c426a9da9408d", "71f737f3d13b8440", "d9560e0fe0a1bf38",
  "7e8cbadbca0c174c", "028f5d59817dc4d0",
]));

export function fnv1a64Hex(value) {
  let hash = 14695981039346656037n;
  for (const byte of new TextEncoder().encode(String(value))) {
    hash ^= BigInt(byte);
    hash = (hash * 1099511628211n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, "0");
}

export function slotById(slotId) {
  return SLOTS.find((s) => s.id === slotId) || null;
}

/** Final price in whole USD, or null for an unknown slot/duration. */
export function priceFor(slotId, durationDays) {
  const slot = slotById(slotId);
  if (!slot) return null;
  const price = slot.prices[Number(durationDays)];
  return typeof price === "number" ? price : null;
}

/** e.g. ("home-strip", 30) -> "DODO_PRODUCT_HOME_STRIP_30" */
export function productEnvName(slotId, durationDays) {
  return (
    "DODO_PRODUCT_" +
    String(slotId).toUpperCase().replace(/-/g, "_") +
    "_" +
    String(Number(durationDays))
  );
}

/**
 * Public slot listing. Owner-approved final prices are always exposed
 * publicly (transparency / payment-brand review); checkout enablement is
 * a separate gate (checkoutConfig) and stays off until compliance
 * approval + live keys.
 */
export function capacityFor(slotId) {
  const slot = slotById(slotId);
  return slot ? slot.capacity : 0;
}
export const TOTAL_CAPACITY = SLOTS.reduce((n, s) => n + s.capacity, 0);

export function publicSlots(includePrices = true) {
  return SLOTS.map((s) => {
    const slot = { id: s.id, label: s.label, placement: s.placement, capacity: s.capacity };
    if (includePrices) {
      slot.prices = { 30: s.prices[30], 90: s.prices[90] };
      slot.currency = CURRENCY;
    }
    return slot;
  });
}

// ---------------------------------------------------------------- dates ---

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateString(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
  );
}

/** Add n days to a YYYY-MM-DD date (UTC). Returns YYYY-MM-DD or null. */
export function addDays(dateStr, n) {
  if (!isValidDateString(dateStr) || !Number.isInteger(n)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Inclusive list of `durationDays` dates starting at startDate. */
export function dateRange(startDate, durationDays) {
  const days = Number(durationDays);
  if (!isValidDateString(startDate) || !Number.isInteger(days) || days <= 0) {
    return [];
  }
  const out = [];
  for (let i = 0; i < days; i++) out.push(addDays(startDate, i));
  return out;
}

/** Inclusive last live day for a booking. */
export function endDateFor(startDate, durationDays) {
  return addDays(startDate, Number(durationDays) - 1);
}

export function todayUTC(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

// ------------------------------------------------------------ validation ---

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Intake fields are exactly these, plus the optional honeypot.
const INTAKE_FIELDS = new Set([
  "brand", "description", "link", "logo", "url", "logoUrl", "name", "email", "note",
  "slotId", "durationDays", "startDate", "companyWebsite",
]);

function cleanString(v) {
  if (typeof v !== "string") return null;
  // Strip control chars, collapse surrounding whitespace.
  return v.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
}

function checkHttpsUrl(value, maxLen) {
  if (value.length > maxLen) return "too_long";
  let url;
  try {
    url = new URL(value);
  } catch {
    return "invalid_url";
  }
  if (url.protocol !== "https:") return "https_required";
  if (!url.hostname.includes(".")) return "invalid_url";
  if (url.username || url.password) return "invalid_url";
  return null;
}

function validateSlotDurationStart(input, today, errors) {
  const slotId = cleanString(input.slotId);
  if (!slotId || !slotById(slotId)) errors.slotId = "unknown_slot";

  let durationDays = input.durationDays;
  if (typeof durationDays === "string" && /^\d+$/.test(durationDays.trim())) {
    durationDays = Number(durationDays.trim());
  }
  if (!DURATIONS.includes(durationDays)) errors.durationDays = "must_be_30_or_90";

  const startDate = cleanString(input.startDate);
  if (!startDate || !isValidDateString(startDate)) {
    errors.startDate = "invalid_date";
  } else if (startDate < today) {
    errors.startDate = "in_the_past";
  } else if (startDate > addDays(today, MAX_START_DAYS_AHEAD)) {
    errors.startDate = "too_far_ahead";
  }
  return { slotId, durationDays, startDate };
}

/**
 * Validate a booking intake payload.
 * Returns { ok, errors: {field: code}, value } — value is the normalized
 * booking (with endDate/price) only when ok. `today` is injectable for tests.
 */
export function validateBooking(input, { today = todayUTC() } = {}) {
  const errors = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: { body: "invalid_json_object" }, value: null };
  }
  for (const key of Object.keys(input)) {
    if (!INTAKE_FIELDS.has(key)) errors[key] = "unknown_field";
  }
  // Honeypot: real users never fill this; bots do.
  if (cleanString(input.companyWebsite)) errors.companyWebsite = "rejected";

  const brand = cleanString(input.brand);
  if (!brand || brand.length < 2 || brand.length > 80) errors.brand = "2_to_80_chars";

  const description = cleanString(input.description);
  if (!description || description.length < 5 || description.length > 160) {
    errors.description = "5_to_160_chars";
  }

  // Contract names are url/logoUrl; link/logo accepted as aliases.
  const linkKey = input.url !== undefined ? "url" : "link";
  const link = cleanString(input.url !== undefined ? input.url : input.link);
  if (!link) errors[linkKey] = "required";
  else {
    const e = checkHttpsUrl(link, 500);
    if (e) errors[linkKey] = e;
  }

  const logoKey = input.logoUrl !== undefined ? "logoUrl" : "logo";
  const logo = cleanString(input.logoUrl !== undefined ? input.logoUrl : input.logo) || "";
  if (logo) {
    const e = checkHttpsUrl(logo, 500);
    if (e) errors[logoKey] = e;
  }

  const name = cleanString(input.name);
  if (!name || name.length < 2 || name.length > 100) errors.name = "2_to_100_chars";

  const email = (cleanString(input.email) || "").toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) errors.email = "invalid_email";

  const note = cleanString(input.note) || "";
  if (note.length > 1000) errors.note = "max_1000_chars";

  const { slotId, durationDays, startDate } = validateSlotDurationStart(input, today, errors);

  if (Object.keys(errors).length > 0) return { ok: false, errors, value: null };

  const price = priceFor(slotId, durationDays);
  return {
    ok: true,
    errors: {},
    value: {
      brand, description, link, logo, name, email, note,
      slotId, durationDays, startDate,
      endDate: endDateFor(startDate, durationDays),
      price, priceCents: price * 100, currency: CURRENCY,
      productEnv: productEnvName(slotId, durationDays),
    },
  };
}

/** Validate availability query params (slotId/startDate/durationDays). */
export function validateAvailability(input, { today = todayUTC() } = {}) {
  const errors = {};
  const { slotId, durationDays, startDate } = validateSlotDurationStart(
    input || {}, today, errors,
  );
  if (Object.keys(errors).length > 0) return { ok: false, errors, value: null };
  return {
    ok: true,
    errors: {},
    value: {
      slotId, durationDays, startDate,
      endDate: endDateFor(startDate, durationDays),
      price: priceFor(slotId, durationDays),
      currency: CURRENCY,
    },
  };
}

// ------------------------------------------------------- checkout gating ---

function isTrue(v) {
  return typeof v === "string" && v.trim().toLowerCase() === "true";
}
function nonEmpty(v) {
  return typeof v === "string" && v.trim().length > 0;
}

/**
 * Every gate must be present or checkout is disabled. Returns the NAMES of
 * missing gates only — never values — so it is safe to log/report.
 * DODO_ENVIRONMENT is optional (defaults to test); an invalid value disables.
 */
export function checkoutConfig(env = {}) {
  const missing = [];
  if (!isTrue(env.SPONSORS_CHECKOUT_ENABLED)) missing.push("SPONSORS_CHECKOUT_ENABLED");
  if (!isTrue(env.SPONSORS_DODO_COMPLIANCE_APPROVED)) {
    missing.push("SPONSORS_DODO_COMPLIANCE_APPROVED");
  }
  if (!nonEmpty(env.DODO_PAYMENTS_API_KEY)) missing.push("DODO_PAYMENTS_API_KEY");
  if (!nonEmpty(env.DODO_PAYMENTS_WEBHOOK_KEY)) missing.push("DODO_PAYMENTS_WEBHOOK_KEY");
  if (!nonEmpty(env.SPONSORS_ADMIN_TOKEN)) missing.push("SPONSORS_ADMIN_TOKEN");
  if (!env.SPONSORS_DB || typeof env.SPONSORS_DB.prepare !== "function") {
    missing.push("SPONSORS_DB");
  }
  for (const slot of SLOTS) {
    for (const d of DURATIONS) {
      const name = productEnvName(slot.id, d);
      if (!nonEmpty(env[name])) missing.push(name);
    }
  }
  const environment = nonEmpty(env.DODO_ENVIRONMENT)
    ? env.DODO_ENVIRONMENT.trim().toLowerCase()
    : "test";
  if (environment !== "test" && environment !== "live") missing.push("DODO_ENVIRONMENT");
  // Hard guard: known TEST product IDs must never enable live checkout.
  if (environment === "live") {
    const usesTestId = SLOTS.some((slot) =>
      DURATIONS.some((d) =>
        TEST_DODO_PRODUCT_ID_HASHES.has(fnv1a64Hex(String(env[productEnvName(slot.id, d)] || "").trim()))),
    );
    if (usesTestId) missing.push("DODO_PRODUCT_IDS_LIVE_REQUIRED");
  }
  return { enabled: missing.length === 0, missing, environment };
}

export function isCheckoutConfigured(env = {}) {
  return checkoutConfig(env).enabled;
}

export function dodoBaseUrl(env = {}) {
  const environment = nonEmpty(env.DODO_ENVIRONMENT)
    ? env.DODO_ENVIRONMENT.trim().toLowerCase()
    : "test";
  return environment === "live"
    ? "https://live.dodopayments.com"
    : "https://test.dodopayments.com";
}

// ------------------------------------------------------------- state map ---

export const BOOKING_STATUSES = [
  "pending_payment", "paid_pending_approval", "approved", "rejected",
  "expired", "failed", "refund_pending", "refunded", "deactivated", "disputed",
];

export const TRANSITIONS = {
  pending_payment: ["paid_pending_approval", "failed", "expired", "rejected", "deactivated"],
  // Late payment success after failure/expiry still lands in approval queue;
  // reservations are re-taken if free, else approval returns 409 (see service).
  failed: ["paid_pending_approval", "rejected"],
  expired: ["paid_pending_approval", "rejected"],
  paid_pending_approval: ["approved", "refund_pending", "disputed"],
  approved: ["deactivated", "refund_pending", "refunded", "disputed"],
  refund_pending: ["refunded", "paid_pending_approval", "approved", "deactivated"],
  disputed: ["paid_pending_approval", "approved", "refunded", "deactivated"],
  rejected: [],
  refunded: [],
  deactivated: [],
};

export function canTransition(from, to) {
  if (from === to) return BOOKING_STATUSES.includes(from);
  return (TRANSITIONS[from] || []).includes(to);
}

// ------------------------------------------------- Standard Webhooks sig ---

function base64ToBytes(b64) {
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function timingSafeEqualBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Constant-time string compare (length-independent via hashing is caller's job for secrets of differing length; here lengths of signatures are public). */
export function timingSafeEqualString(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  return timingSafeEqualBytes(new TextEncoder().encode(a), new TextEncoder().encode(b));
}

/**
 * Verify a Standard Webhooks signature (Dodo Payments):
 *   signed content = `${webhook-id}.${webhook-timestamp}.${rawBody}`
 *   secret = base64 after the `whsec_` prefix, HMAC-SHA256, base64 digest.
 * Signature header: space-separated `v1,<base64>` entries (any may match).
 * Timestamp must be within toleranceSeconds (default 300) of now.
 */
export async function verifyDodoSignatureDetailed({
  secret, id, timestamp, body, signature,
  nowSeconds = Math.floor(Date.now() / 1000), toleranceSeconds = 300,
} = {}) {
  if (!nonEmpty(secret) || !nonEmpty(id) || !nonEmpty(signature) || typeof body !== "string") {
    return { ok: false, reason: "missing_signature_parts" };
  }
  let ts = Number(timestamp);
  if (!Number.isFinite(ts) || ts <= 0) return { ok: false, reason: "bad_timestamp" };
  if (ts > 1e12) ts = Math.floor(ts / 1000); // tolerate milliseconds
  if (Math.abs(nowSeconds - ts) > toleranceSeconds) {
    return { ok: false, reason: "timestamp_out_of_tolerance" };
  }
  let keyBytes;
  try {
    const raw = secret.trim().startsWith("whsec_")
      ? secret.trim().slice("whsec_".length)
      : secret.trim();
    keyBytes = base64ToBytes(raw);
  } catch {
    return { ok: false, reason: "bad_secret_encoding" };
  }
  const key = await crypto.subtle.importKey(
    "raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signed = `${id}.${timestamp}.${body}`;
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signed)),
  );
  for (const part of signature.trim().split(/\s+/)) {
    const sig = part.includes(",") ? part.slice(part.indexOf(",") + 1) : part;
    let sigBytes;
    try {
      sigBytes = base64ToBytes(sig);
    } catch {
      continue;
    }
    if (timingSafeEqualBytes(sigBytes, digest)) return { ok: true, reason: null };
  }
  return { ok: false, reason: "signature_mismatch" };
}

export async function verifyDodoSignature(opts) {
  return (await verifyDodoSignatureDetailed(opts)).ok;
}

// ------------------------------------------------------------ Dodo event ---

/**
 * Normalize a Dodo webhook payload. Tolerates the documented shapes:
 * { type, data: { payment_id|refund_id, metadata, product_cart, total_amount,
 *   currency, status } } and flatter variants. Amount is as-sent (Dodo sends
 * minor units, e.g. cents); the caller validates it against the booking.
 */
export function parseDodoEvent(payload) {
  if (!payload || typeof payload !== "object") return null;
  const type = typeof payload.type === "string" ? payload.type : null;
  if (!type) return null;
  const data =
    payload.data && typeof payload.data === "object" ? payload.data : payload;
  const metadata =
    data.metadata && typeof data.metadata === "object" ? data.metadata : {};

  const productIds = [];
  if (Array.isArray(data.product_cart)) {
    for (const item of data.product_cart) {
      if (item && typeof item.product_id === "string") productIds.push(item.product_id);
    }
  }
  if (typeof data.product_id === "string") productIds.push(data.product_id);

  const amountRaw = data.total_amount ?? data.amount ?? data.payment_amount ?? null;
  const amount = typeof amountRaw === "number" ? amountRaw : null;

  return {
    type,
    bookingId:
      (typeof metadata.booking_id === "string" && metadata.booking_id) ||
      (typeof metadata.bookingId === "string" && metadata.bookingId) ||
      null,
    paymentId:
      (typeof data.payment_id === "string" && data.payment_id) ||
      (type.startsWith("payment.") && typeof data.id === "string" ? data.id : null) ||
      null,
    refundId:
      (typeof data.refund_id === "string" && data.refund_id) ||
      (type.startsWith("refund.") && typeof data.id === "string" ? data.id : null) ||
      null,
    productIds,
    amount,
    currency: typeof data.currency === "string" ? data.currency : null,
    // Dodo adaptive pricing: customer pays local currency + tax, while the
    // settlement_* fields carry the USD amount actually settled to us.
    settlementAmount: typeof data.settlement_amount === "number" ? data.settlement_amount : null,
    settlementTax: typeof data.settlement_tax === "number" ? data.settlement_tax : 0,
    settlementCurrency: typeof data.settlement_currency === "string" ? data.settlement_currency : null,
    status: typeof data.status === "string" ? data.status : null,
    metadata,
  };
}
