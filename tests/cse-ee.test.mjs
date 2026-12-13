import fs from "node:fs"; import assert from "node:assert";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const reg=read("assets/js/app-part-18.js");
const ids=[...reg.matchAll(/__lt\("(computer-science|electrical-engineering)\/([a-z0-9-]+)"/g)];
assert.equal(ids.length,20,"20 registry stubs");
for(const[,cat,id]of ids){assert.ok(fs.existsSync(new URL(`../assets/tools/${cat}/${id}.js`,import.meta.url)),id+" file");}
assert.ok(reg.includes('CATCOLORS["Computer Science"]')&&reg.includes('CATGLYPHS["Electrical Engineering"]'));
const idx=read("index.html");
assert.ok(idx.indexOf("app-part-18.js")<idx.indexOf("app-part-17.js"),"18 before 17");
assert.ok(idx.indexOf("preset-cse-ee.js")<idx.indexOf("preset-pipelines.js"),"preset before pipelines");
const pp=read("assets/js/preset-pipelines.js");
assert.ok(pp.includes("StackpilePipelinesCSEEE")&&pp.includes('"vlsm-network-plan"')&&pp.includes('"load-cable-sizing-report"'));
const sm=read("sitemap-tools.xml"); assert.ok(sm.includes("/tool/cpu-scheduling")&&sm.includes("/tool/cable-sizing"));
const rm=read("functions/route-meta.js"); assert.ok(rm.includes("/computer-science")&&rm.includes("/electrical-engineering"));
const blog=read("sitemap-blog.xml"); assert.ok(blog.includes("pipeline-vlsm-subnet-plan")&&blog.includes("cable-sizing-guide"));
console.log("cse-ee integration PASS: 20 tools, 2 categories, 2 pipelines, blog+sitemap+route-meta");
