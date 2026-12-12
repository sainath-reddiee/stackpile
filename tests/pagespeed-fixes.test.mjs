import fs from "fs";import assert from "assert";
const R=new URL("../",import.meta.url).pathname;
const read=p=>fs.readFileSync(R+p,"utf8");
// 1 no sync XHR anywhere in first-party js
for(const f of fs.readdirSync(R+"assets/js").filter(f=>f.endsWith(".js")))
  assert(!/XMLHttpRequest/.test(read("assets/js/"+f)),"sync XHR in "+f);
// async loaders dispatch + reselect listener
assert(read("assets/js/tool-lazy.js").includes("sp:lazy-loaded"));
assert(read("assets/js/app-part-10.js").includes('addEventListener("sp:lazy-loaded"'));
assert(read("assets/js/vendor-lazy.js").includes("__ensureVendor"));
// 2 source maps for large js
for(const f of ["app-part-13.js","app-part-10.js","app-02.js"]){
  assert(read("assets/js/"+f).includes("sourceMappingURL="+f+".map"),f);
  const m=JSON.parse(read("assets/js/"+f+".map"));assert.equal(m.version,3);assert(m.mappings.length>100);}
// 3 charset early + header
assert(read("index.html").slice(0,1024).includes('<meta charset="utf-8"'));
assert(read("_headers").includes("text/html; charset=utf-8"));
// 4 contrast spp-go dark
assert(read("assets/js/preset-pipelines.js").includes(".spp-go")&&read("assets/js/preset-pipelines.js").includes("#0a5c48"));
// 5 heading order + 6 main landmark
const h=read("index.html");
assert(h.indexOf("<h1")<h.indexOf('data-i18n="dropTitle"'));
assert(h.includes('<h2 data-i18n="dropTitle"'));
assert(h.includes('<main class="main" id="top">')&&h.includes("</main>"));
console.log("pagespeed-fixes PASS");
