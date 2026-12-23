/**
 * Static contract checks over the shipped frontend sponsor code and the
 * sponsor-related backend sources. These read files only — no browser,
 * no network. They intentionally scope to sponsor-related files so
 * unrelated tool content cannot produce false positives.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  EXPECTED_SLOTS, SLOT_IDS, backendSponsorFiles, frontendSponsorFiles,
  readIfExists, ROOT,
} from "./helpers.mjs";
import { join } from "node:path";

const frontend = frontendSponsorFiles();
const frontendText = frontend.map((f) => f.text).join("\n");
const sponsorNamed = frontend.filter((f) => /sponsor/i.test(f.rel));
const sponsorNamedText = sponsorNamed.map((f) => f.text).join("\n");
const backend = backendSponsorFiles();
const backendText = backend.map((f) => f.text).join("\n");

describe("frontend sponsor placements", () => {
  test("sponsor frontend code exists", () => {
    assert.ok(sponsorNamed.length > 0, "no assets/js/*sponsor*.js found");
  });

  test("all 4 contract placements are present in the frontend", () => {
    for (const id of SLOT_IDS) {
      assert.ok(frontendText.includes(id),
        `placement ${id} missing from frontend sponsor code ` +
        `(searched: ${frontend.map((f) => f.rel).join(", ")})`);
    }
  });

  test("no fifth placement is invented in sponsor-named code", () => {
    const placements = new Set(
      [...sponsorNamedText.matchAll(/placement\s*:\s*"([a-z-]+)"/g)].map((m) => m[1]),
    );
    for (const p of placements) {
      assert.ok(SLOT_IDS.includes(p), `unexpected placement ${JSON.stringify(p)}`);
    }
  });

  test("every sponsor link is labelled Sponsored", () => {
    assert.match(sponsorNamedText, /Sponsored/,
      "no visible Sponsored label in sponsor frontend code");
    assert.match(sponsorNamedText, /badge|sp-badge|label/i,
      "Sponsored label does not appear to be rendered as a badge/label");
  });

  test('sponsor links use rel="sponsored nofollow noopener"', () => {
    const rels = [
      ...sponsorNamedText.matchAll(/rel\s*=\s*"([^"]+)"/g),
      ...sponsorNamedText.matchAll(/rel="([^"]+)"/g),
      ...sponsorNamedText.matchAll(/setAttribute\(\s*"rel"\s*,\s*"([^"]+)"/g),
    ].map((m) => m[1]);
    const sponsorRels = rels.filter((r) => r.includes("sponsored"));
    assert.ok(sponsorRels.length > 0, "no sponsored rel found on sponsor links");
    for (const rel of sponsorRels) {
      for (const token of ["sponsored", "nofollow", "noopener"]) {
        assert.ok(rel.split(/\s+/).includes(token),
          `rel="${rel}" is missing ${token}`);
      }
    }
  });

  test("outbound sponsor links carry ref=stackpile", () => {
    assert.match(sponsorNamedText, /ref=stackpile|ref%3Dstackpile|["']ref["']\s*,\s*["']stackpile["']/,
      "ref=stackpile is not appended to sponsor outbound links");
  });

  test("approved final prices render publicly; checkout stays email-gated", () => {
    assert.match(sponsorNamedText, /pricesVisible\(\)/,
      "no pricesVisible gate in sponsor frontend");
    assert.match(sponsorNamedText, /function pricesVisible\(\)\{return true;\}/,
      "approved prices must be visible even while checkout is disabled");
    assert.match(sponsorNamedText, /no payment is taken here/,
      "checkout-disabled honesty wording missing");
    // Every public money() render is behind the gate (admin panel excepted:
    // it renders booking amounts from the token-gated admin API).
    const moneyLines = sponsorNamedText.split("\n")
      .filter((l) => /money\(/.test(l) && !/function money/.test(l));
    for (const line of moneyLines) {
      assert.ok(/pricesVisible|priceUsd|amountUsd|card\.price\.textContent=money/.test(line),
        `ungated public price render: ${line.trim()}`);
    }
    // The static Sponsors page body publishes the approved final prices
    // (payment-brand review needs visible pricing).
    const pageCopy = readIfExists(join(ROOT, "assets/js/app-part-13.js")) || "";
    for (const frag of ["$79 / 30 days", "$199 / 90 days", "$49 / 30 days",
      "$119 / 90 days", "$99 / 30 days", "$249 / 90 days",
      "$59 / 30 days", "$149 / 90 days"]) {
      assert.ok(pageCopy.includes(frag),
        `approved price missing from static copy: ${frag}`);
    }
  });

  test("contract prices are shown or fetched from the sponsor API", () => {
    const pricesShown = Object.values(EXPECTED_SLOTS)
      .flatMap((p) => [p[30], p[90]])
      .every((price) => new RegExp(`\\b${price}\\b`).test(frontendText));
    const pricesFetched = /\/api\/sponsors/.test(frontendText);
    assert.ok(pricesShown || pricesFetched,
      "neither contract prices nor a /api/sponsors fetch found in frontend");
  });
});

describe("booking intake + checkout-disabled fallback (frontend)", () => {
  test("intake payload carries every contract field", () => {
    for (const field of ["brand", "description", "url", "logoUrl", "name",
                         "email", "note", "slotId", "durationDays", "startDate"]) {
      assert.ok(new RegExp(`\\b${field}\\b`).test(sponsorNamedText),
        `intake field ${field} missing from sponsor frontend code`);
    }
  });

  test("checkout-disabled state falls back to email instead of a dead button", () => {
    assert.match(sponsorNamedText, /checkout/i, "no checkout UI in sponsor frontend");
    assert.match(sponsorNamedText,
      /checkout[^<]{0,120}(unavailable|disabled|not (yet )?(available|open|enabled|switched on)|off\b)|not switched on|checkout_disabled/i,
      "no checkout-disabled messaging found");
    assert.match(sponsorNamedText, /mailto:|hello@stackpile\.dev|contact@stackpile\.dev/i,
      "no email fallback offered when checkout is disabled");
  });

  test("frontend only redirects to a checkout URL returned by the API", () => {
    assert.doesNotMatch(sponsorNamedText, /dodopayments\.com/,
      "frontend talks to Dodo directly (API key / product ids would leak client-side)");
  });
});

describe("no hardcoded secrets or product ids", () => {
  const scanned = [...sponsorNamed, ...backend];
  const patterns = [
    [/whsec_[A-Za-z0-9+/=_-]{8,}/, "Standard Webhooks secret (whsec_…)"],
    [/\bpdt_[A-Za-z0-9]{6,}\b/, "Dodo product id (pdt_…)"],
    [/\bsk_live_[A-Za-z0-9]{8,}\b/, "live secret key (sk_live_…)"],
    [/(?:api[_-]?key|webhook[_-]?secret|admin[_-]?token)\s*[:=]\s*["'][^"']{8,}["']/i,
     "secret assigned a string literal"],
    [/Bearer\s+(?![A-Z][A-Z0-9_]{9,}\b)[A-Za-z0-9][A-Za-z0-9._-]{19,}/, "hardcoded bearer token"],
  ];
  for (const [pattern, label] of patterns) {
    test(`no ${label} in sponsor frontend/backend sources`, () => {
      for (const file of scanned) {
        // Env var NAMES are fine; only literal values match these patterns.
        assert.doesNotMatch(file.text, pattern,
          `${label} hardcoded in ${file.rel}`);
      }
    });
  }

  test("backend reads Dodo credentials/product ids from env", () => {
    if (backend.length === 0) return; // presence failure is reported elsewhere
    assert.match(backendText, /env\.[A-Z_]*DODO|env\[[^\]]*DODO|productEnvName/,
      "backend does not appear to read Dodo config from env");
  });
});

describe("footer audit / licence regressions stay absent", () => {
  const indexHtml = readIfExists(join(ROOT, "index.html")) || "";
  const footerish = [
    { rel: "index.html", text: indexHtml },
    ...frontend.filter((f) => /sponsor|support|shell/.test(f.rel)),
  ];

  test("no footer/public link to the owner-only audit page", () => {
    for (const file of footerish) {
      assert.doesNotMatch(file.text,
        /href\s*=\s*["']#?\/?page\/audit|data-nav-page\s*=\s*["']audit["']/,
        `audit page linked from ${file.rel} (audit must stay direct-URL only)`);
    }
  });

  test("no internal vendor file paths in public copy", () => {
    for (const file of footerish) {
      assert.doesNotMatch(file.text, /assets\/vendor\/README|assets\/vendor\/[A-Za-z0-9_.-]+\.md/,
        `internal licence file path exposed in ${file.rel}`);
    }
  });
});
describe("paid-link SEO disclosure (Google sponsored-link policy)", () => {
  const pageCopy = readIfExists(join(ROOT, "assets/js/app-part-13.js")) || "";
  const bookingCopy = readIfExists(join(ROOT, "assets/js/sponsors.js")) || "";

  test("sponsor copy never promises a plain/dofollow outbound link", () => {
    assert.doesNotMatch(pageCopy, /plain outbound link/i,
      "sponsor/terms copy still promises a plain outbound link");
    assert.doesNotMatch(bookingCopy, /plain outbound link/i,
      "booking copy still promises a plain outbound link");
  });

  test("policy, terms and booking help disclose sponsored nofollow", () => {
    assert.match(pageCopy, /rel=&quot;sponsored nofollow&quot;/,
      "sponsor policy/terms do not disclose rel=\"sponsored nofollow\"");
    assert.match(pageCopy, /no ranking credit and no dofollow links/i,
      "sponsor policy does not state no ranking credit / no dofollow");
    assert.match(bookingCopy, /rel=\\"sponsored nofollow\\"/,
      "booking form help does not disclose rel=\"sponsored nofollow\"");
  });
});
