/* Locale consistency: utility / untranslated routes stay in the visitor's
   language (no 301 to English => no heal-redirect reload loop), and the
   client keeps the /<lang>/ prefix on every navigation path. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { onRequest } from "../functions/_middleware.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const shell = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };
const env = { ASSETS: { fetch: async (req) => {
  const f = path.join(ROOT, new URL(req.url).pathname);
  return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("nf", { status: 404 });
} } };
async function get(p) {
  const res = await onRequest({
    request: new Request("https://stackpile.dev" + p, { headers: { accept: "text/html" } }),
    env, next: async () => new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
  });
  return { status: res.status, loc: res.headers.get("location"), robots: res.headers.get("x-robots-tag"), html: await res.text() };
}

for (const lang of ["ja", "ko", "de", "ar"]) {
  for (const p of ["/search", "/settings", "/recent", "/favorites",
                   "/blog/dns-deferred", "/tool/dns-deferred"]) {
    const r = await get("/" + lang + p);
    ok(r.status === 200 && !r.loc, `${lang}${p} served, not 301 (${r.status} ${r.loc})`);
    ok(r.robots === "noindex", `${lang}${p} noindex`);
    ok(r.html.includes('__SP_LOCALE="' + lang + '"'), `${lang}${p} pins locale`);
    ok(!/rel="alternate" hreflang=/.test(r.html), `${lang}${p} no hreflang cluster`);
    ok(r.html.includes('rel="canonical" href="https://stackpile.dev' + p + '"'), `${lang}${p} canonical is English`);
  }
}
/* Language is kept on links inside localized pages, including utility routes. */
let r = await get("/ja/tool/pdf-merge");
ok(/href="\/ja\/recent"/.test(r.html) && !/href="\/recent"/.test(r.html), "ja page links /recent with prefix");
ok(/href="\/ja\/favorites"/.test(r.html) && !/href="\/favorites"/.test(r.html), "ja page links /favorites with prefix");
/* Indexable localized routes unchanged. */
r = await get("/ja/tool/pdf-merge");
ok(r.status === 200 && !r.robots, "indexable ja tool unchanged");
ok(r.html.includes('hreflang="x-default"'), "indexable ja tool keeps hreflang");
r = await get("/ja/nope-nope");
ok(r.status === 404, "unknown localized path still 404");

/* The owner audit page is gone: English and every locale 404 (no loop, no stale page). */
for (const p of ["/page/audit", "/ja/page/audit", "/de/page/audit/"]) {
  const r = await get(p);
  ok(r.status === 404, p + " is 404 (" + r.status + ")");
}
ok(!fs.readFileSync(path.join(ROOT, "assets/js/app-part-13.js"), "utf8").includes("Full-Hub Audit"), "audit page body removed");

/* A missing/failed translation pack must never 301 to English (client heals back => loop). */
{
  const failEnv = { ASSETS: { fetch: async () => new Response("nf", { status: 404 }) } };
  for (const p of ["/ja/blog/aadhaar-pan", "/ko/blog/ac-phasor-power", "/de/tool/pdf-merge", "/ja/"]) {
    const res = await onRequest({
      request: new Request("https://stackpile.dev" + p, { headers: { accept: "text/html" } }),
      env: failEnv, next: async () => new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
    });
    ok(res.status === 200 && !res.headers.get("location"), p + " with failing packs stays 200 (" + res.status + ")");
  }
}

/* Home pipelines revamp. */
const pp2 = fs.readFileSync(path.join(ROOT, "assets/js/preset-pipelines.js"), "utf8");
ok(/function flowCardHtml\(/.test(pp2) && /data-spp-hchip/.test(pp2) && /function buildBtnHtml\(/.test(pp2), "flow card + filter + build button present");
ok(/\.spp-ibtn\{[^}]*width:44px;height:44px/.test(pp2) && /\.spp-frun\{[^}]*min-height:44px/.test(pp2), "flow card tap targets are 44px");
ok(/prefers-reduced-motion:reduce\)\{\.spp-fcard\{animation:none/.test(pp2), "flow card respects reduced motion");

/* Client: pipelines goto keeps the locale; boot heal has a loop guard. */
const pp = fs.readFileSync(path.join(ROOT, "assets/js/preset-pipelines.js"), "utf8");
ok(!/location\.href\s*=\s*(preset|p|hashPreset)\.goto/.test(pp), "no bare goto navigation");
ok(/function localHref\(/.test(pp), "localHref helper");
const b8 = fs.readFileSync(path.join(ROOT, "assets/js/shell-batch8.js"), "utf8");
ok(b8.includes("sp_lang_heal"), "heal loop guard present");

console.log("i18n-locale-consistency:", pass, "pass,", fail, "fail");
process.exit(fail ? 1 : 0);
