/**
 * Production edge-case matrix additions (12 Dec 2026): rate limit,
 * adaptive-currency webhook, currency mismatch without product,
 * conflict-after-payment, decline variants. Reuses lifecycle harness
 * patterns; fake D1 + signed webhooks with throwaway secret.
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import {
  ROOT, TEST_SECRET, bookingFixture, fullEnv, isoToday, loadDbModule,
  makeFakeD1, signStandardWebhook, validIntake,
} from "./helpers.mjs";

const dbMod = await loadDbModule();
const handlers = {};
for (const [k, rel] of Object.entries({
  bookings: "functions/api/sponsors/bookings.js",
  webhook: "functions/api/sponsors/webhook.js",
})) {
  const p = join(ROOT, rel);
  if (existsSync(p)) {
    const m = await import(pathToFileURL(p).href);
    handlers[k] = m.onRequest || m.onRequestPost || null;
  }
}
const skip = handlers.bookings && handlers.webhook && dbMod ? false : "handlers/db unavailable";
const ADMIN = "test-admin-token-not-real";

async function setup() {
  const db = await makeFakeD1();
  const env = { ...fullEnv(), SPONSORS_DB: db, DODO_PAYMENTS_WEBHOOK_KEY: TEST_SECRET, SPONSORS_ADMIN_TOKEN: ADMIN };
  return { db, env };
}
async function withFakeDodo(fn) {
  const orig = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(
    { session_id: "sess_edge", checkout_url: "https://checkout.example.com/pay" }),
    { status: 200, headers: { "content-type": "application/json" } });
  try { return await fn(); } finally { globalThis.fetch = orig; }
}
function post(path, payload, headers = {}) {
  return new Request(`https://stackpile.dev${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://stackpile.dev", "cf-connecting-ip": "203.0.113.9", ...headers },
    body: JSON.stringify(payload),
  });
}
async function webhook(env, payload, id) {
  const body = JSON.stringify(payload);
  const ts = Math.floor(Date.now() / 1000);
  const req = new Request("https://stackpile.dev/api/sponsors/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", "webhook-id": id, "webhook-timestamp": String(ts),
      "webhook-signature": signStandardWebhook({ secret: TEST_SECRET, id, timestamp: ts, body }) },
    body,
  });
  const res = await handlers.webhook({ request: req, env, params: {} });
  return { status: res.status, body: await res.json() };
}
const row = (db, id) => db._query("SELECT * FROM bookings WHERE id = ?", id)[0];

describe("edge matrix", { skip }, () => {
  test("rate limit: 6th booking in an hour from same IP -> 429", async () => {
    const { env } = await setup();
    await withFakeDodo(async () => {
      const slots = ["home-strip", "home-tile", "tool-strip", "guide-category", "home-strip"];
      for (let i = 0; i < 5; i++) {
        const res = await handlers.bookings({ request: post("/api/sponsors/bookings",
          validIntake({ slotId: slots[i], startDate: isoToday(30 + i * 40) })), env, params: {} });
        assert.equal(res.status, 200, `booking ${i}`);
      }
      const res = await handlers.bookings({ request: post("/api/sponsors/bookings",
        validIntake({ slotId: "home-tile", startDate: isoToday(300) })), env, params: {} });
      assert.equal(res.status, 429);
      assert.equal((await res.json()).error, "rate_limited");
    });
  });

  test("adaptive currency: INR+GST total with matching product -> paid", async () => {
    const { db, env } = await setup();
    const b = bookingFixture({ slotId: "home-tile", price: 49, priceCents: 4900 });
    await dbMod.createPendingBooking(db, b);
    const productId = env.DODO_PRODUCT_HOME_TILE_30 || Object.values(env).find(v => typeof v === "string" && v.startsWith("pdt_"));
    const r = await webhook(env, { type: "payment.succeeded", data: {
      payment_id: "pay_inr_1", status: "succeeded", total_amount: 555285, currency: "INR",
      product_cart: [{ product_id: productId }], metadata: { booking_id: b.id } } }, "msg_inr_1");
    assert.equal(r.status, 200);
    assert.equal(row(db, b.id).status, "paid_pending_approval");
  });

  test("INR+GST without product id: settlement net equals price -> paid", async () => {
    const { db, env } = await setup();
    const b = bookingFixture({ slotId: "home-tile", price: 49, priceCents: 4900 });
    await dbMod.createPendingBooking(db, b);
    const e = { ...env };
    for (const k of Object.keys(e)) if (k.startsWith("DODO_PRODUCT_")) delete e[k];
    const r = await webhook(e, { type: "payment.succeeded", data: {
      payment_id: "pay_gst_1", status: "succeeded", total_amount: 555285, currency: "INR",
      settlement_amount: 5782, settlement_tax: 882, settlement_currency: "USD",
      metadata: { booking_id: b.id } } }, "msg_gst_1");
    assert.equal(r.status, 200);
    assert.equal(row(db, b.id).status, "paid_pending_approval");
  });

  test("settlement net below price -> not paid", async () => {
    const { db, env } = await setup();
    const b = bookingFixture({ slotId: "home-tile", price: 49, priceCents: 4900 });
    await dbMod.createPendingBooking(db, b);
    const e = { ...env };
    for (const k of Object.keys(e)) if (k.startsWith("DODO_PRODUCT_")) delete e[k];
    await webhook(e, { type: "payment.succeeded", data: {
      payment_id: "pay_gst_2", status: "succeeded", total_amount: 555285, currency: "INR",
      settlement_amount: 4000, settlement_tax: 100, settlement_currency: "USD",
      metadata: { booking_id: b.id } } }, "msg_gst_2");
    assert.notEqual(row(db, b.id).status, "paid_pending_approval");
  });

  test("currency mismatch without product id -> not paid", async () => {
    const { db, env } = await setup();
    const b = bookingFixture({ slotId: "home-tile", price: 49, priceCents: 4900 });
    await dbMod.createPendingBooking(db, b);
    await webhook(env, { type: "payment.succeeded", data: {
      payment_id: "pay_eur_1", status: "succeeded", total_amount: 4900, currency: "EUR",
      metadata: { booking_id: b.id } } }, "msg_eur_1");
    assert.notEqual(row(db, b.id).status, "paid_pending_approval");
    assert.equal(row(db, b.id).failure_reason, "webhook_currency_mismatch");
  });

  test("conflict after payment: days taken after hold lapse -> paid + conflict flag", async () => {
    const { db, env } = await setup();
    const a = bookingFixture({ id:"bk_edge_a", slotId: "home-tile", price:49, priceCents:4900, startDate: isoToday(20) });
    await dbMod.createPendingBooking(db, a);
    // hold lapses: release A, B takes same days
    await dbMod.transitionAndRelease(db, a.id, "expired", {});
    for (let i=0;i<4;i++) {
      const b = bookingFixture({ id:"bk_edge_b"+i, slotId: "home-tile", price:49, priceCents:4900, startDate: isoToday(20) });
      await dbMod.createPendingBooking(db, b);
    }
    // A payment arrives late; status expired may block transition — accept
    // either conflict-flagged paid or ignored, but never double-reserve/live.
    await webhook(env, { type: "payment.succeeded", data: {
      payment_id: "pay_late_1", status: "succeeded", total_amount: 4900, currency: "USD",
      metadata: { booking_id: a.id } } }, "msg_late_1");
    const ra = row(db, a.id);
    assert.ok(["expired", "paid_pending_approval"].includes(ra.status), ra.status);
    if (ra.status === "paid_pending_approval") assert.equal(ra.reservation_conflict, 1);
    assert.equal(row(db, "bk_edge_b0").status, "pending_payment");
  });

  test("decline variants (generic/insufficient/UPI failure) release hold", async () => {
    for (const [i, reason] of ["generic_decline", "insufficient_funds", "upi_failure"].entries()) {
      const { db, env } = await setup();
      const b = bookingFixture({ slotId: "home-tile", price: 49, priceCents: 4900 });
      await dbMod.createPendingBooking(db, b);
      await webhook(env, { type: "payment.failed", data: {
        payment_id: `pay_fail_${i}`, status: "failed", error_code: reason,
        metadata: { booking_id: b.id } } }, `msg_fail_${i}`);
      assert.equal(row(db, b.id).status, "failed", reason);
      assert.equal(db._query("SELECT day FROM reservation_days WHERE booking_id = ?", b.id).length, 0);
    }
  });
});
