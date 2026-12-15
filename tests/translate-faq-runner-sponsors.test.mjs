/* FAQ/runner/sponsors translation completion (owner approved
   15 Dec 2026): instant dictionary hits hi/te/es, dynamic-string
   templates, hint not in <code>, no status pill, sponsor checkout
   stays disabled with prices unchanged.
   Run: node tests/translate-faq-runner-sponsors.test.mjs */
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

globalThis.document = undefined;
const PT = require("../assets/js/page-translate.js");
const PP = require("../assets/js/preset-pipelines.js");
const LANGS = ["hi", "te", "es"];
function hit(s, code) {
  const out = PT.dictTranslate(s, code);
  assert(out && out !== s, code + " missing dictionary hit: " + s.slice(0, 80));
  return out;
}

await t("faq: every home FAQ text node is a dictionary hit hi/te/es", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const i = html.indexOf('id="homeFaqH"');
  const seg = html.slice(i, html.indexOf("</section>", i));
  const texts = [];
  for (const m of seg.matchAll(/>([^<]+)</g)) {
    const txt = m[1].replace(/&amp;/g, "&").replace(/&ldquo;|&rdquo;/g, '"')
      .replace(/&rsquo;/g, "’").trim();
    if (txt.length >= 2 && /[A-Za-z]{2,}/.test(txt) && !texts.includes(txt))
      texts.push(txt);
  }
  assert(texts.length > 150, "faq text count " + texts.length);
  for (const code of LANGS) for (const s of texts) hit(s, code);
});

await t("runner: steps, hints, meta and dialog strings hit hi/te/es", () => {
  const strings = new Set();
  for (const p of PP.PRESETS) {
    p.steps.forEach(s => strings.add(s));
    const m = PP.sppMeta(p);
    [m.cat, m.input, m.output].forEach(s => strings.add(s));
  }
  Object.values(PP.SPP_HINTS).forEach(s => strings.add(s));
  Object.values(PP.SPP_ORDER_LABELS).flat().forEach(s => strings.add(s));
  PP.SPP_CATS.forEach(s => strings.add(s));
  for (const s of ["Try a sample", "Share this pipeline",
    "Choose a different file", "▶ Run whole pipeline", "What to give it",
    "Running on this device…", "Run again", "Choose file", "Choose files",
    "Pick a file and the whole chain runs — no step-by-step tool hopping.",
    "Link copied — paste it anywhere to share this pipeline.",
    "📷 Open camera", "Take photo", "Upload photos", "Retake"])
    strings.add(s);
  const skip = new Set(["PDF", "CSV", "PDFs", "CSV + SQL", "Dev", "VLSI", "IT", "Civil"]);
  for (const code of LANGS)
    for (const s of strings) if (!skip.has(s)) hit(s, code);
  const src = fs.readFileSync("assets/js/preset-pipelines.js", "utf8");
  assert(src.includes('class="spp-hint-txt"') && !src.includes("<code>' + esc(SPP_HINTS"),
    "hint must not sit in <code> (translation skips code)");
});

await t("sponsors: page + booking strings hit hi/te/es, checkout disabled", () => {
  const app = fs.readFileSync("assets/js/app-part-13.js", "utf8");
  const start = app.indexOf("sponsors:{title:");
  const end = app.indexOf("about:{title:", start);
  assert(start > 0 && end > start, "sponsors page segment found");
  const seg = app.slice(start, end).replace(/\\'/g, "'");
  const skip = new Set(["stackpile.dev", "Stackpile", "Northwind Analytics",
    "Northwind", "phone", "GST Business Suite", "GSTR-1 Summary", "Pipeline",
    "Merge PDF", "GST Calculator", "hello@stackpile.dev", "?ref=stackpile",
    "stackpile.dev/tool/snowflake-cost", "stackpile.dev/blog/…"]);
  const texts = [];
  for (const m of seg.matchAll(/>([^<]+)</g)) {
    const txt = m[1].replace(/&amp;/g, "&").replace(/&ldquo;/g, "“").replace(/&rdquo;/g, "”").replace(/&nbsp;/g, " ")
      .trim();
    if (txt.length >= 2 && /[A-Za-z]{2,}/.test(txt) && !skip.has(txt) &&
        !texts.includes(txt)) texts.push(txt);
  }
  assert(texts.length > 60, "sponsors page text count " + texts.length);
  for (const code of LANGS) for (const s of texts) hit(s, code);
  for (const code of LANGS)
    for (const s of ["1 · Pick a slot", "2 · Term and start date",
      "3 · Your card", "4 · Who is booking", "Check availability",
      "Online checkout not open yet", "Book by email — pre-filled",
      "Availability is confirmed by email.", "Home strip", "Home tile",
      "Tool strip", "Guides & categories card", "Your brand here",
      "Please tick the box confirming manual approval and the fixed term."])
      hit(s, code);
  const sp = fs.readFileSync("assets/js/sponsors.js", "utf8");
  assert(sp.includes("checkoutEnabled:false"), "checkout stays disabled");
  for (const price of ["price30:79", "price30:49", "price30:99", "price30:59"])
    assert(sp.includes(price), "price unchanged " + price);
});

await t("templates: dynamic runner/sponsor strings translate, vars intact", () => {
  for (const code of LANGS) {
    for (const s of ["STEP 2 OF 4 · Clean rows",
      "1-CLICK PIPELINE · 4 STEPS · ON-DEVICE",
      "Done — 4 steps, file carried through each one.",
      "▶ Run with these 2 files", "⬇ Download sample-sales-report.pdf",
      "2 page(s) ready — add more, retake, reorder, then run.",
      "Sponsor slots: 0 of 10 taken · 10 left · indicative, confirmed by email",
      "0 of 2 taken · 2 available.",
      "30 days — $79", "Book this slot — $79",
      "Home strip · 30 days · $79 · from 15 Dec 2026",
      "Show more (4)"]) {
      const out = hit(s, code);
      for (const v of s.match(/\d+|\$[\d,]+/g) || [])
        assert(out.includes(v), code + " template lost var " + v + " in " + out);
    }
  }
  const src = fs.readFileSync("assets/js/page-translate.js", "utf8");
  assert(!src.includes("translateStatus"), "no status pill reintroduced");
});

console.log(passed + " passed");
