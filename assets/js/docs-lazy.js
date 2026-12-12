"use strict";
/* Lazy tool-docs loader. Full guide data lives in assets/js/docs/*.js chunks
   (~4.2 MB total); boot loads only the compact map/mini-index
   (docs-lazy-map.js). Opening a tool guide or article body async-loads the
   one chunk that holds that tool's entry, same XHR+eval pattern as
   tool-lazy.js, so callers stay synchronous. Loaded chunks stay in
   window.TOOL_DOCS for the session and are runtime-cached by the service
   worker (stamped ?v= URL) for offline reuse. */
(function () {
  window.TOOL_DOCS = window.TOOL_DOCS || {};
  var loaded = Object.create(null);
  /* docs-lazy-map.js (~456KB mini-index) loads on first use, not at boot:
     search, article index and guide lookup read DOCS_MINI/DOCS_CHUNK
     through these getters, which async-load the map once. */
  var mapLoaded=false;
  function loadMap(){
    if(mapLoaded)return;mapLoaded=true;
    var url=location.origin+"/assets/js/docs-lazy-map.js"+(window.__SPV?"?v="+window.__SPV:"");
    var sc=document.createElement("script");sc.src=url;sc.async=true;
    sc.onload=function(){window.dispatchEvent(new CustomEvent("sp:lazy-loaded",{detail:{kind:"docs-map"}}));};
    sc.onerror=function(){mapLoaded=false;if(window.console)console.error("Stackpile: docs map could not load");};
    document.head.appendChild(sc);
  }
  ["DOCS_MINI","DOCS_CHUNK"].forEach(function(k){
    if(window[k])return;
    Object.defineProperty(window,k,{configurable:true,enumerable:true,
      get:function(){loadMap();return window[k];},
      set:function(v){Object.defineProperty(window,k,{value:v,writable:true,configurable:true,enumerable:true});}});
  });
  var resolved = Object.create(null);
  function loadChunk(name, force) {
    if (loaded[name] && !force) return;
    loaded[name] = true;
    var url = location.origin + "/assets/js/docs/" + name + (window.__SPV ? "?v=" + window.__SPV : "");
    var sc=document.createElement("script");sc.src=url;sc.async=true;
    sc.onload=function(){resolved=Object.create(null);
      window.dispatchEvent(new CustomEvent("sp:lazy-loaded",{detail:{kind:"docs",id:name}}));};
    sc.onerror=function(){loaded[name]=false;
      if(window.console)console.error("Stackpile: guide data could not load ("+name+")");};
    document.head.appendChild(sc);
  }
  /* Full docs entry for a tool id, loading its chunk on first use. */
  window.__docsFor = function (id) {
    /* Shadowed duplicate ids exist across chunks: loading another chunk
       later can overwrite TOOL_DOCS[id] with a thinner entry, so the
       entry resolved from the correct chunk is cached per id. */
    if (resolved[id]) return resolved[id];
    var chunk = window.DOCS_CHUNK && window.DOCS_CHUNK[id];
    if (chunk && !loaded[chunk]) loadChunk(chunk);
    else if (chunk && loaded[chunk]) loadChunk(chunk, true);
    resolved[id] = window.TOOL_DOCS[id] || null;
    return resolved[id];
  };
  /* Compact entry (lead/related/compare/word estimate) without loading. */
  window.__docsMini = function (id) {
    return (window.DOCS_MINI && window.DOCS_MINI[id]) || null;
  };
})();
