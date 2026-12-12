import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  detectFieldNames, isoToday, loadCore, runValidate, validIntake, validate,
} from "./helpers.mjs";

const core = await loadCore();
const fields = await detectFieldNames(core);

describe("intake contract field names", () => {
  test("accepts the contract intake shape (url / logoUrl)", async () => {
    const r = await runValidate(core, validIntake());
    assert.equal(r.ok, true,
      "contract intake {brand,description,url,logoUrl,name,email,note," +
      `slotId,durationDays,startDate} rejected: ${JSON.stringify(r.errors)}` +
      (fields.contractOk ? "" :
        ` — backend appears to expect ${fields.url}/${fields.logoUrl} instead; ` +
        "frontend payload and backend validator must agree on one shape"));
  });

  test("valid intake for every slot and duration", async () => {
    for (const slotId of ["home-strip", "home-tile", "tool-strip", "guide-category"]) {
      for (const durationDays of [30, 90]) {
        const r = await validate(core, { slotId, durationDays });
        assert.equal(r.ok, true, `${slotId}/${durationDays}: ${JSON.stringify(r.errors)}`);
      }
    }
  });

  test("logo and note are optional", async () => {
    const r = await validate(core, { logoUrl: "", note: "" });
    assert.equal(r.ok, true, JSON.stringify(r.errors));
  });

  test("start date of today is allowed", async () => {
    const r = await validate(core, { startDate: isoToday(0) });
    assert.equal(r.ok, true, JSON.stringify(r.errors));
  });
});

describe("required fields and lengths", () => {
  for (const field of ["brand", "description", "url", "name", "email", "slotId", "startDate"]) {
    test(`empty ${field} is rejected`, async () => {
      const r = await validate(core, { [field]: "" });
      assert.equal(r.ok, false, `${field}="" was accepted`);
    });
    test(`whitespace-only ${field} is rejected`, async () => {
      const r = await validate(core, { [field]: "   " });
      assert.equal(r.ok, false, `${field}="   " was accepted`);
    });
  }

  test("missing durationDays is rejected", async () => {
    const r = await validate(core, { durationDays: undefined });
    assert.equal(r.ok, false);
  });

  test("grossly overlong brand / description / name / note are rejected", async () => {
    for (const [field, len] of [["brand", 500], ["description", 5000],
                                ["name", 500], ["note", 10000]]) {
      const r = await validate(core, { [field]: "x".repeat(len) });
      assert.equal(r.ok, false, `${field} of ${len} chars was accepted`);
    }
  });

  test("non-object payloads are rejected, not crashed on", async () => {
    for (const bad of [null, undefined, "string", 42, []]) {
      const r = await runValidate(core, bad);
      assert.equal(r.ok, false, `payload ${JSON.stringify(bad)} was accepted`);
    }
  });

  test("client-supplied status/price cannot smuggle a live or cheap booking", async () => {
    const r = await validate(core, { status: "live", price: 1, priceCents: 1, approved: true });
    if (r.ok && r.value) {
      assert.notEqual(r.value.status, "live", "validator carried client status through");
      assert.notEqual(r.value.price, 1, "validator carried client price through");
      assert.notEqual(r.value.priceCents, 1, "validator carried client priceCents through");
    }
    // Rejecting unknown fields outright is equally acceptable.
  });
});

describe("URLs (https only)", () => {
  const badUrls = [
    "http://acme.example.com/product",       // not https
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://acme.example.com/file",
    "//acme.example.com/product",            // protocol-relative
    "acme.example.com/product",              // no scheme
    "https://",                              // no host
    "https://exa mple.com/",                 // space in host
    "not a url",
  ];
  for (const url of badUrls) {
    test(`rejects url ${JSON.stringify(url)}`, async () => {
      const r = await validate(core, { url });
      assert.equal(r.ok, false, `url ${JSON.stringify(url)} was accepted`);
    });
  }

  test("accepts https url with path, query and fragment", async () => {
    const r = await validate(core, { url: "https://acme.example.com/p?utm=x#top" });
    assert.equal(r.ok, true, JSON.stringify(r.errors));
  });

  for (const logoUrl of ["http://acme.example.com/logo.png",
                         "javascript:alert(1)",
                         "data:image/svg+xml,<svg onload=alert(1)>"]) {
    test(`rejects logoUrl ${JSON.stringify(logoUrl.slice(0, 40))}`, async () => {
      const r = await validate(core, { logoUrl });
      assert.equal(r.ok, false, `logoUrl ${JSON.stringify(logoUrl)} was accepted`);
    });
  }
});

describe("email", () => {
  for (const email of ["not-an-email", "ada@", "@acme.example.com",
                       "ada acme@example.com", "ada@acme", "ada@@acme.example.com", ""]) {
    test(`rejects email ${JSON.stringify(email)}`, async () => {
      const r = await validate(core, { email });
      assert.equal(r.ok, false, `email ${JSON.stringify(email)} was accepted`);
    });
  }
  test("accepts a plus-addressed email", async () => {
    const r = await validate(core, { email: "ada+sponsors@acme.example.com" });
    assert.equal(r.ok, true, JSON.stringify(r.errors));
  });
});

describe("slot / duration / start date", () => {
  test("unknown slot is rejected", async () => {
    for (const slotId of ["home-banner", "HOME-STRIP", "home-strip-4", "home-strip-0", "guide-category-2", ""]) {
      const r = await validate(core, { slotId });
      assert.equal(r.ok, false, `slotId ${JSON.stringify(slotId)} was accepted`);
    }
  });

  test("durations other than 30/90 are rejected", async () => {
    for (const durationDays of [0, 7, 29, 31, 60, 89, 91, 365, -30, 30.5]) {
      const r = await validate(core, { durationDays });
      assert.equal(r.ok, false, `durationDays ${durationDays} was accepted`);
    }
  });

  test("past start date is rejected", async () => {
    const r = await validate(core, { startDate: isoToday(-1) });
    assert.equal(r.ok, false, "yesterday was accepted as a start date");
  });

  test("malformed / impossible start dates are rejected", async () => {
    for (const startDate of ["2026-02-30", "2026-13-01", "2026-00-10",
                             "01/02/2026", "2026-1-1", "tomorrow", "20260101"]) {
      const r = await validate(core, { startDate });
      assert.equal(r.ok, false, `startDate ${JSON.stringify(startDate)} was accepted`);
    }
  });

  test("absurdly far-future start date is rejected", async () => {
    const r = await validate(core, { startDate: isoToday(365 * 5) });
    assert.equal(r.ok, false, "start date 5 years out was accepted");
  });

  test("leap-day start date is accepted in a leap year", async () => {
    // Next Feb 29 that is not in the past.
    const now = new Date();
    let year = now.getUTCFullYear();
    while (new Date(Date.UTC(year, 1, 29)).getUTCMonth() !== 1 ||
           ` ${year}-02-29` < ` ${isoToday(0)}`) year++;
    const r = await validate(core, { startDate: `${year}-02-29` });
    // May legitimately fail only if the booking window cap excludes it.
    if (!r.ok) {
      assert.match(JSON.stringify(r.errors), /far|ahead|window|range/i,
        `leap day ${year}-02-29 rejected for a non-window reason: ${JSON.stringify(r.errors)}`);
    }
  });
});
