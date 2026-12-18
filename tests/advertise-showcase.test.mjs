import fs from "node:fs";
import assert from "node:assert";
const js = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
const sponsors = fs.readFileSync(new URL("../assets/js/sponsors.js", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../assets/css/shell.css", import.meta.url), "utf8");
const a = js.indexOf("sponsors:{title:"), b = js.indexOf("\nabout:{title:", a);
assert(a > 0 && b > a, "sponsors page body found");
const page = js.slice(a, b);
const order = ["spx-lede", "Where your brand appears", "Availability &amp; booking", 'id="spBookRoot"', "<h3>Policies</h3>", "<h3>Sponsor questions</h3>"];
let last = -1;
for (const h of order) { const i = page.indexOf(h); assert(i > last, "flow order: " + h); last = i; }
for (const p of ["$79 / 30 days","$199 / 90 days","$49 / 30 days","$119 / 90 days","$99 / 30 days","$249 / 90 days","$59 / 30 days","$149 / 90 days"])
  assert(page.split(p).length - 1 === 1, "price once: " + p);
for (const gone of ["slot-grid", "How booking works", "The rules in full", "Prefer email?", "Launch pack"])
  assert(!page.includes(gone), "removed duplicate: " + gone);
assert(page.split("Sponsor questions").length - 1 === 1, "FAQ heading once");
assert(!sponsors.includes("Sponsor questions"), "no dynamic FAQ duplicate");
assert(page.includes("Book online via Dodo hosted checkout"), "online checkout copy");
assert(!page.includes("Online checkout is not switched on yet"), "no stale checkout-disabled copy");
for (const s of ["Home strip · Sponsored","TOOL STRIP","GUIDE / CATEGORY","spx-mobile"]) assert(page.includes(s), s);
// Home strip is a tile at the front of the Sponsored row, not a banner; only the tool strip rotates.
assert(!page.includes("wide banner"), "no wide-banner claim for the home strip");
assert(!page.includes("HOME STRIP · SPONSORED"), "no banner mock for the home strip");
assert(page.split("daily rotation").length - 1 === 1, "daily rotation claimed only for the tool strip");
assert(page.split("2 units · always shown").length - 1 === 2, "home strip and guide card show every sponsor");
assert(css.includes(".spx-frames") && css.includes(".sp-faq-item"), "responsive frames + FAQ styles");
console.log("advertise-showcase: pass");
// Trim pass: rules stated once (Policies), stray dot + button wording fixed.
for (const gone of ["never auto-live. Full refund", "When does my placement go live?", "How is the placement labelled?", "hello@stackpile.dev</a>."])
  assert(!page.includes(gone), "trimmed duplicate: " + gone);
assert(page.includes("<h3>Policies</h3>") && page.includes("Manual approval."), "rules kept once in Policies");
assert(!sponsors.includes("the button below pre-fills"), "checkout note button position");
assert(sponsors.includes("the email button pre-fills"), "checkout note email button");
console.log("advertise-trim: pass");
