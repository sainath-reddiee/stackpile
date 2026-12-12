/* Minify boot + idle JS with real source maps (sources embedded).
   Originals stay the source of truth; index.html loads *.min.js.
   Usage: npm i -D terser && node scripts/minify-js.js
   After running, re-stamp the ?v= hashes in index.html and sw.js
   PRECACHE/BUILD (scripts/stamp-assets.js) before pushing. */
const fs = require("fs");
const path = require("path");
const { minify } = require("terser");
const FILES = ("vendor-lazy cdn-lazy tool-lazy boot-registry app-part-10 " +
  "app-part-11 app-part-13 app-part-14 app-part-15 app-part-16 app-part-17 " +
  "app-02 lang-extra bundle-stubs sponsors docs-lazy search-engine " +
  "recent-files shell-extras support rail shell-batch8 shell-b9 " +
  "preset-pipelines pwa app-part-12 studios-pro pdf-extras convert-extras " +
  "bergamot page-translate tool-docs").split(" ");
(async () => {
  const dir = path.join(__dirname, "..", "assets", "js");
  for (const name of FILES) {
    const src = fs.readFileSync(path.join(dir, name + ".js"), "utf8");
    // No toplevel mangling: these are classic scripts sharing globals.
    const out = await minify({ [name + ".js"]: src }, {
      compress: true, mangle: true,
      sourceMap: { filename: name + ".min.js", url: name + ".min.js.map", includeSources: true },
    });
    fs.writeFileSync(path.join(dir, name + ".min.js"), out.code);
    fs.writeFileSync(path.join(dir, name + ".min.js.map"), out.map);
    console.log(name, src.length, "->", out.code.length);
  }
})();
