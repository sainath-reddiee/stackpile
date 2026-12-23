// Guard: homepage FAQ visible text == static JSON-LD == what
// scripts/generate-route-meta.js collectFaq() will emit into _faq.
// Run: node --test tests/faq-parity.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const gen = fs.readFileSync(path.join(ROOT, "scripts/generate-route-meta.js"), "utf8");

function cleanText(s) {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ").trim();
}

// Replicate collectFaq()'s slicing + regex, extracted from the generator
// itself so this test fails if the generator regresses.
function collectFaq() {
  const fn = gen.slice(gen.indexOf("function collectFaq()"));
  const body = fn.slice(0, fn.indexOf("\n}\n"));
  assert.ok(!/trunc\(a/.test(body), "collectFaq must not truncate answers");
  const reSrc = body.match(/const re = (\/.+\/g);/)[1];
  const re = eval(reSrc);
  const sec = html.indexOf('id="homeFaq"');
  assert.ok(sec >= 0, "homeFaq section missing");
  const foot = html.indexOf("<footer", sec);
  const region = html.slice(sec, foot < 0 ? undefined : foot);
  const last = region.lastIndexOf("</details>");
  const block = region.slice(0, last + "</details>".length);
  const out = [];
  let m;
  while ((m = re.exec(block))) {
    const q = cleanText(m[1]);
    const a = cleanText(m[2]);
    if (q && a) out.push([q, a]);
  }
  return { out, block };
}

test("collectFaq collects every visible FAQ entry, cluster headings included", () => {
  const { out, block } = collectFaq();
  const details = (block.match(/<details\b/g) || []).length;
  assert.equal(out.length, details, "generator regex dropped a question");
  assert.ok(out.length >= 40, `expected >=40 FAQ entries, got ${out.length}`);
  assert.ok((block.match(/<h3\b/g) || []).length >= 7, "cluster headings missing");
});

test("static JSON-LD FAQPage equals visible FAQ exactly", () => {
  const { out } = collectFaq();
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const graph = JSON.parse(ld)["@graph"];
  const faq = graph.find((x) => x["@type"] === "FAQPage");
  assert.ok(faq, "FAQPage node missing from static JSON-LD");
  const schema = faq.mainEntity.map((e) => [e.name, e.acceptedAnswer.text]);
  assert.deepEqual(schema, out);
});

test("answers are substantive and untruncated", () => {
  const { out } = collectFaq();
  /* Named exact exception (23 Dec 2026 triage): the P2P Share answer
     is a complete privacy disclosure at exactly 110 words. It must
     not be trimmed to fit the general cap, and no other answer may
     borrow the exception. */
  const P2P_Q = "How does P2P Share work — does my file go through your server?";
  let exceptions = 0;
  for (const [q, a] of out) {
    const words = a.split(/\s+/).length;
    if (q === P2P_Q) {
      exceptions++;
      assert.equal(words, 110, `P2P privacy disclosure is exactly 110 words, got ${words}`);
    } else {
      assert.ok(words >= 50 && words <= 95, `"${q}" answer is ${words} words`);
    }
    assert.ok(!a.endsWith("…"), `"${q}" answer looks truncated`);
  }
  assert.equal(exceptions, 1, "exactly one named exception present");
});
