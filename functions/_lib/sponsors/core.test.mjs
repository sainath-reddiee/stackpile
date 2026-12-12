/** Local tests: node --test functions/_lib/sponsors/core.test.mjs */
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import test from "node:test";
import {
  SLOTS, addDays, canTransition, checkoutConfig, dateRange, isCheckoutConfigured,
  parseDodoEvent, priceFor, productEnvName, publicSlots, validateBooking,
  verifyDodoSignature,
} from "./core.js";

const TODAY = "2026-12-11";
const valid = {
  brand: "Acme", description: "Data tools for teams", link: "https://acme.example.com",
  logo: "https://acme.example.com/logo.png", name: "Ada", email: "ada@example.com",
  note: "", slotId: "home-strip", durationDays: 30, startDate: "2026-12-20",
};

test("slots and prices", () => {
  assert.deepEqual(SLOTS.map((s) => s.id),
    ["home-strip", "home-tile", "tool-strip", "guide-category"]);
  assert.equal(priceFor("home-strip", 30), 79);
  assert.equal(priceFor("home-strip", 90), 199);
  assert.equal(priceFor("home-tile", 30), 49);
  assert.equal(priceFor("tool-strip", 90), 249);
  assert.equal(priceFor("guide-category", 90), 149);
  assert.equal(priceFor("nope", 30), null);
  assert.equal(productEnvName("guide-category", 90), "DODO_PRODUCT_GUIDE_CATEGORY_90");
});

test("publicSlots exposes owner-approved final prices (checkout gated separately)", () => {
  for (const slot of publicSlots()) {
    assert.ok(slot.prices && slot.prices[30] > 0 && slot.prices[90] > 0);
    assert.equal(slot.currency, "USD");
    assert.ok(slot.id && slot.label && slot.placement, "slot metadata kept");
  }
  assert.equal(publicSlots()[0].prices[30], 79);
});

test("dates", () => {
  assert.equal(addDays("2026-12-20", 29), "2027-01-18");
  assert.equal(dateRange("2026-12-20", 30).length, 30);
  assert.equal(addDays("2026-02-29", 1), null); // not a leap year
});

test("validateBooking ok + failures", () => {
  const ok = validateBooking(valid, { today: TODAY });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.endDate, "2027-01-18");
  assert.equal(ok.value.priceCents, 7900);
  assert.equal(validateBooking({ ...valid, link: "http://x.example.com" }, { today: TODAY }).ok, false);
  assert.equal(validateBooking({ ...valid, startDate: "2026-12-01" }, { today: TODAY }).errors.startDate, "in_the_past");
  assert.equal(validateBooking({ ...valid, durationDays: 7 }, { today: TODAY }).ok, false);
  assert.equal(validateBooking({ ...valid, extra: 1 }, { today: TODAY }).ok, false);
  assert.equal(validateBooking({ ...valid, companyWebsite: "spam" }, { today: TODAY }).ok, false);
  assert.equal(validateBooking({ ...valid, email: "nope" }, { today: TODAY }).ok, false);
});

test("checkout gates: all required", () => {
  assert.equal(isCheckoutConfigured({}), false);
  const env = {
    SPONSORS_CHECKOUT_ENABLED: "true",
    SPONSORS_DODO_COMPLIANCE_APPROVED: "true",
    DODO_PAYMENTS_API_KEY: "k", DODO_PAYMENTS_WEBHOOK_KEY: "whsec_x",
    SPONSORS_ADMIN_TOKEN: "t", SPONSORS_DB: { prepare() {} },
    DODO_ENVIRONMENT: "test",
  };
  for (const s of SLOTS) for (const d of [30, 90]) env[productEnvName(s.id, d)] = "p";
  assert.equal(isCheckoutConfigured(env), true);
  assert.equal(isCheckoutConfigured({ ...env, SPONSORS_DODO_COMPLIANCE_APPROVED: "false" }), false);
  const missing = checkoutConfig({ ...env, DODO_PRODUCT_HOME_TILE_90: "" }).missing;
  assert.deepEqual(missing, ["DODO_PRODUCT_HOME_TILE_90"]);
});

test("test product IDs never enable live checkout", () => {
  const env = {
    SPONSORS_CHECKOUT_ENABLED: "true",
    SPONSORS_DODO_COMPLIANCE_APPROVED: "true",
    DODO_PAYMENTS_API_KEY: "k", DODO_PAYMENTS_WEBHOOK_KEY: "whsec_x",
    SPONSORS_ADMIN_TOKEN: "t", SPONSORS_DB: { prepare() {} },
    DODO_PRODUCT_HOME_STRIP_30: "pdt_0NtvC4SPqqkIu8HMPlrhd",
    DODO_PRODUCT_HOME_STRIP_90: "pdt_0NtvC889aPmDmt07SgH4Q",
    DODO_PRODUCT_HOME_TILE_30: "pdt_0NtvCEeIKdxIEfw8xKw37",
    DODO_PRODUCT_HOME_TILE_90: "pdt_0NtvCJOwMjmxa1Ibh6s55",
    DODO_PRODUCT_TOOL_STRIP_30: "pdt_0NtvCNTC6gyAL4hm6Di1B",
    DODO_PRODUCT_TOOL_STRIP_90: "pdt_0NtvCRopAjn3CKVi3gy60",
    DODO_PRODUCT_GUIDE_CATEGORY_30: "pdt_0NtvCVqX0t1QZjmFIclrO",
    DODO_PRODUCT_GUIDE_CATEGORY_90: "pdt_0NtvCZb7K0jM5E2R0Ovo",
  };
  assert.equal(isCheckoutConfigured({ ...env, DODO_ENVIRONMENT: "test" }), true);
  const live = checkoutConfig({ ...env, DODO_ENVIRONMENT: "live" });
  assert.equal(live.enabled, false);
  assert.deepEqual(live.missing, ["DODO_PRODUCT_IDS_LIVE_REQUIRED"]);
  // One stray test ID among live IDs also blocks.
  const mixed = { ...env, DODO_ENVIRONMENT: "live" };
  for (const s of SLOTS) for (const d of [30, 90]) mixed[productEnvName(s.id, d)] = "pdt_live_x";
  mixed.DODO_PRODUCT_HOME_TILE_30 = "pdt_0NtvCEeIKdxIEfw8xKw37";
  assert.equal(isCheckoutConfigured(mixed), false);
});

test("verifyDodoSignature (Standard Webhooks)", async () => {
  const secretBytes = randomBytes(32);
  const secret = "whsec_" + secretBytes.toString("base64");
  const id = "msg_123";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ type: "payment.succeeded", data: {} });
  const sig = createHmac("sha256", secretBytes)
    .update(`${id}.${timestamp}.${body}`).digest("base64");
  assert.equal(await verifyDodoSignature(
    { secret, id, timestamp, body, signature: `v1,${sig}` }), true);
  assert.equal(await verifyDodoSignature(
    { secret, id, timestamp, body: body + " ", signature: `v1,${sig}` }), false);
  const old = String(Math.floor(Date.now() / 1000) - 3600);
  const oldSig = createHmac("sha256", secretBytes)
    .update(`${id}.${old}.${body}`).digest("base64");
  assert.equal(await verifyDodoSignature(
    { secret, id, timestamp: old, body, signature: `v1,${oldSig}` }), false);
});

test("parseDodoEvent + transitions", () => {
  const ev = parseDodoEvent({
    type: "payment.succeeded",
    data: {
      payment_id: "pay_1", total_amount: 7900, currency: "USD",
      product_cart: [{ product_id: "prod_1", quantity: 1 }],
      metadata: { booking_id: "b1" },
    },
  });
  assert.equal(ev.bookingId, "b1");
  assert.equal(ev.paymentId, "pay_1");
  assert.deepEqual(ev.productIds, ["prod_1"]);
  assert.equal(ev.amount, 7900);
  assert.equal(canTransition("pending_payment", "paid_pending_approval"), true);
  assert.equal(canTransition("pending_payment", "approved"), false);
  assert.equal(canTransition("paid_pending_approval", "approved"), true);
});
