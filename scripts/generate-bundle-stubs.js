/* Generate assets/js/bundle-stubs.js: registry stubs for office/medical
   tools so their bundles (~700KB) load on first tool open, not at boot.
   Run: node scripts/generate-bundle-stubs.js */
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"..");
const OFFICE=["office-formula","office-core","office-slides","office-ui","office-sheet","office-doc","office-slides-ui","office-convert"];
const MED=["med-ri-a","med-ri-b","med-ri-c","med-ri-d"];
function capture(files){
  const TOOLS=[];
  const ctx={console,TOOLS,SELF_CONTAINED_WIDGETS:{},CATCOLORS:{},CATGLYPHS:{},CATORDER:[],SLUG2CAT:{},
    document:{currentScript:{src:"https://stackpile.dev/assets/js/x.js"},addEventListener(){},getElementById(){return null},createElement(){return{style:{},setAttribute(){}}},head:{appendChild(){}}},
    location:{href:"https://stackpile.dev/",origin:"https://stackpile.dev"},navigator:{},setTimeout,clearTimeout,URL,TextEncoder,TextDecoder};
  ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
  for(const f of files)vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/js",f+".js"),"utf8"),ctx,{filename:f});
  return TOOLS;
}
const office=capture(OFFICE);
const med=capture(OFFICE.slice(0,4).concat(MED)).filter(t=>!office.some(o=>o.id===t.id));
function stub(t,bundle){return[t.id,t.cat,t.name,t.desc||"",t.widget,bundle,t.officePreset||null];}
const stubs=office.map(t=>stub(t,"office")).concat(med.map(t=>stub(t,"med")));
const loader=`"use strict";
/* Lazy office/medical bundles. GENERATED stubs by scripts/generate-bundle-stubs.js — do not edit stub data.
   Registry/search/counts work from stubs; first read of a stub's extras
   sync-loads its bundle (same XHR+eval pattern as tool-lazy.js), which
   replaces the stub in place and installs widget handlers before
   initWidget() runs. Bundle files are runtime-cached by the SW. */
(function(){
var FILES={office:${JSON.stringify(OFFICE)},med:${JSON.stringify(OFFICE.slice(0,4).concat(MED))}};
var loaded={},loading={};
function loadFile(name){
  if(loaded[name])return;loaded[name]=true;
  var url=location.origin+"/assets/js/"+name+".js"+(window.__SPV?"?v="+window.__SPV:"");
  try{var x=new XMLHttpRequest();x.open("GET",url,false);x.send(null);
    if(!((x.status>=200&&x.status<300)||(x.status===0&&x.responseText)))throw new Error("HTTP "+x.status);
    (0,eval)(x.responseText+"\\n//# sourceURL="+url);
  }catch(e){loaded[name]=false;if(window.console)console.error("Stackpile: bundle "+name+" could not load: "+e.message);
    if(typeof toast==="function")toast("This tool needs a connection the first time it opens. Reconnect and try again.");}
}
window.__ensureBundle=function(bundle){
  if(loading[bundle])return;loading[bundle]=true;
  try{(FILES[bundle]||[]).forEach(loadFile);}finally{loading[bundle]=false;}
};
/* convert-extras uses OFFICE.* directly: proxy the entry points it needs. */
var OFFICE=window.OFFICE=window.OFFICE||{};
["load","docxToHtml","formatValue","readPptx","needJSZip","esc"].forEach(function(k){
  if(k in OFFICE)return;
  Object.defineProperty(OFFICE,k,{configurable:true,enumerable:true,
    get:function(){window.__ensureBundle("office");return OFFICE[k];},
    set:function(v){Object.defineProperty(OFFICE,k,{value:v,writable:true,configurable:true,enumerable:true});}});
});
var STUBS=${JSON.stringify(stubs)};
if(typeof TOOLS!=="undefined"){
  STUBS.forEach(function(s){
    if(typeof toolById==="function"&&toolById(s[0]))return;
    var t={id:s[0],cat:s[1],name:s[2],desc:s[3],widget:s[4],noInput:true,sample:"",officePreset:s[6],__bundle:s[5]};
    Object.defineProperty(t,"extras",{configurable:true,enumerable:true,
      get:function(){window.__ensureBundle(s[5]);
        var d=Object.getOwnPropertyDescriptor(t,"extras");
        return d&&d.get?"":t.extras;},
      set:function(v){Object.defineProperty(t,"extras",{value:v,writable:true,configurable:true,enumerable:true});}});
    TOOLS.push(t);
    if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS[s[4]]=1;
  });
  if(typeof CATCOLORS!=="undefined")CATCOLORS.Office="#c7d2fe";
  if(typeof CATGLYPHS!=="undefined")CATGLYPHS.Office="DOC";
  if(typeof SLUG2CAT!=="undefined")SLUG2CAT.office="Office";
  /* med-ri-d reorders Medical Coding on bundle load; do it at boot too so
     deck order never shifts when the bundle arrives. */
  var first=["med-cm-lookup","med-validator","med-icd-booklet","med-my-codebook","med-code-compare","med-7th-char","med-note-reader","med-multisheet-lookup","med-denial-decoder","med-835-reader"];
  var slots=[],list=[];
  TOOLS.forEach(function(t,i){if(t.cat==="Medical Coding"){slots.push(i);list.push(t);}});
  var rank=function(t){var k=first.indexOf(t.id);return k<0?first.length:k;};
  var sorted=list.map(function(t,i){return{t:t,i:i};}).sort(function(a,b){return rank(a.t)-rank(b.t)||a.i-b.i;}).map(function(x){return x.t;});
  slots.forEach(function(idx,j){TOOLS[idx]=sorted[j];});
  /* Stubs register after the first chrome render (defer order), so category
     counts rendered before this file are short (Medical Coding showed 15,
     not 36). Re-render listings, and if the held deep-link route names a
     stub tool, apply it now that the id exists. */
  try{
    if(typeof renderToolList==="function")renderToolList();
    if(typeof renderChrome==="function")renderChrome();
    if(typeof renderDir==="function")renderDir();
    if(typeof routeNeedsApply==="function"&&routeNeedsApply()&&typeof applyRoute==="function"&&typeof readRouteRaw==="function"){
      var seg=String(readRouteRaw()).split("?")[0].split("/").filter(Boolean);
      if(seg[0]==="tool"&&seg[1]&&STUBS.some(function(s){return s[0]===seg[1];})&&!(typeof activeTool!=="undefined"&&activeTool&&activeTool.id===seg[1]))applyRoute(true);
    }
  }catch(e){}
}
})();
`;
fs.writeFileSync(path.join(ROOT,"assets/js/bundle-stubs.js"),loader);
console.log("stubs",stubs.length,"office",office.length,"med",med.length,"bytes",loader.length);
