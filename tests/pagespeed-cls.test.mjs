import assert from "node:assert";
import fs from "node:fs";
const index = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert(!index.includes("fonts.googleapis.com"), "no Google Fonts chain");
assert(!index.includes('rel="preconnect"'), "no preconnects needed (self-hosted)");
assert(index.includes('rel="preload" as="font" type="font/woff2" href="/assets/fonts/inter-latin.woff2"'));
assert(index.includes('rel="preload" as="font" type="font/woff2" href="/assets/fonts/nunito-latin.woff2"'));
assert((index.match(/font-display:optional/g) || []).length >= 4, "optional display kills swap CLS");
assert(index.includes("size-adjust:"), "metric-matched fallbacks");
assert(index.includes('<div class="rail-tip" role="tooltip" aria-label="Sidebar tooltip"'), "static rail-tip with name");
assert((index.match(/\.min\.js\?v=/g) || []).length >= 32, "boot+idle minified");
assert(index.includes("requestIdleCallback(load,{timeout:10000})"), "idle bundles out of TBT window");
const css = fs.readFileSync(new URL("../assets/css/shell.css", import.meta.url), "utf8");
assert(css.includes(".sp-foot .fx-pill{min-height:48px"), "fx-pill 48px");
assert(css.includes(".sp-foot .fx-a{display:inline-flex;align-items:center;min-height:48px"), "fx-a 48px");
assert(css.includes(".sp-foot summary{min-height:48px"), "credits summary 48px");
for (const f of ["inter-latin", "nunito-latin", "plexmono-400", "plexmono-600"]) {
  const fn = fs.readFileSync(new URL(`../functions/assets/fonts/${f}.woff2.js`, import.meta.url), "utf8");
  assert(fn.includes('Content-Type": "font/woff2"'), f + " serves woff2");
}
for (const name of ["app-part-10", "app-02", "rail"]) {
  const map = JSON.parse(fs.readFileSync(new URL(`../assets/js/${name}.min.js.map`, import.meta.url), "utf8"));
  assert(map.version === 3 && map.sourcesContent?.length, name + " real source map");
}
console.log("pagespeed-cls PASS");
