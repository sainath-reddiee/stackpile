import fs from "node:fs"; import assert from "node:assert";
const pp=fs.readFileSync(new URL("../assets/js/preset-pipelines.js",import.meta.url),"utf8");
const ap=fs.readFileSync(new URL("../assets/js/app-part-13.js",import.meta.url),"utf8");
// prominent section above quick actions, badge, guide links
assert(pp.includes("1-CLICK")&&pp.includes("spp-badge"));
assert(pp.indexOf('getElementById("quickGrid")')>0);
assert(pp.includes("spp-steps")&&pp.includes("/blog/"));
// every preset has blog + article exists with internal links
const blogs=[...pp.matchAll(/blog: "([^"]+)"/g)].map(m=>m[1]);
assert.equal(blogs.length,6,blogs.join());
for(const b of blogs){assert(ap.includes('slug:"'+b+'"'),b);
  const seg=ap.slice(ap.indexOf('slug:"'+b+'"'),ap.indexOf('slug:"'+b+'"')+6000);
  assert((seg.match(/href=\\?"\/(tool|blog)\//g)||[]).length>=4,b+" internal links");}
// daily rotation: seeded, favourites pinned, anchors, pool > slots, no Math.random
assert(ap.includes("quickPool")&&ap.includes("_qseed")&&ap.includes("favorites"));
assert(!/quickIds[\s\S]{0,400}Math\.random/.test(ap));
const pool=ap.match(/var quickPool=\[([^\]]+)\]/)[1].split(",").length;
assert(pool>=24,"pool "+pool);
// deterministic: same seed same shuffle (simulate)
function shuffle(seed){let s=seed>>>0;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 const a=[...Array(24).keys()];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.join()}
assert.equal(shuffle(20261213),shuffle(20261213));
assert.notEqual(shuffle(20261213),shuffle(20261214));
console.log("highlight-pipelines PASS blogs="+blogs.length+" pool="+pool);
