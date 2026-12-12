"use strict";
/* Lazy tool-docs loader. Full guide data lives in assets/js/docs/*.js chunks
   (~4.2 MB total); boot loads only the compact map/mini-index
   (docs-lazy-map.js). Opening a tool guide or article body sync-loads the
   one chunk that holds that tool's entry, same XHR+eval pattern as
   tool-lazy.js, so callers stay synchronous. Loaded chunks stay in
   window.TOOL_DOCS for the session and are runtime-cached by the service
   worker (stamped ?v= URL) for offline reuse. */
(function () {
  window.TOOL_DOCS = window.TOOL_DOCS || {};
  var loaded = Object.create(null);
  function loadChunk(name, force) {
    if (loaded[name] && !force) return;
    loaded[name] = true;
    var url = location.origin + "/assets/js/docs/" + name + (window.__SPV ? "?v=" + window.__SPV : "");
    try {
      var x = new XMLHttpRequest();
      x.open("GET", url, false);
      x.send(null);
      if (!((x.status >= 200 && x.status < 300) || (x.status === 0 && x.responseText))) throw new Error("HTTP " + x.status);
      (0, eval)(x.responseText + "\n//# sourceURL=" + url);
    } catch (e) {
      loaded[name] = false;
      if (window.console) console.error("Stackpile: guide data could not load (" + name + "): " + e.message);
    }
  }
  /* Full docs entry for a tool id, loading its chunk on first use. */
  var resolved = Object.create(null);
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
