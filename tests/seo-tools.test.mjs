// SEO per-tool regressions (15 Dec 2026): search-intent titles,
// complete descriptions, schema enrichment, related recommendations.
// Guards the generator formulas in scripts/generate-route-meta.js and
// their client mirror in app-part-13.js against silent regression.
import fs from "fs";
import assert from "assert";
let n = 0; const ok = (c, msg) => { assert(c, msg); n++; };

const meta = JSON.parse(
  fs.readFileSync(new URL("../functions/route-meta.js", import.meta.url), "utf8")
    .replace(/^export default /, "").replace(/;\s*$/, ""));
const R = meta.routes;
const tools = Object.entries(R).filter(([, r]) => r.k === "tool" && !r.x);
const articles = Object.entries(R).filter(([, r]) => r.k === "article" && !r.x);
const cats = Object.entries(R).filter(([, r]) => r.k === "category");

ok(tools.length >= 1100, "tool routes " + tools.length);
// Every tool carries free intent in title or description; most in title.
ok(tools.every(([, r]) => /free/i.test(r.t + " " + r.d)), "every tool title/desc mentions free");
ok(tools.filter(([, r]) => r.t.includes("Online Free")).length >= 900, "intent titles >=900");
// Titles fit SERP budget except a handful of genuinely long names.
ok(tools.filter(([, r]) => r.t.length > 60).length <= 5, "tool titles >60 rare");
// No fragment descriptions anywhere indexable.
for (const [p, r] of Object.entries(R)) {
  if (r.x) continue;
  ok(r.d.length >= 60, p + " desc too short: " + r.d);
  ok(/[.!?…]$/.test(r.d), p + " desc ends mid-fragment: " + r.d);
  ok(r.d.length <= 155, p + " desc over 155: " + r.d.length);
}
// Descriptions are unique per surface (no boilerplate collapse).
for (const [label, arr] of [["tool", tools], ["article", articles], ["category", cats]]) {
  ok(new Set(arr.map(([, r]) => r.d)).size === arr.length, label + " descriptions unique");
}
// Categories: count-led desc + ItemList source data.
for (const [p, r] of cats) {
  ok(/^\d+ free /.test(r.d), p + " category desc count-led: " + r.d);
  ok(Array.isArray(r.top) && r.top.length >= 4, p + " category top tools for ItemList");
}
// Suite pages keep their authored descriptions (quoted-key extraction).
ok(R["/page/suite-data-engineering"].d.includes("Snowflake"), "suite desc authored");
ok(R["/page/pipelines"].d.includes("52"), "pipelines desc current count");
// Guide titles keep how-to intent where it fits.
ok(articles.filter(([, r]) => /how to use it/i.test(r.t)).length >= 700, "how-to guide titles");
// Client mirror present and stale pipeline counts gone.
const part13 = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
ok(part13.includes("function seoToolTitle") && part13.includes("function seoDesc"), "client seo mirror");
ok(!part13.includes("33 one-click pipelines"), "no stale 33 pipelines");
const gen = fs.readFileSync(new URL("../scripts/generate-route-meta.js", import.meta.url), "utf8");
ok(gen.includes("function seoToolTitle") && gen.includes("function seoDesc"), "generator seo formulas");
// Middleware schema enrichment.
const mw = fs.readFileSync(new URL("../functions/_middleware.js", import.meta.url), "utf8");
ok(mw.includes("isAccessibleForFree") && mw.includes("browserRequirements"), "software schema enriched");
ok(mw.includes('"@type": "ItemList"'), "category ItemList schema");
// Prerender: FAQ schema coverage + related strip on every tool.
let faqRoutes = 0, toolRoutes = 0, relatedOk = 0;
const dir = new URL("../assets/prerender/", import.meta.url);
for (const f of fs.readdirSync(dir)) {
  if (!f.startsWith("chunk")) continue;
  const c = JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
  for (const [p, rec] of Object.entries(c.routes)) {
    if (rec.f) faqRoutes++;
    if (p.startsWith("/tool/")) {
      toolRoutes++;
      if (((rec.s.howTo || "").match(/td-rel-card/g) || []).length >= 6) relatedOk++;
    }
  }
}
ok(faqRoutes >= 1000, "faq schema routes " + faqRoutes);
ok(toolRoutes >= 1100 && relatedOk === toolRoutes, "related strip on every tool " + relatedOk + "/" + toolRoutes);
// Sitemap totals match route-meta indexable count.
let sm = 0;
for (const f of ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]) {
  sm += (fs.readFileSync(new URL("../" + f, import.meta.url), "utf8").match(/<url>/g) || []).length;
}
ok(sm === Object.values(R).filter((r) => !r.x).length, "sitemap == indexable routes " + sm);
console.log("seo-tools:", n, "assertions passed");
