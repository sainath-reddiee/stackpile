import fs from "fs";import path from "path";import vm from "vm";import assert from "assert";
const ROOT=path.join(process.cwd());
const index=fs.readFileSync(path.join(ROOT,"index.html"),"utf8");
for(const n of["office-formula","office-core","office-slides","office-ui","office-sheet","office-doc","office-slides-ui","office-convert","med-ri-a","med-ri-b","med-ri-c","med-ri-d","docs-lazy-map"])
  assert(!index.includes(`src="/assets/js/${n}.js`),n+" still in boot index");
assert(index.includes("bundle-stubs.js"),"stubs in boot");
const TOOLS=[];const fetched=[];
const ctx={console,TOOLS,SELF_CONTAINED_WIDGETS:{},CATCOLORS:{},CATGLYPHS:{},CATORDER:["Office","Medical Coding"],SLUG2CAT:{},
 document:{currentScript:{src:"https://stackpile.dev/assets/js/bundle-stubs.js"},addEventListener(){},getElementById(){return null},createElement(){return{style:{},setAttribute(){}}},head:{appendChild(){}}},
 location:{href:"https://stackpile.dev/tool/doc-studio",origin:"https://stackpile.dev"},navigator:{},setTimeout,clearTimeout,URL,TextEncoder,TextDecoder};
ctx.window=ctx;ctx.globalThis=ctx;
ctx.toolById=id=>TOOLS.find(t=>t.id===id);
ctx.XMLHttpRequest=class{open(m,url){this.url=url}send(){const rel=new URL(this.url).pathname.slice(1);fetched.push(rel);this.responseText=fs.readFileSync(path.join(ROOT,rel),"utf8");this.status=200;}};
vm.createContext(ctx);
const run=f=>vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/js",f),"utf8"),ctx,{filename:f});
run("bundle-stubs.js");
assert.equal(TOOLS.length,62,"stub count");
assert.equal(fetched.length,0,"no bundle fetched at boot");
assert(TOOLS.some(t=>t.cat==="Office")&&TOOLS.some(t=>t.cat==="Medical Coding"),"categories present");
// every affected tool opens: extras read loads bundle, stub replaced, handler root present
for(const t of [...TOOLS]){
  const ex=t.extras;
  assert(ex&&ex.includes(t.widget+"Root"),t.id+" extras root");
  assert(!t.__bundle,t.id+" stub replaced");
}
assert(fetched.includes("assets/js/office-ui.js")&&fetched.includes("assets/js/med-ri-d.js"),"bundles fetched on open");
assert.equal(typeof ctx.OFFICE.load,"function","OFFICE proxy resolved");
// docs map lazy
run("docs-lazy.js");
const before=fetched.length;
assert(ctx.__docsMini("regex"),"docs mini resolves");
assert(fetched.slice(before).some(f=>f.includes("docs-lazy-map")),"map fetched on first docs use");
assert(ctx.__docsFor("regex"),"full docs resolve");
// boot byte saving
const boot=[...index.matchAll(/src="\/assets\/js\/([^"?]+)/g)].map(m=>m[1]);
const bytes=boot.reduce((s,f)=>s+fs.statSync(path.join(ROOT,"assets/js",f)).size,0);
console.log("lazy-bundles PASS stubs=62 bootScripts="+boot.length+" bootJSBytes="+bytes+" fetched="+fetched.length);
