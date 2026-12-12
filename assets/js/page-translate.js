/* Stackpile full-page translation (staged, on-device first).
 *
 * Why this exists: the interface chrome (nav/hero/buttons/categories)
 * already switches language via I18N + applyLang(), but tool names,
 * tool descriptions, guides and blog articles stayed English because
 * no assets/i18n-<lang>.js dictionary ever shipped (TOOL_I18N_FILES
 * is empty). A static dictionary for 1,000+ tools x 22 languages
 * would be huge and stale within a week, so page content is
 * translated at display time, on the visitor's device:
 *
 *   1. Bundled phrase dictionary (instant, offline, every browser) —
 *      common headings, blog/guide labels and top tool names in
 *      Hindi, Telugu and Spanish. Also the honest fallback.
 *   2. Chrome/Edge built-in Translator API (`Translator`) — the
 *      browser's own on-device model (Chrome 138+ desktop, Chrome
 *      for Android 161+, Edge 148+). Free, private, no upload, no
 *      model download from Stackpile; the browser fetches its own
 *      language pack once. Covers hi/te/es and most Stackpile
 *      languages (not Urdu at time of writing).
 *   3. Bergamot (Firefox Translations, MPL-2.0) adapter hook — if a
 *      vendored Bergamot worker is present as
 *      window.StackpileBergamot.translateBatch(texts, src, tgt),
 *      it is used for browsers without the Translator API
 *      (Safari/Firefox/mobile). The WASM engine (~5 MB) and one
 *      model per language pair (~20-37 MB) are NOT bundled here:
 *      they must be self-hosted same-origin (CORS + offline) and
 *      lazy-loaded only when a language is picked. Vendored in
 *      assets/vendor/bergamot/ + assets/js/bergamot.js (consent,
 *      progress, Cache Storage, Settings delete).
 *   4. Honest fallback — dictionary + chrome only, with a status
 *      line saying full-page translation is unavailable in this
 *      browser. Nothing is ever sent to a translation server:
 *      the Google Translate website widget is discontinued for new
 *      sites (support ended 1 Oct 2026) and sent page text to
 *      Google; LibreTranslate/Argos needs a server; NLLB-200 is
 *      CC-BY-NC (no commercial use — Stackpile sells sponsors);
 *      OPUS-MT is ~106-137 MB per pair in-browser, 3-5x Bergamot.
 *
 * Safety rules:
 *   - Never translate user content: form fields, contenteditable,
 *     code/pre, [data-no-translate] and tool output areas are
 *     skipped, so inputs and results stay exactly as produced.
 *   - Brand/product/code tokens and numbers are glossary-protected
 *     with placeholders before machine translation and restored
 *     after (Stackpile, Snowflake, dbt, SQL, JSON, PDF, URLs,
 *     emails, numbers with units).
 *   - Originals are kept in a WeakMap; picking English restores the
 *     page byte-for-byte. Translations cache in memory and in
 *     localStorage (page text only, this device only, capped).
 *   - A MutationObserver re-translates SPA re-renders (blog list,
 *     article, tool page) while a non-English language is active.
 */
(function (global) {
  "use strict";

  var RTL = { ar: 1, ur: 1, fa: 1, he: 1 };
  var CACHE_KEY = "stackpile_i18n_cache_v1";
  var CACHE_MAX = 1500;
  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1,
    CODE: 1, PRE: 1, KBD: 1, SAMP: 1, NOSCRIPT: 1, SVG: 1, CANVAS: 1
  };

  /* ---- bundled phrase dictionary (stage 1 / fallback) ---- */
  var PHRASES = {
    hi: {
      "How to use": "कैसे उपयोग करें",
      "Worked example": "हल किया हुआ उदाहरण",
      "Questions, answered": "प्रश्न और उत्तर",
      "Also useful for this kind of work": "इस तरह के काम के लिए यह भी उपयोगी है",
      "Export — how you keep the result": "निर्यात — परिणाम कैसे रखें",
      "Read guide": "गाइड पढ़ें",
      "All tools": "सभी टूल",
      "Blog": "ब्लॉग",
      "Categories": "श्रेणियाँ",
      "Featured": "विशेष",
      "Popular": "लोकप्रिय",
      "Merge PDF": "PDF मर्ज करें",
      "Compress PDF": "PDF छोटा करें",
      "Split PDF": "PDF बाँटें",
      "Scan to PDF": "स्कैन करके PDF बनाएँ",
      "PDF to Word": "PDF से Word",
      "Word to PDF": "Word से PDF",
      "JPG to PDF": "JPG से PDF",
      "PDF to JPG": "PDF से JPG",
      "Image Compressor": "छवि छोटा करें",
      "Resize Image": "छवि का आकार बदलें",
      "Convert Image": "छवि बदलें",
      "JSON Formatter": "JSON फ़ॉर्मैटर",
      "SQL Formatter": "SQL फ़ॉर्मैटर",
      "Password Generator": "पासवर्ड बनाएँ",
      "QR Code Generator": "QR कोड बनाएँ",
      "Invoice Generator": "चालान बनाएँ",
      "Resume Builder": "रिज़्यूमे बनाएँ",
      "Nothing leaves this device": "कुछ भी इस डिवाइस से बाहर नहीं जाता",
      "Translating on this device…": "इसी डिवाइस पर अनुवाद हो रहा है…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.":
        "इस ब्राउज़र में पूरे पेज का अनुवाद अभी उपलब्ध नहीं है। शीर्षक अनुवादित हैं; लेखों के लिए ब्राउज़र का अंतर्निहित अनुवाद उपयोग करें।"
    },
    te: {
      "How to use": "ఎలా ఉపయోగించాలి",
      "Worked example": "చేసి చూపిన ఉదాహరణ",
      "Questions, answered": "ప్రశ్నలు, సమాధానాలు",
      "Also useful for this kind of work": "ఈ రకమైన పనికి ఇది కూడా ఉపయోగపడుతుంది",
      "Export — how you keep the result": "ఎగుమతి — ఫలితాన్ని ఎలా ఉంచుకోవాలి",
      "Read guide": "గైడ్ చదవండి",
      "All tools": "అన్ని టూల్స్",
      "Blog": "బ్లాగ్",
      "Categories": "వర్గాలు",
      "Featured": "ప్రత్యేకం",
      "Popular": "ప్రజాదరణ",
      "Merge PDF": "PDF కలపండి",
      "Compress PDF": "PDF కుదించండి",
      "Split PDF": "PDF విభజించండి",
      "Scan to PDF": "స్కాన్ చేసి PDF చేయండి",
      "PDF to Word": "PDF నుండి Word",
      "Word to PDF": "Word నుండి PDF",
      "JPG to PDF": "JPG నుండి PDF",
      "PDF to JPG": "PDF నుండి JPG",
      "Image Compressor": "చిత్రాన్ని కుదించండి",
      "Resize Image": "చిత్రం పరిమాణం మార్చండి",
      "Convert Image": "చిత్రాన్ని మార్చండి",
      "JSON Formatter": "JSON ఫార్మాటర్",
      "SQL Formatter": "SQL ఫార్మాటర్",
      "Password Generator": "పాస్‌వర్డ్ సృష్టించండి",
      "QR Code Generator": "QR కోడ్ సృష్టించండి",
      "Invoice Generator": "ఇన్‌వాయిస్ సృష్టించండి",
      "Resume Builder": "రెజ్యూమే తయారుచేయండి",
      "Nothing leaves this device": "ఏదీ ఈ పరికరం నుండి బయటకు వెళ్లదు",
      "Translating on this device…": "ఈ పరికరంలోనే అనువదిస్తోంది…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.":
        "ఈ బ్రౌజర్‌లో మొత్తం పేజీ అనువాదం ఇంకా అందుబాటులో లేదు. శీర్షికలు అనువదించబడ్డాయి; వ్యాసాల కోసం బ్రౌజర్‌లోని అనువాదాన్ని ఉపయోగించండి."
    },
    es: {
      "How to use": "Cómo se usa",
      "Worked example": "Ejemplo resuelto",
      "Questions, answered": "Preguntas, respondidas",
      "Also useful for this kind of work": "También útil para este tipo de trabajo",
      "Export — how you keep the result": "Exportar: cómo guardar el resultado",
      "Read guide": "Leer la guía",
      "All tools": "Todas las herramientas",
      "Blog": "Blog",
      "Categories": "Categorías",
      "Featured": "Destacadas",
      "Popular": "Populares",
      "Merge PDF": "Combinar PDF",
      "Compress PDF": "Comprimir PDF",
      "Split PDF": "Dividir PDF",
      "Scan to PDF": "Escanear a PDF",
      "PDF to Word": "PDF a Word",
      "Word to PDF": "Word a PDF",
      "JPG to PDF": "JPG a PDF",
      "PDF to JPG": "PDF a JPG",
      "Image Compressor": "Comprimir imagen",
      "Resize Image": "Redimensionar imagen",
      "Convert Image": "Convertir imagen",
      "JSON Formatter": "Formateador JSON",
      "SQL Formatter": "Formateador SQL",
      "Password Generator": "Generador de contraseñas",
      "QR Code Generator": "Generador de códigos QR",
      "Invoice Generator": "Generador de facturas",
      "Resume Builder": "Creador de currículums",
      "Nothing leaves this device": "Nada sale de este dispositivo",
      "Translating on this device…": "Traduciendo en este dispositivo…",
      "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.":
        "La traducción de la página completa aún no está disponible en este navegador. Los títulos están traducidos; usa el traductor integrado de tu navegador para los artículos."
    }
  };
  var STATUS_EN = {
    translating: "Translating on this device…",
    unavailable: "Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles.",
    done: ""
  };

  /* ---- glossary protection ---- */
  var PROTECT_RE = /(https?:\/\/[^\s<>"']+|[\w.+-]+@[\w-]+\.[\w.]+|\bStackpile\b|\bSnowflake\b|\bdbt\b|\bSodaCL\b|\bAirflow\b|\bPySpark\b|\bSQL\b|\bJSON\b|\bCSV\b|\bYAML\b|\bXML\b|\bPDF\b|\bJPG\b|\bPNG\b|\bWebP\b|\bQR\b|\bUPI\b|\bGST\b|\bAPI\b|\bURL\b|\bHTML\b|\bCSS\b|\b₹[\d,]+(?:\.\d+)?|\$\d[\d,]*(?:\.\d+)?|\b\d+(?:[.,]\d+)?\s?(?:MB|GB|KB|%|px|ms|×|x)\b|\b\d[\d,]*\b)/g;

  function protect(text) {
    var kept = [];
    var masked = String(text).replace(PROTECT_RE, function (m) {
      kept.push(m);
      return "⟦" + (kept.length - 1) + "⟧";
    });
    return { masked: masked, kept: kept };
  }
  function restore(text, kept) {
    return String(text).replace(/⟦(\d+)⟧/g, function (m, i) {
      return kept[+i] !== undefined ? kept[+i] : m;
    });
  }
  function isTranslatable(text) {
    var t = String(text || "").trim();
    if (t.length < 2) return false;
    if (!/[A-Za-z]{2,}/.test(t)) return false; // numbers/symbols only
    return true;
  }
  /* Split long text on sentence boundaries so no single engine call
     exceeds the Translator API input quota. */
  function chunk(text, max) {
    max = max || 800;
    if (text.length <= max) return [text];
    var parts = text.match(/[^.!?\n]+[.!?\n]?\s*/g) || [text];
    var out = [], cur = "";
    parts.forEach(function (p) {
      if (cur && (cur + p).length > max) { out.push(cur); cur = p; }
      else cur += p;
      while (cur.length > max) { out.push(cur.slice(0, max)); cur = cur.slice(max); }
    });
    if (cur) out.push(cur);
    return out;
  }

  /* ---- cache (memory + localStorage, page text only) ---- */
  var memCache = new Map();
  function cacheGet(lang, text) {
    var k = lang + "|" + text;
    if (memCache.has(k)) return memCache.get(k);
    return null;
  }
  function cacheSet(lang, text, value) {
    if (memCache.size >= CACHE_MAX) memCache.delete(memCache.keys().next().value);
    memCache.set(lang + "|" + text, value);
    schedulePersist();
  }
  var persistTimer = 0;
  function schedulePersist() {
    if (typeof localStorage === "undefined" || persistTimer) return;
    persistTimer = setTimeout(function () {
      persistTimer = 0;
      try {
        var obj = {};
        memCache.forEach(function (v, k) { obj[k] = v; });
        localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
      } catch (e) { /* quota: cache is best-effort */ }
    }, 800);
  }
  function loadPersisted() {
    if (typeof localStorage === "undefined") return;
    try {
      var obj = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
      Object.keys(obj).slice(0, CACHE_MAX).forEach(function (k) { memCache.set(k, obj[k]); });
    } catch (e) { /* ignore */ }
  }

  /* ---- engines ---- */
  function dictTranslate(text, lang) {
    var d = PHRASES[lang];
    if (!d) return null;
    var t = text.trim();
    return d[t] ? text.replace(t, d[t]) : null;
  }

  var chromeTranslators = {}; // lang -> Promise<translator|null>
  function chromeTranslator(lang) {
    if (chromeTranslators[lang]) return chromeTranslators[lang];
    chromeTranslators[lang] = (async function () {
      if (typeof global.Translator === "undefined") return null;
      try {
        var opts = { sourceLanguage: "en", targetLanguage: lang };
        var avail = await global.Translator.availability(opts);
        if (avail === "unavailable") return null;
        /* 'downloadable' needs a user gesture: language pick is one,
           so create() here is allowed and fetches the pack once. */
        return await global.Translator.create(opts);
      } catch (e) { return null; }
    })();
    /* Never cache a failure: availability can change (pack download,
       user gesture, policy), so the next language pick retries. */
    chromeTranslators[lang].then(function (t) {
      if (!t) delete chromeTranslators[lang];
    });
    return chromeTranslators[lang];
  }

  /* Returns {engine, translate(text)->Promise<string|null>} */
  async function pickEngine(lang) {
    var t = await chromeTranslator(lang);
    if (t) {
      return {
        engine: "chrome-translator-api",
        translate: async function (text) {
          var pieces = chunk(text);
          var out = [];
          for (var i = 0; i < pieces.length; i++) out.push(await t.translate(pieces[i]));
          return out.join("");
        }
      };
    }
    var berg = global.StackpileBergamot;
    if (berg && typeof berg.translateBatch === "function" && berg.MODELS && berg.MODELS[lang]) {
      /* Consent + lazy download (~20-25 MB, ja ~64 MB) happens here,
         only because the visitor picked this language. Declining
         falls through to the dictionary, honestly labelled. */
      var ready = false;
      try { ready = await berg.ensure(lang); } catch (e) { ready = false; }
      if (ready) {
        return {
          engine: "bergamot-wasm",
          translate: async function (text) {
            var pieces = chunk(text);
            var r = await berg.translateBatch(pieces, "en", lang);
            if (!r || r.some(function (x) { return !x; })) return null;
            return r.join("");
          },
          translateBatch: async function (texts) {
            var jobs = texts.map(function (t) { return chunk(t); });
            var flat = [], owners = [];
            jobs.forEach(function (pieces, i) { pieces.forEach(function (pc) { flat.push(pc); owners.push(i); }); });
            var r = await berg.translateBatch(flat, "en", lang);
            var out = texts.map(function () { return ""; });
            var bad = {};
            (r || []).forEach(function (x, i) { if (x) out[owners[i]] += x; else bad[owners[i]] = 1; });
            return out.map(function (x, i) { return bad[i] ? null : x; });
          }
        };
      }
    }
    return { engine: "dictionary", translate: async function () { return null; } };
  }

  async function translateText(text, lang, engine) {
    if (lang === "en" || !isTranslatable(text)) return text;
    var hit = cacheGet(lang, text);
    if (hit !== null) return hit;
    var dict = dictTranslate(text, lang);
    if (dict !== null) { cacheSet(lang, text, dict); return dict; }
    var p = protect(text);
    /* If masking left no letters, nothing to translate. */
    if (!/[A-Za-z]{2,}/.test(p.masked.replace(/⟦\d+⟧/g, ""))) return text;
    var raw = null;
    try { raw = await engine.translate(p.masked); } catch (e) { raw = null; }
    if (!raw) return text; // honest fallback: leave English, never blank
    var out = restore(raw, p.kept);
    cacheSet(lang, text, out);
    return out;
  }

  /* ---- DOM walk ---- */
  var originals = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function collectTextNodes(root, out, all) {
    out = out || [];
    if (!root) return out;
    var kids = root.childNodes || [];
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      /* `all` (English restore) must include already-translated
         non-Latin nodes, which isTranslatable would filter out. */
      if (n.nodeType === 3) { if (all || isTranslatable(n.nodeValue)) out.push(n); }
      else if (n.nodeType === 1) {
        if (SKIP_TAGS[n.tagName]) continue;
        if (n.getAttribute && (n.getAttribute("data-no-translate") !== null ||
            n.getAttribute("contenteditable") === "true" ||
            n.getAttribute("data-i18n") !== null ||
            n.getAttribute("data-i18n-html") !== null)) continue;
        collectTextNodes(n, out, all);
      }
    }
    return out;
  }

  var currentLang = "en";
  var applying = false;
  var runToken = 0;

  function setStatus(kind, lang) {
    if (typeof document === "undefined") return;
    var el = document.getElementById && document.getElementById("langStatus");
    if (!el) return;
    var msg = STATUS_EN[kind] || "";
    if (msg && PHRASES[lang] && PHRASES[lang][msg]) msg = PHRASES[lang][msg];
    el.textContent = msg;
    el.hidden = !msg;
  }

  async function translatePage(lang, root) {
    lang = lang || "en";
    currentLang = lang;
    var token = ++runToken;
    root = root || (typeof document !== "undefined" ? document.body : null);
    if (!root) return { engine: "none", translated: 0, total: 0 };
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = lang;
      document.documentElement.dir = RTL[lang] ? "rtl" : "ltr";
    }
    var nodes = collectTextNodes(root, [], lang === "en");
    if (lang === "en") {
      applying = true;
      nodes.forEach(function (n) {
        if (originals && originals.has(n)) n.nodeValue = originals.get(n);
      });
      applying = false;
      setStatus("done", lang);
      return { engine: "restore", translated: 0, total: nodes.length };
    }
    setStatus("translating", lang);
    var engine = await pickEngine(lang);
    var translated = 0;
    applying = true;
    try {
      var srcs = nodes.map(function (node) {
        var src = originals && originals.has(node) ? originals.get(node) : node.nodeValue;
        if (originals && !originals.has(node)) originals.set(node, src);
        return src;
      });
      var outs = null;
      if (typeof engine.translateBatch === "function") {
        /* Batch: dictionary/cache/glossary per string, one worker
           batch for the rest (phone performance). */
        outs = new Array(srcs.length).fill(null);
        var todoIdx = [], todoMasked = [], todoKept = [];
        srcs.forEach(function (src, i) {
          if (!isTranslatable(src)) { outs[i] = src; return; }
          var hit = cacheGet(lang, src);
          if (hit !== null) { outs[i] = hit; return; }
          var dict = dictTranslate(src, lang);
          if (dict !== null) { cacheSet(lang, src, dict); outs[i] = dict; return; }
          var pr = protect(src);
          if (!/[A-Za-z]{2,}/.test(pr.masked.replace(/⟦\d+⟧/g, ""))) { outs[i] = src; return; }
          todoIdx.push(i); todoMasked.push(pr.masked); todoKept.push(pr.kept);
        });
        if (todoMasked.length) {
          var raw = null;
          try { raw = await engine.translateBatch(todoMasked); } catch (e) { raw = null; }
          todoIdx.forEach(function (nodeIdx, j) {
            if (raw && raw[j]) {
              outs[nodeIdx] = restore(raw[j], todoKept[j]);
              cacheSet(lang, srcs[nodeIdx], outs[nodeIdx]);
            } else outs[nodeIdx] = srcs[nodeIdx];
          });
        }
      }
      for (var i = 0; i < nodes.length; i++) {
        if (token !== runToken) break; // language changed mid-run
        var out = outs ? outs[i] : await translateText(srcs[i], lang, engine);
        if (out !== nodes[i].nodeValue) nodes[i].nodeValue = out;
        if (out !== srcs[i]) translated++;
      }
    } finally { applying = false; }
    if (token === runToken) {
      setStatus(engine.engine === "dictionary" ? "unavailable" : "done", lang);
    }
    return { engine: engine.engine, translated: translated, total: nodes.length };
  }

  /* Re-translate SPA re-renders (blog/article/tool views render after
     the language was picked). Debounced; ignores our own writes. */
  var observer = null, debounce = 0;
  function watch() {
    if (observer || typeof MutationObserver === "undefined" ||
        typeof document === "undefined" || !document.body) return;
    observer = new MutationObserver(function () {
      if (applying || currentLang === "en") return;
      clearTimeout(debounce);
      debounce = setTimeout(function () { translatePage(currentLang); }, 250);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  /* Hook into the existing language flow: applyLang() switches the
     chrome; we then translate page content. Choice persistence
     (stackpile_lang_v1) and the picker already exist in
     shell-batch8.js / app-part-10.js and are reused as-is. */
  function install() {
    loadPersisted();
    watch();
    if (typeof global.applyLang === "function" && !global.applyLang.__pageTranslate) {
      var orig = global.applyLang;
      var wrapped = function (code) {
        var r = orig.apply(this, arguments);
        translatePage(code || global.CUR_LANG || "en");
        return r;
      };
      wrapped.__pageTranslate = true;
      global.applyLang = wrapped;
    }
    if (global.CUR_LANG && global.CUR_LANG !== "en") translatePage(global.CUR_LANG);
  }

  var api = {
    translatePage: translatePage,
    translateText: translateText,
    pickEngine: pickEngine,
    dictTranslate: dictTranslate,
    protect: protect,
    restore: restore,
    chunk: chunk,
    isTranslatable: isTranslatable,
    collectTextNodes: collectTextNodes,
    install: install,
    PHRASES: PHRASES,
    _cache: memCache
  };
  global.StackpilePageTranslate = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined" && document.body) install();
  else if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", install);
  }
})(typeof window !== "undefined" ? window : globalThis);
