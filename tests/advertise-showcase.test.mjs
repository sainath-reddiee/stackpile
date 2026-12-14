import fs from "node:fs";
import assert from "node:assert";
const js = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../assets/css/shell.css", import.meta.url), "utf8");
const iShow = js.indexOf("spx-show"), iBook = js.indexOf('id="spBookRoot"');
assert(iShow > 0 && iBook > iShow, "showcase above existing booking content");
for (const p of ["$79 / 30 days","$199 / 90 days","$49 / 30 days","$119 / 90 days","$99 / 30 days","$249 / 90 days","$59 / 30 days","$149 / 90 days"])
  assert(js.includes(p), "price " + p);
assert(!js.includes("Launch pack"), "no bundle");
assert(js.includes("Online checkout is not switched on yet"), "checkout disabled copy");
for (const s of ["HOME STRIP","TOOL STRIP","GUIDE / CATEGORY","spx-mobile"]) assert(js.includes(s), s);
assert(css.includes(".spx-frames") && css.includes("@media(max-width:860px)"), "responsive frames");
console.log("advertise-showcase: pass");
