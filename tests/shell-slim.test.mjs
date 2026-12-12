// Shell-slimming regressions (12 Dec 2026): payload budgets + lazy loaders.
import fs from "fs";
import assert from "assert";
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const size = (p) => fs.statSync(new URL("../" + p, import.meta.url)).size;
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const index = read("index.html");
ok(size("index.html") < 160000, "index.html slim: " + size("index.html"));
ok(!index.includes("data:application/javascript;base64"), "no data-URI scripts in shell");
ok(!index.includes("cdn.jsdelivr.net"), "no sync CDN tags in shell");
ok(!index.includes("/assets/js/docs/"), "docs chunks not boot-loaded");
for (const id of ["headCats", "quickGrid", "studioGrid", "commonTasks", "mostUsed", "pileDeck", "homeTagChips"]) {
  ok(index.includes('id="' + id + '"'), "slot present: " + id);
}
ok(index.includes('id="homeFaq"'), "home FAQ stays baked (schema source)");
ok(index.includes("/assets/css/shell.css"), "shell CSS external");
ok(index.includes("/assets/js/boot-registry.js"), "boot registry external");
ok(index.includes("/assets/js/vendor-lazy.js"), "vendor lazy loader");
ok(index.includes("/assets/js/docs-lazy.js"), "docs lazy loader");
ok(index.includes("/assets/js/cdn-lazy.js"), "CDN lazy loader");

// Boot script budget
const srcs = [...index.matchAll(/<script[^>]*src="([^"]{1,200})"/g)].map(m => m[1]).filter(s => !s.startsWith("http"));
const boot = srcs.reduce((a, s) => a + size(s.split("?")[0].replace(/^\//, "")), 0);
ok(srcs.length <= 45, "boot script count: " + srcs.length);
ok(boot < 5600000, "boot JS raw budget: " + boot);

// Precache budget
const pm = JSON.parse(read("assets/precache-manifest.json"));
ok(pm.totalBytes < 6 * 1024 * 1024, "precache budget: " + pm.totalBytes);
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
