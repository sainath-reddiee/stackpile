/* Stackpile lazy tool runtime.
   Every split tool lives in assets/tools/<category>/<id>.js. The page keeps a
   small stub for it (id, cat, name, desc) so search, lists and counts work at
   once. The first time anything reads another field (run, extras, sample,
   special, widget ...) the stub fetches its file and fills itself in, in
   place, so object identity and TOOLS order never change. Loading is
   synchronous on purpose: callers need no changes.
   Needs http(s) hosting (same-origin XMLHttpRequest). */
(function(){
"use strict";
var BASE=(function(){
  var s=document.currentScript&&document.currentScript.src;
  try{return new URL("../tools/",s||location.href).href;}catch(e){return "assets/tools/";}
})();
/* Build stamp (window.__SPV, written by scripts/stamp-assets.js): busts the
   browser cache for lazily loaded tool files after a deploy. Without it a
   returning visitor could run a stale tool file while the boot scripts are
   already new. Absent on file:// or an unstamped copy — then plain URLs. */
var SPV=(function(){try{return window.__SPV||"";}catch(e){return "";}})();
function lazyUrl(path){return BASE+path+".js"+(SPV?"?v="+SPV:"");}
var LAZY=Object.create(null),PENDING=Object.create(null);

function fetchSync(url){
  var x=new XMLHttpRequest();
  x.open("GET",url,false);
  x.send(null);
  if(!((x.status>=200&&x.status<300)||(x.status===0&&x.responseText)))throw new Error("HTTP "+x.status+" for "+url);
  return x.responseText;
}
function execute(code,url){
  /* Indirect eval runs the file in the global scope, synchronously, in every
     engine (a script element injected during page load is not always run at once). */
  (0,eval)(code+"\n//# sourceURL="+url);
}
function apply(e,full){
  var t=e.stub,k;
  for(k in full){
    if(!Object.prototype.hasOwnProperty.call(full,k))continue;
    /* A plain data property already on the stub (id, cat, name, desc, or a
       field another script patched first) keeps its current value. */
    var cur=Object.getOwnPropertyDescriptor(t,k);
    if(cur&&!cur.get&&!cur.set)continue;
    Object.defineProperty(t,k,{value:full[k],writable:true,enumerable:true,configurable:true});
  }
  e.keys.forEach(function(key){
    var d=Object.getOwnPropertyDescriptor(t,key);
    if(d&&d.get&&!(key in full))delete t[key];
  });
  e.loaded=true;
}

/* Tell the person plainly when a tool file cannot be fetched, instead of leaving a tool with no Run button. */
var lazyShown=0;
function lazyFail(id,err){
  var now=Date.now();if(now-lazyShown<8000)return;lazyShown=now;
  var local=location.protocol==="file:";
  var msg=local?"This tool could not load because the page was opened as a file. Serve the folder over http (for example run: npx serve, or use the hosted site) and reload.":(navigator.onLine===false?"This tool has not been downloaded to this device yet, so it needs a connection the first time. Reconnect, open it once, and it will be kept for offline use.":"This tool file could not be downloaded ("+id+"). Check your connection and reload the page.");
  function show(){
    var el=document.getElementById("lazyFailBar");
    if(!el){el=document.createElement("div");el.id="lazyFailBar";el.setAttribute("role","alert");el.style.cssText="position:fixed;left:12px;right:12px;bottom:76px;z-index:9999;background:#ffe3df;color:#5a1a12;border:2px solid #26190e;border-radius:12px;padding:10px 14px;font:700 14px Nunito,system-ui,sans-serif;box-shadow:3px 3px 0 #26190e";document.body.appendChild(el);}
    el.textContent=msg;el.hidden=false;setTimeout(function(){el.hidden=true;},12000);
  }
  if(document.body)show();else document.addEventListener("DOMContentLoaded",show);
}
function ensure(e){
  if(e.loaded||e.loading)return;
  e.loading=true;
  var url=lazyUrl(e.path);
  try{execute(fetchSync(url),url);}
  catch(err){if(window.console)console.error("Stackpile: could not load tool "+e.id+": "+err.message);lazyFail(e.id,err);}
  finally{e.loading=false;}
  if(!e.loaded&&window.console)console.error("Stackpile: tool file for "+e.id+" did not register.");
}
/* Called from the page: a stub standing in for a tool object. */
window.__lt=function(path,meta,keys){
  var e=LAZY[meta.id]={id:meta.id,path:path,stub:meta,keys:keys,loaded:false,loading:false};
  keys.forEach(function(k){
    if(Object.prototype.hasOwnProperty.call(meta,k))return;
    Object.defineProperty(meta,k,{
      enumerable:true,configurable:true,
      get:function(){ensure(e);var d=Object.getOwnPropertyDescriptor(meta,k);return d&&!d.get?meta[k]:undefined;},
      /* Assigning a lazy field must not download the tool: a synchronous XHR at boot is
         a deprecated-API warning (and blocks the main thread). The value is stored as a
         plain data property, which apply() keeps when the tool file loads later. */
      set:function(v){Object.defineProperty(meta,k,{value:v,writable:true,enumerable:true,configurable:true});}
    });
  });
  if(PENDING[meta.id]){var f=PENDING[meta.id];delete PENDING[meta.id];apply(e,f);}
  return meta;
};
/* Called from assets/tools/<cat>/<id>.js with the full tool object. */
window.__lazyFill=function(id,full){
  var e=LAZY[id];
  if(!e){PENDING[id]=full;return;}
  apply(e,full);
};
window.__lazyStats=function(){
  var total=0,loaded=0,id;
  for(id in LAZY){total++;if(LAZY[id].loaded)loaded++;}
  return {total:total,loaded:loaded};
};
/* Load every split tool now (tests, offline packaging). */
window.loadAllTools=function(){for(var id in LAZY)ensure(LAZY[id]);return window.__lazyStats();};
/* Warm the HTTP cache so the first real open is instant. */
var warmed=Object.create(null);
function warm(id){
  var e=LAZY[id];
  if(!e||e.loaded||warmed[id]||!window.fetch)return;
  warmed[id]=1;
  try{fetch(lazyUrl(e.path),{credentials:"same-origin"}).catch(function(){});}catch(x){}
}
window.warmTool=warm;
function warmFrom(ev){
  var n=ev.target&&ev.target.closest&&ev.target.closest("[data-tool],[data-goto-tool],[data-cmd-tool]");
  if(n)warm(n.getAttribute("data-tool")||n.getAttribute("data-goto-tool")||n.getAttribute("data-cmd-tool"));
}
document.addEventListener("pointerover",warmFrom,{passive:true});
document.addEventListener("touchstart",warmFrom,{passive:true});
document.addEventListener("focusin",warmFrom);
})();
