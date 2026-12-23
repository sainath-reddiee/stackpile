/* PageSpeed fixes — INTERIM GUARD (owner decision 23 Dec 2026
   23:11 IST): guard the current known-good contract; do NOT reland
   the reverted 12-Dec perf batch (async CSS / font swap / JS
   minification) piecemeal. Sync XHR in the six named lazy loaders
   is accepted with this scope guard: a seventh sync-XHR file fails.
   RELAND TICKET: async loaders / minification only as a deliberate
   batch with on-screen verification + revert point; rewrite this
   guard in the same commit when that lands. */
import fs from "fs";import assert from "assert";
const R=new URL("../",import.meta.url).pathname;
const read=p=>fs.readFileSync(R+p,"utf8");
/* 1. Sync-XHR scope guard: exactly these six lazy loaders may use
   synchronous XMLHttpRequest (callers need the loaded code in place,
   synchronously). Any other first-party JS file using XMLHttpRequest
   at all — or a seventh loader — fails this test. */
const SYNC_XHR_LOADERS=[
  "app-part-13.js",   /* articles-intent lazy load */
  "bundle-stubs.js",  /* bundle stub fill */
  "docs-lazy.js",     /* tool docs lazy load */
  "p2p-core.js",      /* qrcode-generator vendor load */
  "tool-lazy.js",     /* split-tool stub fill */
  "vendor-lazy.js",   /* vendor engine load */
];
const xhrFiles=fs.readdirSync(R+"assets/js")
  .filter(f=>f.endsWith(".js")&&!f.endsWith(".min.js"))
  .filter(f=>/new XMLHttpRequest\(\)/.test(read("assets/js/"+f)))
  .sort();
assert.deepEqual(xhrFiles,[...SYNC_XHR_LOADERS].sort(),
  "sync XHR confined to the six named lazy loaders, got: "+xhrFiles.join(","));
for(const f of SYNC_XHR_LOADERS){
  const src=read("assets/js/"+f);
  assert(/\.open\("GET",[^;]{0,200}?,\s*false\)/.test(src),f+" opens synchronously (accepted scope)");
  assert.equal((src.match(/new XMLHttpRequest\(\)/g)||[]).length,1,f+" has exactly one XHR site");
}
/* 2. Source maps for large js (unminified known-good contract). */
for(const f of ["app-part-13.js","app-part-10.js","app-02.js"]){
  assert(read("assets/js/"+f).includes("sourceMappingURL="+f+".map"),f);
  const m=JSON.parse(read("assets/js/"+f+".map"));assert.equal(m.version,3);assert(m.mappings.length>100);}
/* 3. Charset early in HTML + charset header owned by middleware
   (_headers cannot set Content-Type per content type). */
assert(read("index.html").slice(0,1024).includes('<meta charset="utf-8"'));
const mw=read("functions/_middleware.js");
assert(mw.includes('headers.set("content-type", "text/html; charset=utf-8")'),"middleware sets HTML charset");
assert((mw.match(/ensureHtmlCharset\(headers\)/g)||[]).length>=2,"charset applied on rewritten + fail-open HTML");
/* 4. spp-go contrast: teal, not the pink accent (~3.3:1). */
const pp=read("assets/js/preset-pipelines.js");
assert(pp.includes(".spp-card .spp-go{")&&pp.includes("color:var(--teal,#0e7a5f)"),"spp-go teal");
assert(!/\.spp-go\{[^}]*var\(--accent/.test(pp),"spp-go not accent pink");
/* 5. Heading order: hero h1 then dropTitle h2, no h1->h3 skip. */
const h=read("index.html");
assert(h.indexOf("<h1")<h.indexOf('data-i18n="dropTitle"'));
assert(h.includes('<h2 data-i18n="dropTitle"'),"dropTitle is h2");
assert(!h.includes('<h3 data-i18n="dropTitle"'),"dropTitle h3 skip gone");
/* 6. Main landmark with its id. */
assert(h.includes('<main class="main" id="main" tabindex="-1">')&&h.includes("</main>"),"main landmark id=main");
console.log("pagespeed-fixes PASS (interim guard)");
