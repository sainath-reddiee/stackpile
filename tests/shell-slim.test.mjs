// Shell-slimming regressions (12 Dec 2026): payload budgets + lazy loaders.
//
// Budgets re-baselined 23 Dec 2026 (owner-approved, modest headroom).
// The Dec-12 budgets predated the DE Studio, the 44 ported blog tools,
// preset waves and the 16-locale depth work, all of which legitimately
// grew the shell; the old numbers had stopped guarding anything because
// they failed unconditionally. Each new budget is ~5% above the measured
// 23 Dec actual, so further growth beyond that still fails here:
//   metric          old budget    actual 23 Dec    new budget
//   index.html        <160,000        492,312     <512 KiB (524,288)
//   boot scripts         <=45             65            <=68
//   boot JS raw    <5,600,000      6,204,283     <6,500,000
//   precache       <6 MiB          6,975,037     <7 MiB (7,340,032)
// Re-baselining is not slimming: no async-CSS/font/minify tricks were
// used to meet these (12 Dec incident rule). If a future change needs
// more room, raise the budget deliberately in the same commit and say
// why, with the new actual measured — never just bump to green.
import fs from "fs";
import assert from "assert";
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const size = (p) => fs.statSync(new URL("../" + p, import.meta.url)).size;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const index = read("index.html");
ok(size("index.html") < 512 * 1024, "index.html slim: " + size("index.html"));
ok(!index.includes("data:application/javascript;base64"), "no data-URI scripts in shell");
ok(!index.includes("cdn.jsdelivr.net"), "no sync CDN tags in shell");
ok(!index.includes("/assets/js/docs/"), "docs chunks not boot-loaded");
for (const id of ["headCats", "quickGrid", "studioGrid", "mostUsed", "pileDeck"]) {
  ok(index.includes('id="' + id + '"'), "slot present: " + id);
}
// Common tasks section was removed at owner direction (12 Dec 2026);
// guard that the slot does not silently come back.
ok(!index.includes('id="commonTasks"'), "commonTasks slot stays removed");
ok(index.includes('id="homeFaq"'), "home FAQ stays baked (schema source)");
ok(index.includes("/assets/css/shell.css"), "shell CSS external");
ok(index.includes("/assets/js/boot-registry.js"), "boot registry external");
ok(index.includes("/assets/js/vendor-lazy.js"), "vendor lazy loader");
ok(index.includes("/assets/js/docs-lazy.js"), "docs lazy loader");
ok(index.includes("/assets/js/cdn-lazy.js"), "CDN lazy loader");

// Boot script budget
const srcs = [...index.matchAll(/<script[^>]*src="([^"]{1,200})"/g)].map(m => m[1]).filter(s => !s.startsWith("http"));
const boot = srcs.reduce((a, s) => a + size(s.split("?")[0].replace(/^\//, "")), 0);
ok(srcs.length <= 68, "boot script count: " + srcs.length);
ok(boot < 6500000, "boot JS raw budget: " + boot);

// Precache budget
const pm = JSON.parse(read("assets/precache-manifest.json"));
ok(pm.totalBytes < 7 * 1024 * 1024, "precache budget: " + pm.totalBytes);
ok(!pm.entries.some(e => e.url.includes("/docs/")), "docs not precached");
ok(!pm.entries.some(e => e.url.includes("pdf-lib") || e.url.includes("pdf.min")), "vendor libs not precached");

// Duplicated worker gone: exactly one vendored copy, no base64 worker in boot
for (const f of ["assets/js/app-02.js", "assets/js/app-part-10.js", "assets/js/app-part-11.js", "assets/js/app-part-12.js"]) {
  ok(!read(f).includes("data:application/javascript;base64"), f + " has no embedded engine");
}
ok(size("assets/vendor/pdf.worker.min.js") > 1000000, "vendored pdf worker present");
ok(read("assets/js/app-part-12.js").includes("/assets/vendor/pdf.worker.min.js"), "workerSrc points at vendored file");

// Docs map covers every documented tool
const map = read("assets/js/docs-lazy-map.js");
ok(map.includes("window.DOCS_CHUNK=") && map.includes("window.DOCS_MINI="), "docs map + mini-index present");

// Immutable caching for versioned assets, prerender stays revalidate
const headers = read("_headers");
ok(headers.includes("/assets/js/*") && headers.includes("immutable"), "immutable asset headers");
ok(headers.includes("/assets/prerender/*") && headers.includes("must-revalidate"), "prerender revalidates");

console.log("shell-slim: " + n + " assertions passed");
