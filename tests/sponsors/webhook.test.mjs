import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  ALIASES, TEST_SECRET, canTransition, dodoPayload, loadCore, parseEvent,
  pick, signStandardWebhook, verifySignature, webhookFixture,
} from "./helpers.mjs";

const core = await loadCore();
const hasVerify = typeof pick(core, ALIASES.verifyDodoSignature).value === "function";
const hasParse = typeof pick(core, ALIASES.parseDodoEvent).value === "function";
const hasTransition = typeof pick(core, ALIASES.canTransition).value === "function";

describe("Standard Webhooks signature verification", () => {
  test("accepts a correctly signed payload", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    assert.equal(await verifySignature(core, webhookFixture()), true);
  });

  test("rejects a tampered body under the original signature", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const good = webhookFixture();
    const tampered = { ...good, body: good.body.replace("7900", "100") };
    assert.equal(await verifySignature(core, tampered), false);
  });

  test("rejects a signature made with a different secret", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const otherSecret = "whsec_" + Buffer.from("a-different-secret-0123456789ab").toString("base64");
    const f = webhookFixture({ secret: otherSecret });
    // Present it as if signed for our secret: verifier gets our secret,
    // signature was computed with the other one.
    assert.equal(await verifySignature(core, { ...f, secret: TEST_SECRET }), false);
  });

  test("rejects a stale timestamp even when correctly signed", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const stale = webhookFixture({ timestamp: Math.floor(Date.now() / 1000) - 3600 });
    assert.equal(await verifySignature(core, stale), false,
      "1-hour-old signed payload accepted (replay window too wide)");
  });

  test("rejects a far-future timestamp even when correctly signed", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const future = webhookFixture({ timestamp: Math.floor(Date.now() / 1000) + 3600 });
    assert.equal(await verifySignature(core, future), false);
  });

  test("accepts when one of several v1 signatures matches (key rotation)", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const good = webhookFixture();
    const bogus = "v1," + Buffer.alloc(32, 7).toString("base64");
    for (const signature of [`${bogus} ${good.signature}`, `${good.signature} ${bogus}`]) {
      const f = { ...good, signature,
        headers: { ...good.headers, "webhook-signature": signature, "svix-signature": signature } };
      assert.equal(await verifySignature(core, f), true,
        `multi-signature header ${JSON.stringify(signature)} rejected`);
    }
  });

  test("rejects when no v1 signature matches", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const good = webhookFixture();
    const bogus = "v1," + Buffer.alloc(32, 7).toString("base64");
    const signature = `${bogus} v1,${Buffer.alloc(32, 9).toString("base64")}`;
    const f = { ...good, signature,
      headers: { ...good.headers, "webhook-signature": signature, "svix-signature": signature } };
    assert.equal(await verifySignature(core, f), false);
  });

  test("rejects malformed / missing signature parts", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const good = webhookFixture();
    const variants = [
      { ...good, signature: "not-a-signature" },
      { ...good, signature: "v1,!!!" },
      { ...good, signature: "" },
      { ...good, id: "" },
      { ...good, timestamp: "not-a-number" },
      { ...good, secret: "" },
    ];
    for (const f of variants) {
      const headers = { ...good.headers,
        "webhook-id": f.id, "svix-id": f.id,
        "webhook-timestamp": String(f.timestamp), "svix-timestamp": String(f.timestamp),
        "webhook-signature": f.signature, "svix-signature": f.signature };
      assert.equal(await verifySignature(core, { ...f, headers }), false,
        `variant ${JSON.stringify({ id: f.id, ts: f.timestamp, sig: f.signature })} accepted`);
    }
  });

  test("signature is bound to the webhook id (id swap fails)", async (t) => {
    if (!hasVerify) return t.skip("no verifyDodoSignature export");
    const good = webhookFixture();
    const swapped = { ...good, id: "msg_other_999",
      headers: { ...good.headers, "webhook-id": "msg_other_999", "svix-id": "msg_other_999" } };
    assert.equal(await verifySignature(core, swapped), false);
  });

  test("signing helper sanity: our fixture uses id.timestamp.body", () => {
    // Guards the test harness itself against a silent format drift.
    const sig = signStandardWebhook({ id: "msg_1", timestamp: 1700000000, body: "{}" });
    assert.match(sig, /^v1,[A-Za-z0-9+/]+={0,2}$/);
  });
});

describe("Dodo event parsing", () => {
  test("payment.succeeded normalises to paid with booking + payment ids", async (t) => {
    if (!hasParse) return t.skip("no parseDodoEvent export");
    const ev = await parseEvent(core, dodoPayload("payment.succeeded"));
    assert.ok(ev, "payment.succeeded parsed to null");
    const text = JSON.stringify(ev);
    assert.ok(text.includes("pay_test_123"), `payment id lost: ${text}`);
    assert.ok(text.includes("bk_test_1"), `booking id lost: ${text}`);
    assert.match(text, /succeed|paid/i);
    assert.doesNotMatch(String(ev.status ?? ev.bookingStatus ?? ""),
      /^(live|active|approved)$/i,
      "parsed payment must not itself imply a live/approved booking");
  });

  test("payment.failed does not read as paid", async (t) => {
    if (!hasParse) return t.skip("no parseDodoEvent export");
    const ev = await parseEvent(core, dodoPayload("payment.failed"));
    if (ev) assert.match(JSON.stringify(ev), /fail/i);
  });

  test("refund.succeeded reads as a refund", async (t) => {
    if (!hasParse) return t.skip("no parseDodoEvent export");
    const ev = await parseEvent(core, dodoPayload("refund.succeeded"));
    assert.ok(ev, "refund.succeeded parsed to null");
    assert.match(JSON.stringify(ev), /refund/i);
  });

  test("unknown event type is not treated as a payment", async (t) => {
    if (!hasParse) return t.skip("no parseDodoEvent export");
    let ev;
    try { ev = await parseEvent(core, dodoPayload("something.unexpected")); }
    catch { ev = null; }
    if (ev) {
      assert.doesNotMatch(String(ev.status ?? ""), /succeed|paid/i);
      assert.match(JSON.stringify(ev), /something\.unexpected|unknown/i);
    }
  });

  test("malformed payloads do not parse as paid", async (t) => {
    if (!hasParse) return t.skip("no parseDodoEvent export");
    for (const bad of [null, undefined, {}, { type: 42 }, { data: {} }]) {
      let ev;
      try { ev = await parseEvent(core, bad); } catch { ev = null; }
      assert.ok(!ev || !/succeed|paid/i.test(String(ev.status ?? ev.type ?? "")),
        `malformed payload ${JSON.stringify(bad)} parsed as paid`);
    }
  });
});

describe("booking state transitions", () => {
  // Candidate vocabularies; a state is "known" if it takes part in any
  // allowed transition. Assertions are semantic, not name-exact.
  const PRE_PAYMENT = ["pending_payment", "awaiting_payment", "pending", "unpaid",
                       "checkout_pending", "reserved", "created", "draft"];
  const PENDING_APPROVAL = ["pending_approval", "paid_pending_approval",
                            "awaiting_approval", "paid", "payment_succeeded"];
  const LIVE = ["live", "active", "running", "published"];
  const APPROVED = ["approved", ...LIVE];
  const REJECTED = ["rejected", "declined"];
  const EXPIRED = ["expired"];
  const REFUNDED = ["refunded"]; // terminal
  const REFUND_PATH = ["refunded", "refund_pending", "refund"]; // incl. in-flight
  const DEACTIVATED = ["deactivated", "inactive", "paused", "disabled", "suspended"];
  const ALL = [...new Set([...PRE_PAYMENT, ...PENDING_APPROVAL, ...APPROVED,
                            ...REJECTED, ...EXPIRED, ...REFUND_PATH, ...DEACTIVATED,
                            "failed", "disputed", "cancelled", "canceled"])];

  async function knownStates() {
    const known = new Set();
    for (const a of ALL) {
      for (const b of ALL) {
        if (a !== b && (await canTransition(core, a, b))) { known.add(a); known.add(b); }
      }
    }
    return known;
  }
  const inGroup = (known, group) => group.filter((s) => known.has(s));
  async function anyTransition(froms, tos) {
    for (const a of froms) for (const b of tos) {
      if (a !== b && (await canTransition(core, a, b))) return [a, b];
    }
    return null;
  }

  test("vocabulary covers pre-payment, pending-approval, live, rejected, expired, refunded, deactivated", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    for (const [label, group] of [["pre-payment", PRE_PAYMENT],
                                  ["pending-approval", PENDING_APPROVAL],
                                  ["approved/live", APPROVED],
                                  ["rejected", REJECTED], ["expired", EXPIRED],
                                  ["refunded", REFUND_PATH], ["deactivated", DEACTIVATED]]) {
      assert.ok(inGroup(known, group).length > 0,
        `no known ${label} state among ${[...known].join(", ") || "(none)"}`);
    }
  });

  test("paid lands in pending approval, never directly live (no auto-live)", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    const pre = inGroup(known, PRE_PAYMENT);
    const pending = inGroup(known, PENDING_APPROVAL);
    assert.ok(await anyTransition(pre, pending),
      "no pre-payment -> pending-approval transition (paid must queue for approval)");
    for (const a of pre) {
      for (const b of inGroup(known, APPROVED)) {
        assert.equal(await canTransition(core, a, b), false,
          `${a} -> ${b} allowed: payment would go live without admin approval`);
      }
    }
  });

  test("admin can approve or reject/refund from pending approval", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    const pending = inGroup(known, PENDING_APPROVAL);
    assert.ok(await anyTransition(pending, inGroup(known, APPROVED)),
      "pending approval cannot be approved");
    assert.ok(await anyTransition(pending, [...inGroup(known, REJECTED),
                                              ...inGroup(known, REFUND_PATH)]),
      "pending approval cannot be rejected or sent to refund");
  });

  test("refund is reachable after payment", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    const from = [...inGroup(known, PENDING_APPROVAL), ...inGroup(known, APPROVED),
                  ...inGroup(known, REJECTED)];
    assert.ok(await anyTransition(from, inGroup(known, REFUND_PATH)),
      "no path to a refunded state");
  });

  test("admin can deactivate a live/approved booking", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    assert.ok(await anyTransition(inGroup(known, APPROVED), inGroup(known, DEACTIVATED)),
      "approved/live booking cannot be deactivated");
  });

  test("unpaid holds can expire (pending expiry)", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    assert.ok(await anyTransition(inGroup(known, PRE_PAYMENT), inGroup(known, EXPIRED)),
      "pre-payment hold cannot expire");
  });

  test("rejected / refunded / deactivated bookings cannot go live again", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    const terminal = [...inGroup(known, REJECTED), ...inGroup(known, REFUNDED),
                      ...inGroup(known, DEACTIVATED)];
    for (const a of terminal) {
      for (const b of inGroup(known, APPROVED)) {
        assert.equal(await canTransition(core, a, b), false,
          `${a} -> ${b} allowed: terminal booking resurrected to live`);
      }
    }
  });

  test("expired bookings cannot jump straight to live", async (t) => {
    if (!hasTransition) return t.skip("no canTransition export");
    const known = await knownStates();
    for (const a of inGroup(known, EXPIRED)) {
      for (const b of inGroup(known, APPROVED)) {
        assert.equal(await canTransition(core, a, b), false,
          `${a} -> ${b} allowed (late payment must re-enter approval, not go live)`);
      }
    }
  });
});
