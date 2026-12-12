import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  ALIASES, DURATIONS, EXPECTED_SLOTS, SLOT_IDS,
  checkoutConfigured, fullEnv, loadCore, missingCapabilities,
  normaliseSlots, pick, priceFor,
} from "./helpers.mjs";

const core = await loadCore();

describe("backend pure module presence", () => {
  test("functions/_lib/sponsors/core.js exists and imports without env/secrets", () => {
    assert.equal(core.coreExists, true,
      `core.js not found. Import errors: ${core.errors.join("; ") || "none"}`);
    assert.deepEqual(core.errors.filter((e) => e.includes("core.js")), []);
  });

  test("exports every contract capability (aliases allowed)", () => {
    const missing = missingCapabilities(core);
    assert.deepEqual(missing, [],
      `Missing capabilities: ${missing.join(", ")}. ` +
      `Exports actually present: ${core.exportNames.join(", ") || "(none)"}`);
  });
});

describe("slots", () => {
  test("4 placements with 8 exclusive positions", () => {
    const { value } = pick(core, ALIASES.slots);
    const slots = normaliseSlots(value);
    assert.equal(slots.size, 8, `expected 8 positions, got ${[...slots.keys()].join(", ")}`);
    assert.deepEqual([...slots.keys()].sort(), [
      "guide-category-1", "home-strip-1", "home-strip-2", "home-strip-3",
      "home-tile-1", "home-tile-2", "tool-strip-1", "tool-strip-2",
    ]);
  });

  test("every position of a placement shares that placement's price", () => {
    const { value } = pick(core, ALIASES.slots);
    const slots = normaliseSlots(value);
    for (const [id, p] of slots) {
      const group = id.replace(/-\d+$/, "");
      for (const d of DURATIONS) assert.equal(p[d], EXPECTED_SLOTS[group][d], `${id} ${d}d`);
    }
  });

  test("legacy single-slot ids are aliases of position 1", async () => {
    for (const id of SLOT_IDS) {
      for (const d of DURATIONS) {
        assert.equal(await priceFor(core, `${id}-1`, d), EXPECTED_SLOTS[id][d]);
        assert.equal(await priceFor(core, id, d), EXPECTED_SLOTS[id][d]);
      }
    }
  });

  test("each slot carries 30/90-day USD prices from the contract", () => {
    const { value } = pick(core, ALIASES.slots);
    const slots = normaliseSlots(value);
    for (const id of SLOT_IDS) {
      for (const d of DURATIONS) {
        assert.equal(slots.get(`${id}-1`)?.[d], EXPECTED_SLOTS[id][d],
          `${id} ${d}d: expected $${EXPECTED_SLOTS[id][d]}, got ${slots.get(`${id}-1`)?.[d]}`);
      }
    }
  });
});

describe("pricing", () => {
  for (const id of SLOT_IDS) {
    for (const d of DURATIONS) {
      test(`priceFor(${id}, ${d}) = $${EXPECTED_SLOTS[id][d]}`, async () => {
        assert.equal(await priceFor(core, id, d), EXPECTED_SLOTS[id][d]);
      });
    }
  }

  test("unknown slot has no price", async () => {
    const p = await priceFor(core, "no-such-slot", 30);
    assert.ok(p == null || !(p > 0), `expected no price, got ${p}`);
  });

  test("unsupported duration has no price", async () => {
    for (const d of [0, 7, 31, 60, 365, -30]) {
      const p = await priceFor(core, "home-strip", d);
      assert.ok(p == null || !(p > 0), `duration ${d}: expected no price, got ${p}`);
    }
  });
});

describe("checkout env gates", () => {
  test("disabled with no env at all", async () => {
    assert.equal(await checkoutConfigured(core, {}), false);
  });

  test("disabled with only the enabled flag(s) set", async () => {
    assert.equal(await checkoutConfigured(core, {
      SPONSORS_CHECKOUT_ENABLED: "true",
      SPONSOR_CHECKOUT_ENABLED: "true",
      CHECKOUT_ENABLED: "true",
    }), false);
  });

  test("enabled only when every gate is present", async () => {
    assert.equal(await checkoutConfigured(core, fullEnv()), true,
      "full fake env (flag + API key + webhook secret + admin token + DB + " +
      "8 product ids) should enable checkout; if a gate name differs, " +
      "this failure names the mismatch to reconcile");
  });

  test("explicit 'false'/'0'/'' enabled-flag keeps checkout disabled", async () => {
    for (const v of ["false", "0", "", "no"]) {
      const env = fullEnv({
        SPONSORS_CHECKOUT_ENABLED: v,
        SPONSOR_CHECKOUT_ENABLED: v,
        CHECKOUT_ENABLED: v,
        DODO_CHECKOUT_ENABLED: v,
      });
      assert.equal(await checkoutConfigured(core, env), false,
        `enabled flag ${JSON.stringify(v)} must not enable checkout (truthy-string trap)`);
    }
  });

  test("disabled when the API key is missing", async () => {
    const env = fullEnv();
    delete env.DODO_API_KEY;
    delete env.DODO_PAYMENTS_API_KEY;
    assert.equal(await checkoutConfigured(core, env), false);
  });

  test("disabled when the webhook secret is missing", async () => {
    const env = fullEnv();
    delete env.DODO_WEBHOOK_SECRET;
    delete env.DODO_PAYMENTS_WEBHOOK_KEY;
    delete env.DODO_WEBHOOK_SIGNING_SECRET;
    delete env.STANDARD_WEBHOOKS_SECRET;
    assert.equal(await checkoutConfigured(core, env), false);
  });

  test("disabled when the DB binding is missing", async () => {
    const env = fullEnv();
    delete env.SPONSORS_DB;
    delete env.DB;
    assert.equal(await checkoutConfigured(core, env), false);
  });

  test("disabled when any one slot/duration product id is missing", async () => {
    const env = fullEnv();
    delete env.DODO_PRODUCT_GUIDE_CATEGORY_90;
    delete env.DODO_PRODUCT_ID;
    assert.equal(await checkoutConfigured(core, env), false,
      "a missing per-slot product id must disable checkout, not sell an unpriced slot");
  });

  test("gate result never leaks secret values", async () => {
    const { value: fn } = pick(core, ALIASES.isCheckoutConfigured);
    const env = fullEnv();
    delete env.DODO_PRODUCT_HOME_STRIP_30;
    const result = await fn(env);
    const text = JSON.stringify(result) || "";
    assert.ok(!text.includes(env.DODO_PAYMENTS_API_KEY), "API key leaked in gate result");
    assert.ok(!text.includes(env.SPONSORS_ADMIN_TOKEN), "admin token leaked in gate result");
    assert.ok(!text.includes("whsec_"), "webhook secret leaked in gate result");
  });
});
