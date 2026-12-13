import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const preset = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");
function load(){
  const ctx={console,setTimeout,clearTimeout}; ctx.self=ctx;ctx.window=ctx;ctx.globalThis=ctx;
  vm.createContext(ctx);
  for(const f of ["preset-wave1.js","preset-wave2.js","preset-wave3.js","preset-pipelines.js"])
    vm.runInContext(fs.readFileSync(new URL("../assets/js/"+f,import.meta.url),"utf8"),ctx);
  return ctx.StackpilePipelines;
}
test("saas: 24 presets all have category/icon/io/time meta",()=>{
  const api=load(); assert.equal(api.PRESETS.length,24);
  for(const p of api.PRESETS){ const m=api.sppMeta(p);
    assert.ok(api.SPP_CATS.includes(m.cat),p.id+" cat "+m.cat);
    assert.ok(m.icon&&m.input&&m.output&&m.time,p.id+" meta");
    const html=api.cardHtml(p);
    assert.ok(html.includes('data-spp-run="'+p.id+'"'));
    assert.ok(html.includes("spp-icon")&&html.includes("spp-io")&&html.includes("spp-run"));
    if(p.blog) assert.ok(html.includes("/blog/"+p.blog));
  }
  const cats=new Set(api.PRESETS.map(p=>api.sppMeta(p).cat));
  for(const c of ["PDF","Image","Data","Business","Career","Dev"]) assert.ok(cats.has(c),c);
});
test("saas page: hero stats search chips featured faq cta",()=>{
  for(const k of ["spp-hero","Whole workflows. One tap.","data-spp-search","data-spp-chip","data-spp-featured","spp-faq","Open Workflow Builder","Free forever","100% on-device","applyFilter"])
    assert.ok(preset.includes(k),k);
});
