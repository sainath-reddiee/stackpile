// Search Console "Page with redirect" regression (14 Dec 2026): the six
// canonical blog URLs Google listed must serve 200 self-canonical; only
// their trailing-slash variants 301 to the canonical. Also guards the
// whole sitemap: every loc is a known route in canonical (no-slash) form,
// so no sitemap URL can land in the redirect bucket.
import fs from "fs";
import assert from "assert";
import { onRequest } from "../functions/_middleware.js";
import META from "../functions/route-meta.js";

const shell = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let n = 0;
const ok = (c, msg) => { assert(c, msg); n++; };

async function fetchRoute(url) {
  return onRequest({
    request: new Request(url, { headers: { accept: "text/html" } }),
    env: {},
    next: async () =>
      new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
  });
}

const slugs = [
  "med-booklet-print",
  "skill-feature-store-and-ml-data-pipelines",
  "oc-html-docx",
  "sql-lineage",
  "oc-pptx-md",
  "oc-md-docx",
];
for (const slug of slugs) {
  const canonical = "https://stackpile.dev/blog/" + slug;
  const r = await fetchRoute(canonical);
  ok(r.status === 200, canonical + " serves 200, got " + r.status);
  ok(!r.headers.get("location"), canonical + " has no redirect");
  const body = await r.text();
  ok(
    body.includes('<link rel="canonical" href="' + canonical + '" />'),
    slug + " self-canonical"
  );
  const slash = await fetchRoute(canonical + "/");
  ok(slash.status === 301, canonical + "/ 301s, got " + slash.status);
  ok(
    slash.headers.get("location") === "/blog/" + slug,
    slug + " slash variant redirects to canonical"
  );
}

// Whole-sitemap guard: canonical form only, every loc a known route.
for (const f of ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]) {
  const x = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
  const locs = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  ok(locs.length > 0, f + " has locs");
  for (const loc of locs) {
    const u = new URL(loc);
    ok(u.origin === "https://stackpile.dev", f + " apex origin: " + loc);
    ok(
      u.pathname === "/" || !u.pathname.endsWith("/"),
      f + " no trailing slash: " + loc
    );
    ok(
      Object.prototype.hasOwnProperty.call(META.routes, u.pathname),
      f + " loc is a known route: " + loc
    );
  }
}
console.log("blog-canonical-redirect:", n, "assertions passed");
