import assert from "node:assert";
import fs from "node:fs";
const src = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
const idx = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// sponsor pricing + terms everywhere relevant
for (const p of ["$79", "$199", "$49", "$119", "$99", "$249", "$59", "$149"]) ok(src.includes(p), p);
for (const t of ["no auto-renewal", "Merchant of Record", "Dodo Payments", "refunded in full",
  "Governing law", "laws of India", "under 18", "Sponsor content rules",
  "Fetching AI model lists", "session-only unless you tick Remember",
  "hello@stackpile.dev", "contact@stackpile.dev", "Cloudflare Email Routing",
  "PayPal", "Buy Me a Coffee", "Gumroad", "original payment method",
  "Last updated 12 December 2026"]) ok(src.includes(t), t);
// no internal paths / repos in policy copy
ok(!/github\.com\/sainath|assets\/vendor\/README|stackpile-current/.test(src.split("terms:{")[1].split("audit:{")[0]), "no internal refs");
// footer cross-links
for (const p of ["terms", "privacy", "refunds", "cookies", "sponsors", "coffee"])
  ok(idx.includes(`href="/page/${p}"`), "footer " + p);
console.log(`policies ${n}/${n}`);
