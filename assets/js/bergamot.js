/* Stackpile Bergamot adapter — full-page translation on Safari/Firefox/phone.
 *
 * Engine: Bergamot (Firefox Translations, MPL-2.0), vendored JS in
 * assets/vendor/bergamot/; the 5.2 MB WASM binary and one model per
 * language (~20-25 MB; Vietnamese ~35 MB, Arabic ~45 MB, Japanese
 * ~64 MB) are lazy-downloaded ONLY after the visitor picks a language
 * and taps Download (exact size shown first), verified by SHA-256,
 * then kept in Cache Storage for offline reuse.
 * Models are Mozilla's Firefox Translations models (MPL-2.0), pinned
 * mirror commits below; file hashes match Mozilla's published hashes
 * (model hash cross-checked against Mozilla's model registry).
 * Nothing the visitor reads or types is uploaded: translation runs in
 * a Web Worker on this device.
 *
 * Languages: es/fr/de/hi/te/ja/pt/id/vi/ar have English->X Bergamot
 * models. Any UI language without a model stays dictionary/Chrome-API
 * only and the UI says so honestly. Portuguese uses Mozilla's en-pt
 * model (the UI locale is pt-BR; the model is generic Portuguese).
 */
(function (global) {
  "use strict";
  var CACHE = "stackpile-bergamot-v1";
  var WASM_URL = "https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/worker/bergamot-translator-worker.wasm";
  var WASM_BYTES = 5174294;
  var HF = "https://huggingface.co/manateelazycat/firefox-translations-93-pairs/resolve/32fd180b178abf56cb0ff01410ab23d470074966/";
  /* part -> [filename, bytes, sha256] (Mozilla model files, unmodified) */
  var MODELS = {
    es: { name: "Spanish", files: {
      lex: ["lex.50.50.enes.s2t.bin", 3347104, "3a113d713dec3cf1d12bba5b138ae616e28bba4bbc7fe7fd39ba145e26b86d7f"],
      model: ["model.enes.intgemm.alphas.bin", 17140755, "fa7460037a3163e03fe1d23602f964bff2331da6ee813637e092ddf37156ef53"],
      vocab: ["vocab.enes.spm", 825463, "909b1eea1face0d7f90a474fe29a8c0fef8d104b6e41e65616f864c964ba8845"] } },
    fr: { name: "French", files: {
      lex: ["lex.50.50.enfr.s2t.bin", 7886500, "38fb44bad1fd5f1e6bfdcf15cc8baa09d61aad2a4f9c587914e24e7b5c25c32c"],
      model: ["model.enfr.intgemm.alphas.bin", 17140961, "0678019c4d74c8c81d2de17e3e58d3aba5f5eb48f5595d9240c17f69d30461de"],
      vocab: ["vocab.enfr.spm", 831382, "4c84b95b62c930f0791466d73eb996841eef474c96d0c2f0e6c6d80640f2005a"] } },
    de: { name: "German", files: {
      lex: ["lex.50.50.ende.s2t.bin", 3943644, "f03eb8245042feb7a5800815b8d0dc215d7a60691632405b65c461d250cedbe6"],
      model: ["model.ende.intgemm.alphas.bin", 17140835, "b3e980d6602ab0bdfe8d9315cb5fc282a16bb1c8dccf38e70945c584551c4318"],
      vocab: ["vocab.ende.spm", 784269, "417668f2ed297970febafb5b079a9d5ebc4ed0b3550ac8386d67a90473a09bd7"] } },
    hi: { name: "Hindi", files: {
      lex: ["lex.50.50.enhi.s2t.bin", 3504820, "b473f6fe41cdb7c1dbeeb714fc50314feab77b0af2b2da6f7830ee14492dd847"],
      model: ["model.enhi.intgemm.alphas.bin", 17141051, "18682fa6aa1c1b2f78a6fcbcb354755094d623e65436ef7821720c5213e11a49"],
      vocab: ["vocab.enhi.spm", 925360, "8017cbf812bae400794c424699b89de90db06ac7a4ca67a420013a9f68b270c1"] } },
    te: { name: "Telugu", files: {
      lex: ["lex.50.50.ente.s2t.bin", 2832156, "ea44d146f6b4614586654d91d7b677ee617e2367be2eccd72e81aa0fa359b92c"],
      model: ["model.ente.intgemm.alphas.bin", 17141051, "a3fee2fcd39df975da28666c536adff60147dce59062fca6097bb42fb2a52500"],
      vocab: ["vocab.ente.spm", 1056424, "41d0828d103a07e0608c604102ba4418fcb06e82b3742c1abc6d3ec343673e93"] } },
    ja: { name: "Japanese", files: {
      lex: ["lex.50.50.enja.s2t.bin", 6513960, "bb7983e62705813d26a081e7a6c13abd280b51ec75966b4587b434b0dac02938"],
      model: ["model.enja.intgemm.alphas.bin", 59376955, "ab8ab5b81f3796fa13b536de4a30a936a6e66ff731d70059cef74cac622539de"],
      srcvocab: ["srcvocab.enja.spm", 796275, "970c98d174fc01e0339fbabbf45af36a4be3f26f819ec1a5ea1189f71e091889"],
      trgvocab: ["trgvocab.enja.spm", 827144, "3b3d9f8f3a034d98d0a476f1794fa79c01e4e98a967ceb6777a66ba2d03ec1e1"] } },
    pt: { name: "Portuguese", files: {
      lex: ["lex.50.50.enpt.s2t.bin", 4345620, "dd0e64865277f0a1cf15a26a5b50e9e0570235afd8dab7c5e0249ad7057531d6"],
      model: ["model.enpt.intgemm.alphas.bin", 17140899, "8fb05a27509bea3f67d2f59506485584d5cdbdcafa82b251576c27e91bd7011e"],
      vocab: ["vocab.enpt.spm", 817234, "2326a27577b5ffa0b822c55fe850986961728097521de35fcc186f7d6dce72d4"] } },
    id: { name: "Indonesian", files: {
      lex: ["lex.50.50.enid.s2t.bin", 3515428, "d37f72bcab6e7bc52fd223350f95521b5810bb2486a97275f86077988fced3f4"],
      model: ["model.enid.intgemm.alphas.bin", 17141051, "f81f13eef703a4e0650ffc3138a0f4bab7b6c8bfd173ef1b7bda68d16b8bc7e8"],
      vocab: ["vocab.enid.spm", 773211, "61bc7db24d3b6de638a02a280580a273fe0c942ecbe8a8204b2f81978211db22"] } },
    /* en-vi is absent from the pinned 93-pairs mirror (only vi-en);
       Mozilla's registry model (base-memory, Release) is mirrored
       uncompressed at this pinned commit — model SHA-256 and size
       verified identical to Mozilla's registry uncompressedHash. */
    vi: { name: "Vietnamese",
      base: "https://huggingface.co/truonglx558597/app-translate-bergamot-models/resolve/19ea8486ab831fbfd6aeda799f0da6f66eaf575f/models/en-vi/2.0/",
      files: {
      lex: ["lex.50.50.envi.s2t.bin", 4597684, "18116817fcd3d24dcdfd97cb57e9e60472800dae3b8a007f6f36d61d645f699c"],
      model: ["model.envi.intgemm.alphas.bin", 31561787, "04fa6044593a404c2aa02b3096f203880852df6f8f41e5eb966ed9f2b4366737"],
      vocab: ["vocab.envi.spm", 785200, "76daa9a49e393e50c865c889290e4dc36e9453e5e1ec9df7b9f3bc39ea782537"] } },
    ar: { name: "Arabic", files: {
      lex: ["lex.50.50.enar.s2t.bin", 3129264, "ac28575c27b29839009c67ccadb3968c2bf15638dc077bbfe6b042b4e5506a6c"],
      model: ["model.enar.intgemm.alphas.bin", 42992955, "988c78be70a37ae8a63eb8e8ecbef5fc6854522a6f3275a08e2c693e261f8518"],
      vocab: ["vocab.enar.spm", 863591, "8d93c54aa5e2044c416ec680b5ff9af0227bd698521666e8b1a1ea1b041fbae8"] } }
  };
  function fileUrl(lang, name) {
    var m = MODELS[lang];
    if (m && m.base) return m.base + name;
    return HF + "en" + lang + "/" + name;
  }
  function modelBytes(lang) {
    var m = MODELS[lang]; if (!m) return 0;
    return Object.keys(m.files).reduce(function (s, k) { return s + m.files[k][1]; }, 0);
  }
  function mb(bytes) { return (bytes / 1048576).toFixed(1) + " MB"; }

  async function cacheOpen() {
    if (typeof caches === "undefined") return null;
    try { return await caches.open(CACHE); } catch (e) { return null; }
  }
  /* "Not now" is remembered per language on this device, so a page load
     or boot restore does not reopen the 25 MB sheet every time. A fresh
     pick in the language picker (or the download icon / Settings) still
     offers it. */
  var DECLINE_KEY = "sp_bergamot_declined_v1";
  function declinedMap() {
    try { return JSON.parse(localStorage.getItem(DECLINE_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function setDeclined(lang, on) {
    try {
      var m = declinedMap();
      if (on) m[lang] = Date.now(); else delete m[lang];
      localStorage.setItem(DECLINE_KEY, JSON.stringify(m));
    } catch (e) {}
  }
  function wasDeclined(lang) { return !!declinedMap()[lang]; }
  async function isDownloaded(lang) {
    var cache = await cacheOpen(); if (!cache || !MODELS[lang]) return false;
    if (!(await cache.match(WASM_URL))) return false;
    var parts = Object.keys(MODELS[lang].files);
    for (var i = 0; i < parts.length; i++) {
      if (!(await cache.match(fileUrl(lang, MODELS[lang].files[parts[i]][0])))) return false;
    }
    return true;
  }
  async function sha256Hex(buf) {
    var hash = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash)).map(function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  /* Human-readable reason for a failed download: network, checksum,
     storage quota (common on iOS), cancellation, or cache absence.
     The sheet shows this verbatim next to a Retry button. */
  function friendlyError(e) {
    var msg = (e && e.message) || String(e || "error");
    var name = (e && e.name) || "";
    if (name === "AbortError" || /abort|cancel/i.test(msg))
      return "Download cancelled. Nothing was kept — tap Retry to start again, or Close.";
    if (name === "QuotaExceededError" || /quota|storage.*full|not enough space/i.test(msg))
      return "Not enough storage space on this device for the language model. " +
        "Free up some space, then tap Retry. (" + msg + ")";
    if (/checksum/i.test(msg))
      return "Checksum mismatch — the downloaded file did not verify, so it was discarded. " +
        "Tap Retry to download it again.";
    if (/cache storage unavailable/i.test(msg))
      return "Cache Storage is unavailable in this browser (private browsing can block it), " +
        "so the model cannot be kept on this device.";
    if (/download failed \(\d+\)/i.test(msg) || name === "TypeError" || /network|fetch|load failed/i.test(msg))
      return "Network problem while downloading. Check your connection, then tap Retry. (" + msg + ")";
    return "Download did not finish (" + msg + "). Tap Retry to try again.";
  }
  /* Best-effort: ask the browser not to evict the model cache under
     storage pressure (iOS Safari especially). Never blocks download. */
  async function requestPersist() {
    try {
      if (typeof navigator !== "undefined" && navigator.storage &&
          typeof navigator.storage.persist === "function")
        await navigator.storage.persist();
    } catch (e) { /* best-effort only */ }
  }
  /* Download one file with progress; verify hash; store in cache. */
  async function downloadFile(cache, url, bytes, sha, onProgress, signal) {
    var hit = await cache.match(url);
    if (hit) { onProgress(bytes); return; }
    var res;
    try {
      res = await fetch(url, { credentials: "omit", signal: signal });
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      throw new Error("Network error fetching " + url.split("/").pop() +
        (e && e.message ? ": " + e.message : ""));
    }
    if (!res.ok) throw new Error("Download failed (" + res.status + ") for " + url.split("/").pop());
    var reader = res.body && res.body.getReader ? res.body.getReader() : null;
    var chunks = [], got = 0;
    if (reader) {
      for (;;) {
        var step = await reader.read();
        if (step.done) break;
        chunks.push(step.value); got += step.value.length; onProgress(step.value.length);
      }
    } else {
      var buf0 = await res.arrayBuffer(); chunks = [new Uint8Array(buf0)]; got = buf0.byteLength; onProgress(got);
    }
    var buf = new Uint8Array(got), off = 0;
    chunks.forEach(function (c) { buf.set(c, off); off += c.length; });
    if (sha && (await sha256Hex(buf.buffer)) !== sha) throw new Error("Checksum mismatch — download discarded.");
    try {
      await cache.put(url, new Response(buf, { headers: { "Content-Type": "application/octet-stream" } }));
    } catch (e) {
      if (e && (e.name === "QuotaExceededError" || /quota/i.test(e.message || "")))
        throw new Error("Storage quota exceeded saving " + url.split("/").pop());
      throw e;
    }
  }
  async function download(lang, onProgress, signal) {
    await requestPersist();
    var cache = await cacheOpen();
    if (!cache) throw new Error("Cache Storage unavailable in this browser.");
    var total = modelBytes(lang) + WASM_BYTES, done = 0;
    function tick(n) { done += n; if (onProgress) onProgress(Math.min(done, total), total); }
    await downloadFile(cache, WASM_URL, WASM_BYTES, null, tick, signal);
    var parts = Object.keys(MODELS[lang].files);
    for (var i = 0; i < parts.length; i++) {
      var f = MODELS[lang].files[parts[i]];
      await downloadFile(cache, fileUrl(lang, f[0]), f[1], f[2], tick, signal);
    }
    notifyChanged(lang);
    return true;
  }
  /* Tell the language picker (page-translate.js) a model arrived or
     left, so its download icons/badges refresh without a reload. */
  function notifyChanged(lang) {
    try {
      if (typeof document !== "undefined" && document.dispatchEvent &&
          typeof CustomEvent !== "undefined")
        document.dispatchEvent(new CustomEvent("stackpile-bergamot-changed",
          { detail: { lang: lang } }));
    } catch (e) { /* picker refresh is best-effort */ }
  }
  async function deleteModel(lang) {
    var cache = await cacheOpen(); if (!cache || !MODELS[lang]) return false;
    var parts = Object.keys(MODELS[lang].files);
    for (var i = 0; i < parts.length; i++) await cache.delete(fileUrl(lang, MODELS[lang].files[parts[i]][0]));
    if (translators[lang]) { try { translators[lang].delete(); } catch (e) {} delete translators[lang]; }
    delete translatorPromises[lang]; delete warm[lang];
    notifyChanged(lang);
    return true;
  }
  async function deleteAll() {
    if (typeof caches !== "undefined") await caches.delete(CACHE);
    Object.keys(translators).forEach(function (k) { try { translators[k].delete(); } catch (e) {} });
    translators = {}; translatorPromises = {}; warm = {};
  }

  /* ---- translator instance (worker thread, buffers from cache) ---- */
  var translators = {};
  var translatorPromises = {};
  var warm = {}; /* lang -> model loaded in worker at least once */
  function getTranslator(lang) {
    if (translators[lang]) return Promise.resolve(translators[lang]);
    /* Concurrent batches must share ONE translator/worker: the old
       code set translators[lang] only after an await, so parallel
       calls each spawned a worker + model copy (memory, thrash). */
    if (!translatorPromises[lang]) {
      translatorPromises[lang] = createTranslator(lang).catch(function (e) {
        delete translatorPromises[lang];
        throw e;
      });
    }
    return translatorPromises[lang];
  }
  async function createTranslator(lang) {
    var mod = await import("/assets/vendor/bergamot/translator.js");
    var t = new mod.BatchTranslator({ workers: 1, batchSize: 32, downloadTimeout: 300000 });
    /* Registry + model buffers come from our verified cache, never a
       surprise network fetch: override the backing loader. */
    t.backing.registry = Promise.resolve([{ from: "en", to: lang, files: {} }]);
    t.backing.loadTranslationModel = async function () {
      var cache = await cacheOpen();
      var buffers = {}, parts = Object.keys(MODELS[lang].files);
      for (var i = 0; i < parts.length; i++) {
        var f = MODELS[lang].files[parts[i]];
        var hit = cache && (await cache.match(fileUrl(lang, f[0])));
        if (!hit) throw new Error("Model not downloaded");
        buffers[parts[i]] = await hit.arrayBuffer();
      }
      var vocabs = buffers.vocab ? [buffers.vocab] : [buffers.srcvocab, buffers.trgvocab];
      return { model: buffers.model, shortlist: buffers.lex, vocabs: vocabs, qualityModel: null, config: {} };
    };
    translators[lang] = t;
    return t;
  }
  function resetTranslator(lang) {
    var t = translators[lang];
    delete translators[lang];
    delete translatorPromises[lang];
    delete warm[lang];
    if (t && t.delete) { try { t.delete(); } catch (e) {} }
  }
  async function translateBatchOnce(texts, tgt) {
    var t = await getTranslator(tgt);
    return Promise.all(texts.map(function (text) {
      return t.translate({ from: "en", to: tgt, text: text, html: false })
        .then(function (r) { return r && r.target ? r.target.text : null; })
        .catch(function () { return null; });
    }));
  }
  async function translateBatch(texts, src, tgt) {
    if (src !== "en" || !MODELS[tgt]) return texts.map(function () { return null; });
    /* A dead/OOM-killed worker (iOS memory pressure) never resolves
       its promises: with no timeout the page sat on "translating…"
       forever — the owner's "stuck". First batch gets 15 s (model
       load), warm batches 8 s; on timeout the translator is torn
       down and the batch retried once on a fresh worker. */
    for (var attempt = 0; attempt < 2; attempt++) {
      var limit = warm[tgt] ? 8000 : 15000;
      var timer = null;
      try {
        var out = await Promise.race([
          translateBatchOnce(texts, tgt),
          new Promise(function (_, reject) {
            timer = setTimeout(function () {
              reject(new Error("translation timed out"));
            }, limit);
          })
        ]);
        warm[tgt] = true;
        return out;
      } catch (e) {
        resetTranslator(tgt);
        if (attempt === 1) return texts.map(function () { return null; });
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    return texts.map(function () { return null; });
  }

  /* ---- consent UI: standalone fixed bottom sheet ----
   * It MUST NOT live inside #langModal: the language pick handler
   * (app-part-10.js renderLangGrid) calls setLanguage() and then
   * closeLangModal() immediately, so a consent card injected under
   * #langStatus inside the modal was hidden before its Download
   * button could ever be tapped, and the pending promise never
   * resolved — blocking every later language pick too. The sheet is
   * therefore appended to <body>, fixed to the bottom of the
   * viewport above every modal, so it stays visible and tappable
   * whichever entry point (language modal, Settings, restore on
   * load) triggered it. */
  var pendingConsent = null; /* {lang, promise, resolve, ctl, el, settled} */

  function el(tag, id, text, css) {
    var n = document.createElement(tag);
    if (id) n.id = id;
    if (text != null) n.textContent = text;
    if (css) n.style.cssText = css;
    return n;
  }

  function removeSheet(state) {
    if (state && state.el && state.el.parentNode)
      state.el.parentNode.removeChild(state.el);
    else if (typeof document !== "undefined" && document.getElementById) {
      var old = document.getElementById("bergamotConsent");
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }
  }

  /* Ask once per language pick. Resolves true after a completed
     download, false if declined/cancelled/closed after a failure.
     Already-downloaded models resolve true immediately, no prompt.
     Picking a different language while a sheet is open replaces it:
     the old promise resolves false (any in-flight download is
     aborted) and a fresh sheet for the new language is shown. */
  async function ensure(lang) {
    if (!MODELS[lang]) return false;
    if (await isDownloaded(lang)) return true;
    if (typeof document === "undefined" || !document.body) return false;
    if (pendingConsent && !pendingConsent.settled) {
      if (pendingConsent.lang === lang) return pendingConsent.promise;
      var old = pendingConsent;
      pendingConsent = null;
      old.settled = true;
      if (old.ctl) { try { old.ctl.abort(); } catch (e) {} }
      removeSheet(old);
      old.resolve(false);
    }

    var state = { lang: lang, ctl: null, el: null, settled: false,
                  resolve: null, promise: null };
    state.promise = new Promise(function (resolve) { state.resolve = resolve; });
    pendingConsent = state;

    var total = modelBytes(lang) + WASM_BYTES;
    var sheet = el("div", "bergamotConsent", null,
      "position:fixed;left:0;right:0;bottom:0;z-index:2147483000;" +
      "padding:12px 12px calc(12px + env(safe-area-inset-bottom, 0px));" +
      "max-height:85vh;max-height:85dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;" +
      "box-sizing:border-box;pointer-events:none");
    sheet.setAttribute("data-no-translate", "");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label",
      "Download " + MODELS[lang].name + " translation model");
    var card = el("div", null, null,
      "pointer-events:auto;max-width:560px;margin:0 auto;padding:16px;" +
      "border:2px solid var(--line,#e7d9bf);border-radius:16px;text-align:left;" +
      "background:var(--panel,#fffdf7);color:var(--ink,#26190e);" +
      "box-shadow:0 12px 40px rgba(0,0,0,.35);font-size:15px;line-height:1.45");
    card.appendChild(el("b", null,
      "Translate whole pages to " + MODELS[lang].name + " on this device?"));
    card.appendChild(el("p", null,
      "One-time download of about " + mb(total) +
      " (open-source Bergamot engine + Mozilla " + MODELS[lang].name +
      " model, MPL-2.0). After that, tools, guides and articles translate " +
      "offline on this phone — nothing you read or type is uploaded. " +
      "Delete it any time in Settings.",
      "margin:6px 0"));
    card.appendChild(el("p", null,
      "1 · Download once (Wi-Fi recommended).  2 · Every tool, guide and " +
      "article then translates dynamically on this device, including new " +
      "content as it appears.  3 · Delete the model any time in Settings. " +
      "\u201cNot now\u201d keeps the interface language; headings still translate.",
      "margin:6px 0"));
    var row = el("div", null, null,
      "display:flex;gap:8px;flex-wrap:wrap;align-items:center");
    var downloadBtn = el("button", "bergamotDownload",
      "Download " + mb(total), "min-height:44px;padding:10px 16px");
    downloadBtn.setAttribute("type", "button");
    downloadBtn.className = "act2";
    var declineBtn = el("button", "bergamotDecline", "Not now",
      "min-height:44px;padding:10px 16px");
    declineBtn.setAttribute("type", "button");
    declineBtn.className = "act2";
    var note = el("span", "bergamotProgress", "", null);
    note.setAttribute("role", "status");
    row.appendChild(downloadBtn);
    row.appendChild(declineBtn);
    row.appendChild(note);
    card.appendChild(row);
    var bar = el("progress", "bergamotBar", null,
      "width:100%;margin-top:8px");
    bar.setAttribute("max", "100");
    bar.value = 0;
    bar.hidden = true;
    card.appendChild(bar);
    sheet.appendChild(card);
    state.el = sheet;
    document.body.appendChild(sheet);

    function finish(v) {
      if (state.settled) return;
      state.settled = true;
      if (pendingConsent === state) pendingConsent = null;
      removeSheet(state);
      state.resolve(v);
    }
    state.finish = finish;

    declineBtn.onclick = function () { setDeclined(lang, true); finish(false); };

    async function startDownload() {
      if (state.settled) return;
      downloadBtn.disabled = true;
      bar.hidden = false;
      bar.value = 0;
      note.textContent = "Downloading… 0%";
      var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      state.ctl = ctl;
      declineBtn.textContent = "Cancel";
      declineBtn.onclick = function () { if (ctl) ctl.abort(); };
      try {
        await download(lang, function (got, tot) {
          var pct = tot ? Math.round((got / tot) * 100) : 0;
          bar.value = pct;
          note.textContent = "Downloading… " + pct + "% (" +
            mb(got) + " of " + mb(tot) + ")";
        }, ctl && ctl.signal);
        if (state.settled) return; /* replaced by another language */
        setDeclined(lang, false);
        note.textContent = "Downloaded — translating on this device.";
        renderSettings();
        finish(true);
      } catch (e) {
        if (state.settled) return; /* replaced: new sheet owns the UI */
        /* Keep the sheet open with the reason and a Retry button;
           the promise stays pending until Retry succeeds or the
           visitor taps Close (which resolves false). */
        note.textContent = friendlyError(e) +
          " Headings still translate in the meantime.";
        bar.hidden = true;
        downloadBtn.disabled = false;
        downloadBtn.textContent = "Retry download " + mb(total);
        declineBtn.textContent = "Close";
        declineBtn.onclick = function () { finish(false); };
      } finally {
        if (state.ctl === ctl) state.ctl = null;
      }
    }
    downloadBtn.onclick = startDownload;
    if (downloadBtn.focus) { try { downloadBtn.focus(); } catch (e) {} }
    return state.promise;
  }

  /* ---- Settings: downloaded models + delete ---- */
  async function renderSettings() {
    if (typeof document === "undefined") return;
    var host = document.getElementById("setTranslateModels");
    if (!host) return;
    var rows = [];
    var langs = Object.keys(MODELS);
    for (var i = 0; i < langs.length; i++) {
      var lang = langs[i], have = await isDownloaded(lang);
      rows.push("<div style=\"display:flex;gap:8px;align-items:center;justify-content:space-between;padding:4px 0\">" +
        "<span>English → " + MODELS[lang].name + " · " + mb(modelBytes(lang)) + (have ? " · downloaded" : " · not downloaded") + "</span>" +
        (have ? "<button type=\"button\" class=\"act2\" data-bergamot-delete=\"" + lang + "\">Delete</button>" : "<button type=\"button\" class=\"act2\" data-bergamot-download=\"" + lang + "\">Download " + mb(modelBytes(lang)+WASM_BYTES) + "</button>") +
        "</div>");
    }
    host.innerHTML = rows.join("") +
      "<p style=\"margin:6px 0 0\">Bergamot engine + Mozilla Firefox Translations models (MPL-2.0), " +
      "downloaded only when you pick a language and tap Download. Translation runs on this device; " +
      "no page text is uploaded.</p>";
    host.querySelectorAll("[data-bergamot-download]").forEach(function (btn) {
      btn.onclick = async function () { btn.disabled = true; await ensure(btn.getAttribute("data-bergamot-download")); renderSettings(); };
    });
    host.querySelectorAll("[data-bergamot-delete]").forEach(function (btn) {
      btn.onclick = async function () { await deleteModel(btn.getAttribute("data-bergamot-delete")); renderSettings(); };
    });
  }

  var api = {
    MODELS: MODELS, WASM_URL: WASM_URL, WASM_BYTES: WASM_BYTES,
    modelBytes: modelBytes, mb: mb, fileUrl: fileUrl,
    isDownloaded: isDownloaded, download: download, wasDeclined: wasDeclined,
    deleteModel: deleteModel, deleteAll: deleteAll,
    ensure: ensure, translateBatch: translateBatch, friendlyError: friendlyError,
    renderSettings: renderSettings
  };
  global.StackpileBergamot = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderSettings);
    else renderSettings();
  }
})(typeof window !== "undefined" ? window : globalThis);
