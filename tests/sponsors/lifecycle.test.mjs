/**
 * Behavioural lifecycle tests: real handlers + service + DB layer, driven
 * with a fake D1 (in-memory SQLite behind the D1 surface, initialised from
 * the repo migration) and a stubbed global fetch for Dodo. No network, no
 * Dodo account, no real secrets.
 *
 * If handlers/db are not importable in this checkout, the behavioural
 * suites skip with the reason and the static contract checks still run.
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import {
  ROOT, TEST_SECRET, backendSponsorFiles, bookingFixture, detectFieldNames,
  fullEnv, isoToday, loadCore, loadDbModule, makeFakeD1, refAddDays,
  signStandardWebhook, validIntake,
} from "./helpers.mjs";

const core = await loadCore();
const fields = await detectFieldNames(core);
const dbMod = await loadDbModule();

const HANDLER_PATHS = {
  public: "functions/api/sponsors.js",
  availability: "functions/api/sponsors/availability.js",
  bookings: "functions/api/sponsors/bookings.js",
  webhook: "functions/api/sponsors/webhook.js",
  adminAction: "functions/api/sponsors/admin/bookings/[id]/[action].js",
};
const handlers = {};
for (const [key, rel] of Object.entries(HANDLER_PATHS)) {
  const path = join(ROOT, rel);
  if (existsSync(path)) {
    try {
      const mod = await import(pathToFileURL(path).href);
      handlers[key] = mod.onRequest || mod.onRequestPost || mod.onRequestGet || null;
    } catch {
      handlers[key] = null;
    }
  }
}
const behavioural = Boolean(
  handlers.bookings && handlers.webhook && handlers.adminAction &&
  dbMod && typeof dbMod.createPendingBooking === "function",
);
const skipReason = behavioural ? false :
  "sponsor handlers/db not importable with fakes in this checkout " +
  `(handlers: ${Object.entries(handlers).map(([k, v]) => `${k}=${v ? "ok" : "missing"}`).join(", ")}; ` +
  `db module: ${dbMod ? "ok" : "missing"})`;

/* --------------------------------------------------------------- harness */

const ADMIN_TOKEN = "test-admin-token-not-real";

async function setup() {
  const db = await makeFakeD1();
  assert.ok(db, "fake D1 unavailable (node:sqlite or sponsor migration missing)");
  const env = {
    ...fullEnv(),
    SPONSORS_DB: db,
    DODO_PAYMENTS_WEBHOOK_KEY: TEST_SECRET,
    DODO_WEBHOOK_SECRET: TEST_SECRET,
    SPONSORS_ADMIN_TOKEN: ADMIN_TOKEN,
  };
  return { db, env };
}

/** Run fn with global fetch stubbed to a fake Dodo; records every call. */
async function withFakeDodo(fn) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const isRefund = String(url).includes("refund");
    return new Response(JSON.stringify(isRefund
      ? { refund_id: "ref_test_1", status: "succeeded" }
      : { session_id: "sess_test_1", checkout_url: "https://checkout.example.com/pay" }),
      { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}

function postJson(path, payload, headers = {}) {
  return new Request(`https://stackpile.dev${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://stackpile.dev", ...headers },
    body: JSON.stringify(payload),
  });
}

/** Intake payload in the field names the backend accepts (see helpers). */
function acceptedIntake(overrides = {}) {
  const input = validIntake(overrides);
  if (fields.url !== "url") { input[fields.url] = input.url; delete input.url; }
  if (fields.logoUrl !== "logoUrl") { input[fields.logoUrl] = input.logoUrl; delete input.logoUrl; }
  return input;
}

async function createViaHandler(env, overrides = {}) {
  const res = await handlers.bookings({
    request: postJson("/api/sponsors/bookings", acceptedIntake(overrides)),
    env, params: {},
  });
  return { status: res.status, body: await res.json() };
}

async function seedPending(db, overrides = {}) {
  const booking = bookingFixture(overrides);
  await dbMod.createPendingBooking(db, booking);
  return dbMod.getBooking(db, booking.id);
}

async function seedPaid(db, overrides = {}) {
  const row = await seedPending(db, overrides);
  await dbMod.markPaid(db, row, "pay_test_123");
  return dbMod.getBooking(db, row.id);
}

function bookingRow(db, id) {
  return db._query("SELECT * FROM bookings WHERE id = ?", id)[0] || null;
}
function reservedDays(db, bookingId) {
  return db._query(
    "SELECT day FROM reservation_days WHERE booking_id = ? ORDER BY day", bookingId,
  ).map((r) => r.day);
}

async function sendWebhook(env, payload, { id = "msg_test_1", secret = TEST_SECRET,
                                           timestamp = Math.floor(Date.now() / 1000),
                                           signature = null } = {}) {
  const body = JSON.stringify(payload);
  const sig = signature ?? signStandardWebhook({ secret, id, timestamp, body });
  const request = new Request("https://stackpile.dev/api/sponsors/webhook", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "webhook-id": id,
      "webhook-timestamp": String(timestamp),
      "webhook-signature": sig,
    },
    body,
  });
  const res = await handlers.webhook({ request, env, params: {} });
  return { status: res.status, body: await res.json() };
}

function paymentPayload(bookingId, overrides = {}) {
  return {
    type: "payment.succeeded",
    data: {
      payment_id: "pay_test_123",
      status: "succeeded",
      total_amount: 7900,
      currency: "USD",
      metadata: { booking_id: bookingId },
      ...overrides,
    },
  };
}

async function admin(env, id, action, { token = ADMIN_TOKEN, body = {} } = {}) {
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  const res = await handlers.adminAction({
    request: postJson(`/api/sponsors/admin/bookings/${id}/${action}`, body, headers),
    env, params: { id, action },
  });
  return { status: res.status, body: await res.json() };
}

async function publicActive(env) {
  const res = await handlers.public({
    request: new Request("https://stackpile.dev/api/sponsors"),
    env, params: {},
  });
  const body = await res.json();
  return { status: res.status, body, active: body.active || [] };
}

/* ------------------------------------------------------------------ tests */

describe("checkout gating at the handler", { skip: skipReason }, () => {
  test("contract intake with checkout disabled -> 503 + email fallback, nothing written", async () => {
    const { db, env } = await setup();
    const disabledEnv = { SPONSORS_DB: db };
    const res = await handlers.bookings({
      request: postJson("/api/sponsors/bookings", validIntake()),
      env: disabledEnv, params: {},
    });
    const body = await res.json();
    assert.equal(res.status, 503,
      `expected 503 checkout_disabled for contract intake, got ${res.status}: ${JSON.stringify(body)}` +
      (fields.contractOk ? "" :
        ` (backend expects ${fields.url}/${fields.logoUrl}, frontend sends url/logoUrl)`));
    assert.match(JSON.stringify(body), /checkout_disabled/);
    assert.match(JSON.stringify(body), /@/, "email fallback should be offered");
    assert.equal(db._query("SELECT COUNT(*) AS n FROM bookings")[0].n, 0);
    assert.equal(db._query("SELECT COUNT(*) AS n FROM reservation_days")[0].n, 0);
    void env;
  });

  test("public API + availability publish approved prices while checkout disabled", async () => {
    const { db } = await setup();
    const disabledEnv = { SPONSORS_DB: db };
    const { status, body } = await publicActive(disabledEnv);
    assert.equal(status, 200);
    assert.equal(body.checkoutEnabled, false);
    assert.equal(body.slots.length, 4, "4 slots still listed");
    for (const slot of body.slots) {
      assert.ok(slot.id && slot.label, "slot metadata kept");
      assert.ok(slot.prices && slot.prices[30] > 0 && slot.prices[90] > 0,
        `${slot.id} missing published prices: ${JSON.stringify(slot)}`);
    }
    assert.match(JSON.stringify(body.slots), /79/,
      "approved price amounts missing from public slots");
    if (handlers.availability) {
      const res = await handlers.availability({
        request: new Request(
          `https://stackpile.dev/api/sponsors/availability?slotId=home-strip&startDate=${isoToday(30)}&durationDays=30`),
        env: disabledEnv, params: {},
      });
      const avail = await res.json();
      assert.equal(avail.checkoutEnabled, false);
      assert.equal(avail.price, 79, "availability must publish approved home-strip 30d price");
    }
  });

  test("accepted intake with checkout disabled -> 503, nothing reserved", async () => {
    const { db } = await setup();
    const res = await handlers.bookings({
      request: postJson("/api/sponsors/bookings", acceptedIntake()),
      env: { SPONSORS_DB: db }, params: {},
    });
    assert.equal(res.status, 503);
    assert.equal(db._query("SELECT COUNT(*) AS n FROM bookings")[0].n, 0);
    assert.equal(db._query("SELECT COUNT(*) AS n FROM reservation_days")[0].n, 0);
  });

  test("enabled checkout creates a pending hold + 30 reserved days, via fake Dodo only", async () => {
    const { db, env } = await setup();
    await withFakeDodo(async (calls) => {
      const { status, body } = await createViaHandler(env);
      assert.equal(status, 200, JSON.stringify(body));
      assert.ok(body.checkoutUrl, "no checkoutUrl returned");
      assert.equal(calls.length, 1);
      assert.match(calls[0].url, /dodopayments\.com/,
        "checkout session must be created against Dodo (stubbed here)");
      const row = bookingRow(db, body.bookingId);
      assert.equal(row.status, "pending_payment");
      assert.equal(reservedDays(db, body.bookingId).length, 30);
      assert.ok(row.expires_at, "pending hold must carry an expiry");
    });
  });
});

describe("double-booking prevention", { skip: skipReason }, () => {
  test("overlapping bookings fill capacity then refuse atomically", async () => {
    const { db, env } = await setup();
    await withFakeDodo(async () => {
      // home-strip capacity is 2: two overlapping sponsors fit, third refused.
      assert.equal((await createViaHandler(env, { startDate: isoToday(14) })).status, 200);
      assert.equal((await createViaHandler(env, {
        startDate: isoToday(20), email: "other@acme.example.com",
      })).status, 200);
      const overlap = await createViaHandler(env, {
        startDate: isoToday(20), email: "third@acme.example.com",
      });
      assert.equal(overlap.status, 409,
        `over-capacity accepted: ${JSON.stringify(overlap.body)}`);
      assert.equal(db._query("SELECT COUNT(*) AS n FROM bookings")[0].n, 2,
        "refused booking left a row behind (batch not atomic)");
      assert.equal(db._query("SELECT COUNT(*) AS n FROM reservation_days")[0].n, 60);
    });
  });

  test("back-to-back and different-slot bookings are allowed", async () => {
    const { env } = await setup();
    await withFakeDodo(async () => {
      const start = isoToday(14);
      assert.equal((await createViaHandler(env, { startDate: start })).status, 200);
      const backToBack = await createViaHandler(env, {
        startDate: refAddDays(start, 30), email: "b@acme.example.com",
      });
      assert.equal(backToBack.status, 200, JSON.stringify(backToBack.body));
      const otherSlot = await createViaHandler(env, {
        slotId: "tool-strip", startDate: start, email: "c@acme.example.com",
      });
      assert.equal(otherSlot.status, 200, JSON.stringify(otherSlot.body));
    });
  });

  test("availability reports taken and free windows with contract price", async (t) => {
    if (!handlers.availability) return t.skip("no availability handler");
    const { db, env } = await setup();
    await seedPending(db, { startDate: isoToday(14) });
    await seedPending(db, { id: "bk_second", startDate: isoToday(14), email: "two@acme.example.com" });
    const query = async (startDate) => {
      const res = await handlers.availability({
        request: new Request(
          `https://stackpile.dev/api/sponsors/availability?slotId=home-strip&startDate=${startDate}&durationDays=30`),
        env, params: {},
      });
      return { status: res.status, body: await res.json() };
    };
    const taken = await query(isoToday(14));
    assert.equal(taken.body.available, false, JSON.stringify(taken.body));
    const free = await query(isoToday(60));
    assert.equal(free.body.available, true, JSON.stringify(free.body));
    assert.equal(free.body.price, 79);
  });
});

describe("pending expiry", { skip: skipReason }, () => {
  test("expired unpaid hold frees its days and the slot can be rebooked", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, {
      startDate: isoToday(14),
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });
    // Any public read should lazily clean up (or availability/booking does).
    await publicActive(env);
    assert.equal(bookingRow(db, row.id).status, "expired");
    assert.deepEqual(reservedDays(db, row.id), []);
    await withFakeDodo(async () => {
      const rebooked = await createViaHandler(env, { startDate: isoToday(14) });
      assert.equal(rebooked.status, 200, JSON.stringify(rebooked.body));
    });
  });

  test("unexpired pending hold is not expired early", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(14) });
    await publicActive(env);
    assert.equal(bookingRow(db, row.id).status, "pending_payment");
    assert.equal(reservedDays(db, row.id).length, 30);
  });
});

describe("webhook processing", { skip: skipReason }, () => {
  test("invalid signature -> 401 and no state change", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(14) });
    const res = await sendWebhook(env, paymentPayload(row.id),
      { signature: "v1," + Buffer.alloc(32, 3).toString("base64") });
    assert.equal(res.status, 401);
    assert.equal(bookingRow(db, row.id).status, "pending_payment");
  });

  test("stale signed webhook -> 401 and no state change", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(14) });
    const res = await sendWebhook(env, paymentPayload(row.id),
      { timestamp: Math.floor(Date.now() / 1000) - 3600 });
    assert.equal(res.status, 401);
    assert.equal(bookingRow(db, row.id).status, "pending_payment");
  });

  test("payment.succeeded -> pending approval, never auto-live", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(0) });
    const res = await sendWebhook(env, paymentPayload(row.id));
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const after = bookingRow(db, row.id);
    assert.match(after.status, /pending_approval|awaiting_approval/,
      `paid booking status is ${after.status}, expected pending approval`);
    assert.notEqual(after.status, "approved");
    const { active } = await publicActive(env);
    assert.deepEqual(active, [], "paid-but-unapproved sponsor is publicly live");
    assert.equal(reservedDays(db, row.id).length, 30, "paid days must stay reserved");
  });

  test("same webhook-id delivered twice is idempotent", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(14) });
    const first = await sendWebhook(env, paymentPayload(row.id), { id: "msg_dup_1" });
    assert.equal(first.status, 200);
    const paidAt = bookingRow(db, row.id).paid_at;
    const second = await sendWebhook(env, paymentPayload(row.id), { id: "msg_dup_1" });
    assert.equal(second.status, 200, JSON.stringify(second.body));
    assert.match(JSON.stringify(second.body), /duplicate|already/i);
    assert.equal(bookingRow(db, row.id).status, "paid_pending_approval");
    assert.equal(bookingRow(db, row.id).paid_at, paidAt, "duplicate re-applied the payment");
    assert.equal(
      db._query("SELECT COUNT(*) AS n FROM webhook_events WHERE id = 'msg_dup_1'")[0].n, 1);
  });

  test("amount mismatch does not mark the booking paid", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(14) });
    const res = await sendWebhook(env,
      paymentPayload(row.id, { total_amount: 100 }), { id: "msg_amt_1" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(bookingRow(db, row.id).status, "pending_payment",
      "underpaid webhook marked booking paid");
  });

  test("payment.failed releases the hold", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(14) });
    const payload = paymentPayload(row.id, { status: "failed" });
    payload.type = "payment.failed";
    const res = await sendWebhook(env, payload, { id: "msg_fail_1" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(bookingRow(db, row.id).status, "failed");
    assert.deepEqual(reservedDays(db, row.id), []);
  });
});

describe("admin lifecycle", { skip: skipReason }, () => {
  test("admin actions require the bearer token", async () => {
    const { db, env } = await setup();
    const row = await seedPaid(db, { startDate: isoToday(0) });
    assert.equal((await admin(env, row.id, "approve", { token: null })).status, 401);
    assert.equal((await admin(env, row.id, "approve", { token: "wrong-token" })).status, 401);
    assert.equal(bookingRow(db, row.id).status, "paid_pending_approval");
  });

  test("approve makes a current booking live; public payload leaks no contact data", async () => {
    const { db, env } = await setup();
    const row = await seedPaid(db, { startDate: isoToday(0) });
    const res = await admin(env, row.id, "approve");
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(bookingRow(db, row.id).status, "approved");
    const { active, body } = await publicActive(env);
    assert.equal(active.length, 1);
    assert.equal(active[0].slotId, "home-strip");
    assert.equal(active[0].brand, "Acme Analytics");
    const text = JSON.stringify(body);
    assert.ok(!text.includes("ada@acme.example.com"), "contact email in public payload");
    assert.ok(!text.includes("pay_test_123"), "payment id in public payload");
  });

  test("unpaid booking cannot be approved", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(0) });
    const res = await admin(env, row.id, "approve");
    assert.equal(res.status, 409, JSON.stringify(res.body));
    assert.equal(bookingRow(db, row.id).status, "pending_payment");
  });

  test("approved future booking is not live before its start (auto start/expiry by date)", async () => {
    const { db, env } = await setup();
    const row = await seedPaid(db, { startDate: isoToday(14) });
    assert.equal((await admin(env, row.id, "approve")).status, 200);
    assert.deepEqual((await publicActive(env)).active, [],
      "future booking shown live before start date");
    if (typeof dbMod.getActiveSponsors === "function") {
      const during = await dbMod.getActiveSponsors(db, isoToday(14));
      assert.equal(during.length, 1, "not active on its first day");
      const afterEnd = await dbMod.getActiveSponsors(db, isoToday(14 + 30));
      assert.deepEqual(afterEnd, [], "still active after its last day (no auto-expiry)");
      const lastDay = await dbMod.getActiveSponsors(db, isoToday(14 + 29));
      assert.equal(lastDay.length, 1, "not active on its inclusive last day");
    }
  });

  test("reject unpaid -> rejected and days released", async () => {
    const { db, env } = await setup();
    const row = await seedPending(db, { startDate: isoToday(14) });
    const res = await admin(env, row.id, "reject");
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(bookingRow(db, row.id).status, "rejected");
    assert.deepEqual(reservedDays(db, row.id), []);
  });

  test("reject paid -> refund pending (not live, days held), refund.succeeded releases", async () => {
    const { db, env } = await setup();
    const row = await seedPaid(db, { startDate: isoToday(0) });
    await withFakeDodo(async (calls) => {
      const res = await admin(env, row.id, "reject");
      assert.equal(res.status, 200, JSON.stringify(res.body));
      assert.ok(calls.some((c) => c.url.includes("refund")),
        "rejecting a paid booking did not start a Dodo refund");
    });
    assert.equal(bookingRow(db, row.id).status, "refund_pending");
    assert.deepEqual((await publicActive(env)).active, []);
    assert.equal(reservedDays(db, row.id).length, 30,
      "days released before refund succeeded (slot could be resold twice)");
    const refundPayload = {
      type: "refund.succeeded",
      data: { refund_id: "ref_test_1", payment_id: "pay_test_123",
              status: "succeeded", metadata: { booking_id: row.id } },
    };
    const hook = await sendWebhook(env, refundPayload, { id: "msg_refund_1" });
    assert.equal(hook.status, 200, JSON.stringify(hook.body));
    assert.equal(bookingRow(db, row.id).status, "refunded");
    assert.deepEqual(reservedDays(db, row.id), []);
  });

  test("refund approved -> immediately not live; refund.failed restores it", async () => {
    const { db, env } = await setup();
    const row = await seedPaid(db, { startDate: isoToday(0) });
    assert.equal((await admin(env, row.id, "approve")).status, 200);
    assert.equal((await publicActive(env)).active.length, 1);
    await withFakeDodo(async () => {
      assert.equal((await admin(env, row.id, "refund")).status, 200);
    });
    assert.equal(bookingRow(db, row.id).status, "refund_pending");
    assert.deepEqual((await publicActive(env)).active, [],
      "sponsor still live while refund pending");
    const failPayload = {
      type: "refund.failed",
      data: { refund_id: "ref_test_1", payment_id: "pay_test_123",
              status: "failed", metadata: { booking_id: row.id } },
    };
    await sendWebhook(env, failPayload, { id: "msg_refund_fail_1" });
    assert.equal(bookingRow(db, row.id).status, "approved",
      "failed refund did not restore the approved booking");
  });

  test("deactivate approved -> deactivated, not live, future days released", async () => {
    const { db, env } = await setup();
    const row = await seedPaid(db, { startDate: isoToday(14) });
    assert.equal((await admin(env, row.id, "approve")).status, 200);
    const res = await admin(env, row.id, "deactivate");
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(bookingRow(db, row.id).status, "deactivated");
    assert.deepEqual(reservedDays(db, row.id), []);
    assert.deepEqual((await publicActive(env)).active, []);
  });

  test("unknown admin action / booking are refused", async () => {
    const { db, env } = await setup();
    const row = await seedPaid(db, { startDate: isoToday(0) });
    assert.ok([400, 404].includes((await admin(env, row.id, "explode")).status));
    assert.equal((await admin(env, "bk_nope", "approve")).status, 404);
    assert.equal(bookingRow(db, row.id).status, "paid_pending_approval");
  });
});

describe("static DB/handler contract", () => {
  const files = backendSponsorFiles();
  const allText = files.map((f) => f.text).join("\n");
  const skip = files.length === 0 ? "no backend sponsor files yet" : false;

  test("reservation_days enforces one booking per slot per day in the schema", { skip }, () => {
    assert.match(allText, /reservation_days/);
    assert.match(allText,
      /(PRIMARY KEY|UNIQUE)\s*\(\s*slot_id\s*,\s*day\s*\)|UNIQUE[^;]*slot_id[^;]*day/i,
      "no UNIQUE/PRIMARY KEY (slot_id, day) — double-booking guard missing from schema");
  });

  test("webhook idempotency is backed by a unique event-id store", { skip }, () => {
    assert.match(allText, /webhook_events|processed_events|idempotency/i);
    assert.match(allText, /(PRIMARY KEY|UNIQUE)/i);
  });

  test("paid path sets pending approval in the service layer", { skip }, () => {
    assert.match(allText, /paid_pending_approval|pending_approval/);
  });

  test("expiry cleanup exists for pending holds and live windows are date-filtered", { skip }, () => {
    assert.match(allText, /expires_at|pending[^;]{0,80}expir|expir[^;]{0,80}pending/i);
    assert.match(allText, /end_date\s*>=|endDate\s*>=|status\s*=\s*'expired'|status='expired'/i,
      "no auto-expiry mechanism (date filter or expired status) found");
  });

  test("server-side price is authoritative (client amount never trusted)", { skip }, () => {
    const serviceText = files
      .filter((f) => !f.rel.endsWith(".sql"))
      .map((f) => f.text).join("\n");
    assert.doesNotMatch(serviceText, /input\.(amount|price|priceCents)\b|body\.(amount|price)\b/,
      "handler appears to read a client-supplied amount/price");
  });
});

describe("retry after abandoning checkout", { skip: skipReason }, () => {
  test("a repeat booking by the same contact replaces their unpaid hold", async () => {
    const { db, env } = await setup();
    await withFakeDodo(async () => {
      const start = isoToday(14);
      const first = await createViaHandler(env, { startDate: start });
      assert.equal(first.status, 200, JSON.stringify(first.body));
      const second = await createViaHandler(env, { startDate: start });
      assert.equal(second.status, 200, JSON.stringify(second.body));

      assert.equal(bookingRow(db, first.body.bookingId).status, "expired");
      assert.equal(bookingRow(db, second.body.bookingId).status, "pending_payment");
      assert.equal(reservedDays(db, first.body.bookingId).length, 0,
        "abandoned hold kept its days");
      assert.equal(reservedDays(db, second.body.bookingId).length, 30);
      // One unit held, not two: a different buyer can still take the other.
      const other = await createViaHandler(env, {
        startDate: start, email: "other@acme.example.com",
      });
      assert.equal(other.status, 200, JSON.stringify(other.body));
    });
  });

  test("a different contact's hold is never touched", async () => {
    const { db, env } = await setup();
    await withFakeDodo(async () => {
      const start = isoToday(14);
      const a = await createViaHandler(env, { startDate: start });
      await createViaHandler(env, { startDate: start, email: "b@acme.example.com" });
      assert.equal(bookingRow(db, a.body.bookingId).status, "pending_payment");
    });
  });
});
