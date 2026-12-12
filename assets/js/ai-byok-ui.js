/*
 * Stackpile BYOK AI shared UI. Lazy-loaded by BYOK tools AFTER (or instead
 * of) ai-byok.js: loadCore() injects the core on first use.
 *
 * Owner rules baked in here:
 *  - Disclosure badge on every BYOK tool (badgeHtml / provider bar).
 *  - Load the document BEFORE key entry: nothing here gates input behind a
 *    key. The no-key card is inline guidance, never a wall.
 *  - Keys are explicit-save only, session-only by default; this module
 *    never touches localStorage/sessionStorage itself (AiByok owns that)
 *    and never logs keys or content.
 *  - Model output is untrusted: it is escaped first, then a markdown-lite
 *    subset (paragraphs, bold, code spans/blocks, lists, headings) is
 *    applied. Raw HTML and links from the model are never rendered.
 *  - Plain language, cream design classes (act/act2/msg/w-row) + CSS vars
 *    so dark mode follows the site theme; wraps cleanly at 390px.
 *
 * Typical tool wiring:
 *   AiByokUI.loadCore().then(function () {
 *     badgeEl.innerHTML = AiByokUI.badgeHtml(null,
 *       { onDeviceAlternative: { id: "ai-summarize", label: "on-device summariser" } });
 *     var bar = AiByokUI.mountProviderBar(barEl, {
 *       onDeviceAlternative: { id: "ai-summarize", label: "on-device summariser" },
 *       onChange: function (sel) { noKey.update(sel.provider); }
 *     });
 *     var noKey = AiByokUI.mountNoKeyCard(noKeyEl, {
 *       provider: bar.getSelection().provider,
 *       onDeviceAlternative: { id: "ai-summarize", label: "on-device summariser" }
 *     });
 *     runBtn.onclick = function () {
 *       AiByokUI.runChat({ selection: bar.getSelection(), messages: [...],
 *         system: "...", outputEl: outEl, statusEl: statusEl,
 *         stopBtn: stopBtn, confirmThresholdTokens: 20000 });
 *     };
 *   });
 *
 * API:
 *  loadCore() -> Promise<AiByok> (injects assets/js/ai-byok.js?v=__SPV once)
 *  badgeHtml(providerLabel?, {onDeviceAlternative:{id,label}}) -> string
 *  mountProviderBar(el, {onChange, allowModelOverride:true,
 *    provider?, model?, providerIds?, onDeviceAlternative?, showBadge?,
 *    persistChoice?}) -> {getSelection, refresh, destroy, ready}
 *    Initial selection: explicit provider/model opts (per-tool, in-memory)
 *    else AiByok settings defaults. A user change persists as the new
 *    default via AiByok.setSettings unless persistChoice:false or an
 *    explicit per-tool override was supplied. onChange fires on user
 *    changes (and refresh if the selection changed), not on first mount;
 *    read getSelection() for the initial value.
 *  mountNoKeyCard(el, {provider?, onDeviceAlternative?})
 *    -> {refresh, update(providerId), destroy, ready}
 *    Renders nothing when a key exists for the provider (or Ollama).
 *  runChat({selection:{provider,model}, messages, system, temperature,
 *    maxTokens, outputEl, statusEl, stopBtn, confirmThresholdTokens
 *    (default 20000), filename?, onToken?, onDone?, onError?})
 *    -> Promise<{ok:true,text,usage,model,provider,finishReason} |
 *               {ok:false,error:{code,message},partialText,cancelled?}>
 *    Never rejects for provider/user outcomes. Over-threshold sends need
 *    an inline two-step confirm in statusEl before anything is sent.
 *  fileToParts(file, {maxDimension}) -> Promise<part>
 *    image -> {type:"image",mime,dataB64,width,height,note} (canvas
 *    re-encode strips EXIF), pdf -> {type:"pdf",mime,dataB64,filename,
 *    capabilityNote}. Extracting PDF text stays the caller's job.
 *  estimateCostNote(provider, model, tokens) -> string|null
 *    Null unless the core registry carries pricing (it currently does
 *    not); prices are never invented.
 *  renderMarkdownLite(text) -> escaped HTML string (exported for tests).
 */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.AiByokUI = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var SETTINGS_TOOL_ID = "ai-settings";
  var CUSTOM_MODEL = "__custom__";
  var uid = 0;

  // --- small pure helpers -------------------------------------------------
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function core() { return (root && root.AiByok) || null; }
  function isHttpsUrl(u) { return typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u); }
  function toolHref(id) {
    return (typeof id === "string" && /^[a-z0-9][a-z0-9-]*$/i.test(id))
      ? "/tool/" + encodeURIComponent(id) : null;
  }
  function toolLink(id, label, cls) {
    var href = toolHref(id);
    if (!href) return "";
    return '<a' + (cls ? ' class="' + escapeHtml(cls) + '"' : "") +
      ' href="' + escapeHtml(href) + '" data-goto-tool="' + escapeHtml(id) + '">' +
      escapeHtml(label) + "</a>";
  }
  function providerEntry(idOrEntry) {
    if (!idOrEntry) return null;
    if (typeof idOrEntry === "object") return idOrEntry;
    var c = core();
    if (c && typeof c.provider === "function") return c.provider(idOrEntry);
    if (c && c.PROVIDERS && c.PROVIDERS[idOrEntry]) return c.PROVIDERS[idOrEntry];
    return null;
  }
  function providerLabel(idOrLabel) {
    if (!idOrLabel) return null;
    var entry = providerEntry(idOrLabel);
    if (entry && entry.label) return entry.label;
    // A bare id with no core loaded still reads fine capitalised; a label
    // passed by the caller is used as-is (escaped at interpolation).
    return String(idOrLabel);
  }
  function formatTokens(n) {
    if (n == null || !isFinite(n)) return "?";
    return Number(n).toLocaleString("en-IN");
  }

  // --- styles (injected once; site CSS vars carry light/dark) -------------
  var stylesInjected = false;
  function injectStyles() {
    if (stylesInjected || typeof document === "undefined") return;
    if (document.getElementById("ai-byok-ui-style")) { stylesInjected = true; return; }
    var css = [
      ".aib-badge{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;box-sizing:border-box;",
      "background:var(--yellow-soft,#fff6d9);color:var(--ink,#26190e);border:var(--border,2px solid #26190e);",
      "border-radius:14px;padding:9px 13px;font-size:.88rem;font-weight:600;line-height:1.45;margin:0 0 12px}",
      ".aib-badge a{color:var(--ink,#26190e);font-weight:800}",
      ".aib-bar{box-sizing:border-box;background:var(--panel,#fffdf7);color:var(--ink,#26190e);",
      "border:var(--border,2px solid #26190e);border-radius:16px;padding:12px 14px;margin:0 0 12px}",
      ".aib-bar .aib-badge{margin:0 0 10px}",
      ".aib-row{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end}",
      ".aib-field{flex:1 1 150px;min-width:0}",
      ".aib-field label{display:block;font-weight:700;font-size:.85rem;margin:0 0 5px}",
      ".aib-field select,.aib-field input{width:100%;box-sizing:border-box;background:var(--panel,#fffdf7);",
      "color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;",
      "padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}",
      ".aib-custom{margin-top:8px}",
      ".aib-keyline{font-size:.88rem;color:var(--ink-2,#6b5b48);margin:9px 0 0;line-height:1.5;overflow-wrap:anywhere}",
      ".aib-keyline a{color:var(--ink,#26190e);font-weight:800}",
      ".aib-card{box-sizing:border-box;background:var(--panel-2,#f6ecda);color:var(--ink,#26190e);",
      "border:2px dashed var(--ink,#26190e);border-radius:16px;padding:14px 16px;margin:12px 0}",
      ".aib-card h4{margin:0 0 6px;font-size:1rem;font-weight:900}",
      ".aib-card p{margin:0 0 8px;font-size:.92rem;line-height:1.55}",
      ".aib-card .aib-free{font-size:.9rem}",
      ".aib-card a.act,.aib-card a.act2{text-decoration:none;display:inline-flex;align-items:center}",
      "a.act2{background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:var(--border,2px solid #26190e);",
      "border-radius:999px;padding:10px 16px;font-weight:700}",
      ".aib-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}",
      ".aib-out{box-sizing:border-box;overflow-wrap:anywhere;line-height:1.6}",
      ".aib-out p{margin:0 0 10px}.aib-out ul,.aib-out ol{margin:0 0 10px;padding-left:22px}",
      ".aib-out li{margin:0 0 4px}",
      ".aib-out code{font-family:\"IBM Plex Mono\",ui-monospace,monospace;font-size:.88em;",
      "background:var(--code-bg,#f8f1de);color:var(--code-ink,#2a2118);border-radius:5px;padding:1px 5px}",
      ".aib-out pre{background:var(--code-bg,#f8f1de);color:var(--code-ink,#2a2118);border-radius:12px;",
      "padding:12px;overflow:auto;margin:0 0 10px}",
      ".aib-out pre code{background:none;padding:0}",
      ".aib-out h3,.aib-out h4{margin:14px 0 6px}",
      ".aib-partial{font-style:italic;color:var(--ink-2,#6b5b48)}",
      ".aib-confirm{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}",
      "@media (max-width:480px){.aib-field{flex:1 1 100%}.aib-badge,.aib-card{font-size:.9rem}}"
    ].join("");
    var style = document.createElement("style");
    style.id = "ai-byok-ui-style";
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
    stylesInjected = true;
  }

  // --- loadCore -------------------------------------------------------------
  var corePromise = null;
  function loadCore(opts) {
    var existing = core();
    if (existing) return Promise.resolve(existing);
    if (corePromise) return corePromise;
    if (typeof document === "undefined") {
      return Promise.reject(new Error("AI core can only load in a browser."));
    }
    var src = (opts && opts.src) || "assets/js/ai-byok.js";
    if (!(opts && opts.src) && root && root.__SPV) {
      src += "?v=" + encodeURIComponent(String(root.__SPV));
    }
    corePromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = function () {
        var loaded = core();
        if (loaded) resolve(loaded);
        else {
          corePromise = null;
          var err = new Error("The AI core loaded but did not start. Reload the page and try again.");
          err.code = "core-load-failed";
          reject(err);
        }
      };
      script.onerror = function () {
        corePromise = null; // allow a later retry
        var err = new Error("Could not load the AI core (" + src + "). Check your connection and try again.");
        err.code = "core-load-failed";
        reject(err);
      };
      (document.head || document.documentElement).appendChild(script);
    });
    return corePromise;
  }

  // --- disclosure badge -------------------------------------------------------
  function badgeHtml(provider, opts) {
    // Overload: badgeHtml({providerLabel, onDeviceAlternative})
    if (provider && typeof provider === "object" && !provider.id && !provider.label) {
      opts = provider;
      provider = opts.providerLabel || opts.provider || null;
    }
    opts = opts || {};
    var label = providerLabel(provider);
    var text = label
      ? "Uses your API key — content goes to " + label + ", not to Stackpile."
      : "Uses your API key — content goes to the provider you choose, not to Stackpile.";
    var html = '<p class="aib-badge" role="note"><span>' + escapeHtml(text) + "</span> " +
      toolLink(SETTINGS_TOOL_ID, "AI Settings");
    var alt = opts.onDeviceAlternative;
    if (alt && alt.id) {
      var altLink = toolLink(alt.id, alt.label || "Use the on-device version instead");
      if (altLink) html += "<span>Prefer nothing leaves this device? " + altLink + "</span>";
    }
    return html + "</p>";
  }

  // --- markdown-lite (escape first; no raw HTML, no model links) -------------
  function inlineLite(escaped) {
    // Code spans first, held aside so ** inside code stays literal.
    var codes = [];
    var s = escaped.replace(/`([^`\n]+)`/g, function (_, code) {
      codes.push("<code>" + code + "</code>");
      return "\u0000" + (codes.length - 1) + "\u0000";
    });
    s = s.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/__([^_\n]+)__/g, "<strong>$1</strong>");
    s = s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return codes[Number(i)] || ""; });
    return s;
  }
  function renderMarkdownLite(text) {
    var lines = String(text == null ? "" : text).replace(/\r\n?/g, "\n").split("\n");
    var html = [], para = [], list = null, inCode = false, codeLines = [];
    function flushPara() {
      if (para.length) {
        html.push("<p>" + inlineLite(escapeHtml(para.join("\n"))).replace(/\n/g, "<br>") + "</p>");
        para = [];
      }
    }
    function flushList() {
      if (list) {
        html.push("<" + list.tag + ">" + list.items.map(function (item) {
          return "<li>" + inlineLite(escapeHtml(item)) + "</li>";
        }).join("") + "</" + list.tag + ">");
        list = null;
      }
    }
    function flushCode() {
      html.push("<pre><code>" + escapeHtml(codeLines.join("\n")) + "</code></pre>");
      codeLines = [];
    }
    lines.forEach(function (line) {
      if (/^\s*```/.test(line)) {
        if (inCode) { flushCode(); inCode = false; }
        else { flushPara(); flushList(); inCode = true; }
        return;
      }
      if (inCode) { codeLines.push(line); return; }
      if (!line.trim()) { flushPara(); flushList(); return; }
      var heading = line.match(/^\s*(#{1,4})\s+(.*)$/);
      if (heading) {
        flushPara(); flushList();
        var tag = heading[1].length <= 2 ? "h3" : "h4";
        html.push("<" + tag + ">" + inlineLite(escapeHtml(heading[2].trim())) + "</" + tag + ">");
        return;
      }
      var bullet = line.match(/^\s*[-*+]\s+(.*)$/);
      var numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (bullet || numbered) {
        flushPara();
        var want = bullet ? "ul" : "ol";
        if (!list || list.tag !== want) { flushList(); list = { tag: want, items: [] }; }
        list.items.push((bullet || numbered)[1]);
        return;
      }
      flushList();
      para.push(line);
    });
    if (inCode) flushCode(); // unterminated fence mid-stream still renders safely
    flushPara(); flushList();
    return html.join("");
  }

  // --- cost note (never invent prices) -----------------------------------------
  function estimateCostNote(provider, model, tokens) {
    var entry = providerEntry(provider);
    if (!entry || !Array.isArray(entry.curatedModels)) return null;
    var found = null;
    entry.curatedModels.forEach(function (m) { if (m.id === model) found = m; });
    if (!found) return null;
    var inRate = found.inputPricePer1kUsd != null ? found.inputPricePer1kUsd
      : found.priceInPer1kUsd != null ? found.priceInPer1kUsd : null;
    var outRate = found.outputPricePer1kUsd != null ? found.outputPricePer1kUsd
      : found.priceOutPer1kUsd != null ? found.priceOutPer1kUsd : null;
    if (inRate == null && outRate == null) return null;
    var input = typeof tokens === "number" ? tokens
      : (tokens && tokens.inputTokens) || 0;
    var output = (tokens && typeof tokens === "object" && tokens.outputTokens) || 0;
    var cost = (input / 1000) * (inRate || 0) + (output / 1000) * (outRate || 0);
    return "Rough cost at listed prices: about $" + cost.toFixed(4) +
      " (estimate only — your provider bill is the source of truth).";
  }

  // --- provider bar --------------------------------------------------------------
  function sortedProviders(c, providerIds) {
    var list = (c.PROVIDERS || []).slice();
    if (Array.isArray(providerIds) && providerIds.length) {
      list = list.filter(function (p) { return providerIds.indexOf(p.id) !== -1; });
    }
    function ready(p) { return p.id === "ollama" || (c.hasKey && c.hasKey(p.id)); }
    return list.filter(ready).concat(list.filter(function (p) { return !ready(p); }));
  }
  function mountProviderBar(el, opts) {
    opts = opts || {};
    injectStyles();
    var idSuffix = ++uid;
    var state = { provider: opts.provider || null, model: opts.model || null };
    var destroyed = false;
    var persistChoice = opts.persistChoice != null
      ? !!opts.persistChoice
      : !(opts.provider || opts.model); // per-tool override stays in memory
    if (el) el.innerHTML = '<div class="aib-bar"><p class="msg">Loading AI options…</p></div>';

    function getSelection() {
      return { provider: state.provider, model: state.model };
    }
    function notify() {
      if (typeof opts.onChange === "function") {
        try { opts.onChange(getSelection()); } catch (e) { /* caller bug must not break the bar */ }
      }
    }
    function persist() {
      var c = core();
      if (!persistChoice || !c || !state.provider) return;
      var patch = { defaultProvider: state.provider, perProviderModel: {} };
      if (state.model) patch.perProviderModel[state.provider] = state.model;
      try { c.setSettings(patch); } catch (e) { /* settings are best-effort */ }
    }

    function render() {
      var c = core();
      if (!el || destroyed) return;
      if (!c) {
        el.innerHTML = '<div class="aib-bar"><p class="msg err">AI options could not load. ' +
          "Reload the page and try again.</p></div>";
        return;
      }
      var settings = {};
      try { settings = c.getSettings() || {}; } catch (e) { settings = {}; }
      var providers = sortedProviders(c, opts.providerIds);
      if (!providers.length) {
        el.innerHTML = '<div class="aib-bar"><p class="msg err">No AI providers are available for this tool.</p></div>';
        return;
      }
      if (!state.provider || !providers.some(function (p) { return p.id === state.provider; })) {
        // No saved default: a keyed provider first (sorted order), else
        // the first non-Ollama provider — Ollama needs a local install,
        // so it should never be the silent default for a new user.
        var fallback = providers.filter(function (p) {
          return p.id !== "ollama" && c.hasKey && c.hasKey(p.id);
        })[0] || providers.filter(function (p) { return p.id !== "ollama"; })[0] ||
          providers[0];
        state.provider = (settings.defaultProvider &&
          providers.some(function (p) { return p.id === settings.defaultProvider; }))
          ? settings.defaultProvider : fallback.id;
        state.model = null;
      }
      var entry = providerEntry(state.provider) || providers[0];
      var curated = (c.allModels ? c.allModels(entry.id) : entry.curatedModels) || [];
      if (!state.model) {
        state.model = (settings.perProviderModel && settings.perProviderModel[entry.id]) ||
          (settings.defaultProvider === entry.id ? settings.defaultModel : null) ||
          (curated[0] && curated[0].id) || "";
      }
      var isCustom = !!state.model && !curated.some(function (m) { return m.id === state.model; });
      var allowOverride = opts.allowModelOverride !== false;

      var providerOptions = providers.map(function (p) {
        var ready = p.id === "ollama" || (c.hasKey && c.hasKey(p.id));
        var suffix = p.id === "ollama" ? " (local, no key)"
          : ready ? " (key saved)" : p.freeTier ? " (free tier)" : "";
        return '<option value="' + escapeHtml(p.id) + '"' +
          (p.id === state.provider ? " selected" : "") + ">" +
          escapeHtml(p.label + suffix) + "</option>";
      }).join("");
      var modelOptions = curated.map(function (m) {
        var bits = [];
        if (m.vision) bits.push("images");
        if (m.pdf) bits.push("PDF");
        if (m.contextK) bits.push(m.contextK + "k context");
        return '<option value="' + escapeHtml(m.id) + '"' +
          (!isCustom && m.id === state.model ? " selected" : "") + ">" +
          escapeHtml(m.label + (bits.length ? " · " + bits.join(" · ") : "")) + "</option>";
      }).join("") +
        '<option value="' + CUSTOM_MODEL + '"' + (isCustom ? " selected" : "") +
        ">Custom model ID…</option>";

      var keyLine;
      if (entry.id === "ollama") {
        keyLine = "No key needed — Ollama runs on your own computer, so nothing leaves it. " +
          toolLink(SETTINGS_TOOL_ID, "AI Settings");
      } else if (c.hasKey && c.hasKey(entry.id)) {
        var masked = c.maskedKey ? c.maskedKey(entry.id) : null;
        var where = c.keyPersistence ? c.keyPersistence(entry.id) : null;
        keyLine = "Using your saved " + escapeHtml(entry.label) + " key" +
          (masked ? " (" + escapeHtml(masked) + ")" : "") +
          (where === "device" ? ", remembered on this device" :
           where === "session" ? ", for this session only" : "") +
          " — the same key every BYOK tool here reuses. " +
          toolLink(SETTINGS_TOOL_ID, "Change it in AI Settings");
      } else {
        keyLine = "No key saved for " + escapeHtml(entry.label) + " yet. " +
          "You can load your document first — add a key when you are ready to run. " +
          toolLink(SETTINGS_TOOL_ID, "Open AI Settings");
      }

      el.innerHTML =
        '<div class="aib-bar">' +
        (opts.showBadge === false ? "" : badgeHtml(entry.label, opts)) +
        '<div class="aib-row">' +
          '<div class="aib-field"><label for="aib-prov-' + idSuffix + '">AI provider</label>' +
          '<select id="aib-prov-' + idSuffix + '" data-aib="provider">' + providerOptions + "</select></div>" +
          '<div class="aib-field"><label for="aib-model-' + idSuffix + '">Model</label>' +
          '<select id="aib-model-' + idSuffix + '" data-aib="model"' +
          (allowOverride ? "" : " disabled") + ">" + modelOptions + "</select>" +
          '<div class="aib-custom" data-aib="custom-wrap"' + (isCustom && allowOverride ? "" : " hidden") + ">" +
          '<label for="aib-custom-' + idSuffix + '">Custom model ID</label>' +
          '<input type="text" id="aib-custom-' + idSuffix + '" data-aib="custom" ' +
          'autocomplete="off" spellcheck="false" placeholder="e.g. model-name" value="' +
          escapeHtml(isCustom ? state.model : "") + '"></div></div>' +
        "</div>" +
        (allowOverride ? "" : '<p class="aib-keyline">Model is set in AI Settings for this tool.</p>') +
        '<p class="aib-keyline" data-aib="keyline">' + keyLine + "</p>" +
        (allowOverride && (entry.id === "ollama" || (c.hasKey && c.hasKey(entry.id)))
          ? '<p class="aib-keyline"><button type="button" class="act2" data-aib="fetch-models">Fetch all ' +
            escapeHtml(entry.label) + " models</button> " +
            '<span data-aib="fetch-status">' + curated.length + " models listed — fetch loads every model your key can use.</span></p>"
          : "") +
        "</div>";

      var provSel = el.querySelector('[data-aib="provider"]');
      var modelSel = el.querySelector('[data-aib="model"]');
      var customWrap = el.querySelector('[data-aib="custom-wrap"]');
      var customInput = el.querySelector('[data-aib="custom"]');
      provSel.addEventListener("change", function () {
        state.provider = provSel.value;
        state.model = null; // re-derive from settings/curated for the new provider
        render();
        persist();
        notify();
      });
      modelSel.addEventListener("change", function () {
        if (modelSel.value === CUSTOM_MODEL) {
          customWrap.hidden = false;
          state.model = customInput.value.trim();
          customInput.focus();
          return; // wait for a real ID before persisting/notifying
        }
        customWrap.hidden = true;
        state.model = modelSel.value;
        persist();
        notify();
      });
      var fetchBtn = el.querySelector('[data-aib="fetch-models"]');
      if (fetchBtn) fetchBtn.addEventListener("click", function () {
        var status = el.querySelector('[data-aib="fetch-status"]');
        fetchBtn.disabled = true;
        if (status) status.textContent = "Fetching from " + entry.label + " with your key…";
        c.listModels(entry.id).then(function (models) {
          if (models.fallback) {
            fetchBtn.disabled = false;
            if (status) status.textContent = "Could not fetch full list (" +
              ((models.error && models.error.message) || "provider did not answer") +
              "). Curated + custom ID still work.";
            return;
          }
          render(); notify();
        }).catch(function () {
          fetchBtn.disabled = false;
          if (status) status.textContent = "Fetch failed. Curated + custom ID still work.";
        });
      });
      customInput.addEventListener("change", function () {
        state.model = customInput.value.trim();
        if (state.model) { persist(); notify(); }
      });
    }

    var onKeysChanged = function () { if (!destroyed) render(); };
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("stackpile:ai-keys-changed", onKeysChanged);
    }
    var ready = loadCore().then(function () { render(); return getSelection(); })
      .catch(function () { render(); return getSelection(); });
    return {
      getSelection: getSelection,
      ready: ready,
      refresh: function () {
        var before = JSON.stringify(getSelection());
        return loadCore().then(function () {
          render();
          if (JSON.stringify(getSelection()) !== before) notify();
          return getSelection();
        }).catch(function () { render(); return getSelection(); });
      },
      destroy: function () {
        destroyed = true;
        if (typeof window !== "undefined" && window.removeEventListener) {
          window.removeEventListener("stackpile:ai-keys-changed", onKeysChanged);
        }
        if (el) el.innerHTML = "";
      }
    };
  }

  // --- no-key card -----------------------------------------------------------------
  function mountNoKeyCard(el, opts) {
    opts = opts || {};
    injectStyles();
    var providerId = opts.provider || opts.providerId || null;
    var destroyed = false;

    function render() {
      var c = core();
      if (!el || destroyed) return;
      if (!c) { el.innerHTML = ""; return; }
      var settings = {};
      try { settings = c.getSettings() || {}; } catch (e) { settings = {}; }
      var entry = providerEntry(providerId || settings.defaultProvider);
      if (entry && (entry.id === "ollama" || (c.hasKey && c.hasKey(entry.id)))) {
        el.innerHTML = ""; // key present: card has no job
        return;
      }
      var label = entry ? entry.label : null;
      var freeLinks = ["gemini", "openrouter", "groq"].map(function (id) {
        var p = providerEntry(id);
        if (!p || !isHttpsUrl(p.getKeyUrl)) return "";
        return '<a href="' + escapeHtml(p.getKeyUrl) + '" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(p.label) + "</a>";
      }).filter(Boolean).join(", ");
      var getKeyBtn = entry && isHttpsUrl(entry.getKeyUrl)
        ? '<a class="act" href="' + escapeHtml(entry.getKeyUrl) +
          '" target="_blank" rel="noopener noreferrer">Get a ' + escapeHtml(label) + " key</a>"
        : "";
      var alt = opts.onDeviceAlternative;
      var altLink = alt && alt.id
        ? toolLink(alt.id, alt.label || "Use the on-device version instead", "act2") : "";
      el.innerHTML =
        '<div class="aib-card" role="note">' +
        "<h4>Add your own API key to run this</h4>" +
        "<p>This tool runs on <strong>your</strong> key: your content goes straight from " +
        "this browser to " + escapeHtml(label || "the provider you choose") +
        ". Stackpile never sees your key or your content, and there is no Stackpile account or bill.</p>" +
        "<p><strong>Session-only is the default</strong> in AI Settings — the key is forgotten " +
        "when you close the tab. Remembering it on this device is optional and only happens " +
        "if you choose it and press save.</p>" +
        (freeLinks
          ? '<p class="aib-free">Free tiers to start with: ' + freeLinks +
            " (free tiers have rate limits; check each provider's terms).</p>"
          : "") +
        "<p>Your document stays loaded above — nothing is sent anywhere until you add a key " +
        "and press run.</p>" +
        '<div class="aib-actions">' + getKeyBtn +
        toolLink(SETTINGS_TOOL_ID, "Open AI Settings", "act2") + altLink + "</div>" +
        (entry && entry.id !== "ollama"
          ? '<details class="aib-inline-add"><summary>Add your ' +
            escapeHtml(label) + ' key here — saved once, reused by every BYOK tool</summary>' +
            '<div class="aib-row" style="margin-top:8px"><div class="aib-field">' +
            '<label>' + escapeHtml(label) + ' API key</label>' +
            '<input type="password" data-aib="inline-key" autocomplete="off" ' +
            'autocapitalize="off" spellcheck="false" placeholder="' +
            escapeHtml(entry.keyHint || "Paste your key") + '"></div></div>' +
            '<label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:.9rem">' +
            '<input type="checkbox" data-aib="inline-remember"> Remember on this device ' +
            '(off = this session only)</label>' +
            '<div class="aib-actions"><button type="button" class="act" ' +
            'data-aib="inline-save">Save key</button>' +
            '<span data-aib="inline-status" role="status"></span></div>' +
            '<p style="margin:8px 0 0;font-size:.88rem">Stored only in this browser, ' +
            'sent only to ' + escapeHtml(label) + ' when you run a tool. ' +
            'Manage or remove it any time in AI Settings.</p></details>'
          : "") +
        "</div>";
      var saveBtn = el.querySelector('[data-aib="inline-save"]');
      if (saveBtn && entry) {
        saveBtn.addEventListener("click", function () {
          var input = el.querySelector('[data-aib="inline-key"]');
          var remember = el.querySelector('[data-aib="inline-remember"]');
          var status = el.querySelector('[data-aib="inline-status"]');
          var typed = input ? input.value.trim() : "";
          if (!typed) {
            if (status) status.textContent = "Paste a key first — nothing was saved.";
            return;
          }
          var coreNow = core();
          if (!coreNow || !coreNow.saveKey) return;
          coreNow.saveKey(entry.id, typed,
            { persist: !!(remember && remember.checked) });
          if (input) input.value = "";
          if (typeof opts.onSaved === "function") {
            try { opts.onSaved(entry.id); } catch (e) { /* caller bug */ }
          }
          render(); // key now exists: card clears itself
        });
      }
    }

    var onKeysChanged = function () { if (!destroyed) render(); };
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("stackpile:ai-keys-changed", onKeysChanged);
    }
    var ready = loadCore().then(function () { render(); }).catch(function () { render(); });
    return {
      ready: ready,
      refresh: function () {
        return loadCore().then(render).catch(render);
      },
      update: function (nextProviderId) {
        providerId = nextProviderId || null;
        render();
      },
      destroy: function () {
        destroyed = true;
        if (typeof window !== "undefined" && window.removeEventListener) {
          window.removeEventListener("stackpile:ai-keys-changed", onKeysChanged);
        }
        if (el) el.innerHTML = "";
      }
    };
  }

  // --- error guidance ----------------------------------------------------------------
  function errorGuidance(code, label) {
    var who = label || "The provider";
    switch (code) {
      case "no-key":
        return "Add your own key in AI Settings, then run again. Your document stays loaded.";
      case "invalid-key":
        return "Check the key is complete and still active, then update it in AI Settings.";
      case "quota":
        return "Your " + who + " quota is used up. Wait for it to reset, check your plan limits, or switch provider.";
      case "credit":
        return "This " + who + " account has no credit left. Add credit in the provider's billing page, then retry — or switch to a free-tier provider.";
      case "rate-limit":
        return who + " is rate-limiting this key. Wait a minute and retry; free tiers limit sooner.";
      case "context-too-long":
        return "This is too long for the model. Shorten it, split it into parts (chunking), or pick a model with a larger context.";
      case "blocked":
        return who + " blocked this under its safety policy. Rephrase, remove the flagged part, or switch provider.";
      case "cors-or-network":
        return "Possible causes: no connection, an ad-blocker or VPN, the provider being down, or the browser being blocked from calling " +
          who + " directly (CORS). Check your connection, try again, or switch provider. Your key was not sent anywhere except " + who + ".";
      case "model-not-found":
        return "That model is not available for this key. Pick one from the model list.";
      case "timeout":
        return who + " did not respond in time. Check your connection and try again.";
      case "aborted":
        return "You stopped this run. Any partial answer above is kept.";
      case "core-load-failed":
        return "Reload the page and try again.";
      default:
        return "Try again, or switch model or provider. If it keeps failing, check the provider's status page.";
    }
  }
  function errorHtml(err, label) {
    var code = (err && err.code) || "provider-error";
    var message = (err && err.message) || "Something went wrong.";
    var settings = (code === "invalid-key" || code === "no-key")
      ? " " + toolLink(SETTINGS_TOOL_ID, "Open AI Settings") : "";
    return '<span class="aib-error" data-aib-error="' + escapeHtml(code) + '">' +
      escapeHtml(message) + " " + escapeHtml(errorGuidance(code, label)) + settings + "</span>";
  }

  // --- runChat -------------------------------------------------------------------------
  function estimateMessageTokens(c, messages, system) {
    var text = system ? String(system) + "\n" : "";
    var attachments = 0;
    (messages || []).forEach(function (m) {
      if (!m) return;
      if (typeof m.content === "string") text += m.content + "\n";
      if (typeof m.text === "string") text += m.text + "\n";
      (m.parts || []).forEach(function (p) {
        if (!p) return;
        if (p.type === "text") text += (p.text || "") + "\n";
        else attachments += 1;
      });
    });
    var tokens = c && c.estimateTokens ? c.estimateTokens(text) : Math.ceil(text.length / 4);
    return { tokens: tokens, attachments: attachments };
  }

  function runChat(opts) {
    opts = opts || {};
    injectStyles();
    var selection = typeof opts.selection === "string"
      ? { provider: opts.selection, model: opts.model }
      : (opts.selection || { provider: opts.provider, model: opts.model });
    var outputEl = opts.outputEl || null;
    var statusEl = opts.statusEl || null;
    if (!statusEl && outputEl && outputEl.parentNode && typeof document !== "undefined") {
      statusEl = document.createElement("p");
      statusEl.className = "msg";
      statusEl.setAttribute("role", "status");
      outputEl.parentNode.insertBefore(statusEl, outputEl.nextSibling);
    }
    function setStatus(html, cls) {
      if (!statusEl) return;
      statusEl.className = "msg" + (cls ? " " + cls : "");
      statusEl.innerHTML = html;
    }
    if (outputEl && outputEl.dataset && outputEl.dataset.aibRunning === "1") {
      return Promise.resolve({
        ok: false, partialText: "",
        error: { code: "busy", message: "A run is already in progress. Stop it before starting another." }
      });
    }

    return loadCore().then(function (c) {
      var entry = providerEntry(selection.provider);
      var label = entry ? entry.label : providerLabel(selection.provider);
      var estimate = estimateMessageTokens(c, opts.messages, opts.system);
      var threshold = opts.confirmThresholdTokens != null
        ? opts.confirmThresholdTokens : 20000;

      function confirmStep() {
        if (!(estimate.tokens > threshold)) return Promise.resolve(true);
        if (!statusEl) return Promise.resolve(false);
        return new Promise(function (resolve) {
          var cost = estimateCostNote(selection.provider, selection.model, estimate.tokens);
          setStatus(
            "This will send about <strong>" + formatTokens(estimate.tokens) +
            " tokens</strong> (rough estimate" +
            (estimate.attachments ? "; attachments not counted" : "") + ") to " +
            escapeHtml(label || "the provider") + " using your key." +
            (cost ? " " + escapeHtml(cost) : "") +
            ' <span class="aib-confirm">' +
            '<button type="button" class="act" data-aib="confirm-send">Send anyway</button>' +
            '<button type="button" class="act2" data-aib="confirm-cancel">Cancel</button></span>',
            "");
          var send = statusEl.querySelector('[data-aib="confirm-send"]');
          var cancel = statusEl.querySelector('[data-aib="confirm-cancel"]');
          send.addEventListener("click", function () { resolve(true); });
          cancel.addEventListener("click", function () { resolve(false); });
          send.focus();
        });
      }

      return confirmStep().then(function (confirmed) {
        if (!confirmed) {
          setStatus("Nothing was sent.", "");
          return {
            ok: false, cancelled: true, partialText: "",
            error: { code: "aborted", message: "Send cancelled before anything was sent." }
          };
        }
        return execute(c, entry, label, estimate);
      });
    }).catch(function (err) {
      setStatus(errorHtml(err, null), "err");
      if (typeof opts.onError === "function") { try { opts.onError(err); } catch (e) {} }
      return {
        ok: false, partialText: "",
        error: { code: (err && err.code) || "core-load-failed",
                 message: (err && err.message) || "Could not load the AI core." }
      };
    });

    function execute(c, entry, label, estimate) {
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var rawText = "";
      var renderQueued = false;
      var toolbar = ensureToolbar(outputEl);
      var stopBtn = opts.stopBtn || (toolbar && toolbar.querySelector('[data-aib="stop"]'));
      var ownStop = !opts.stopBtn && !!stopBtn;
      var externalSignal = opts.signal || null;

      function renderOutput(partialLabel) {
        if (!outputEl) return;
        outputEl.classList.add("aib-out");
        outputEl.innerHTML = renderMarkdownLite(rawText) +
          (partialLabel ? '<p class="aib-partial">' + escapeHtml(partialLabel) + "</p>" : "");
      }
      function queueRender() {
        if (renderQueued) return;
        renderQueued = true;
        var flush = function () { renderQueued = false; renderOutput(null); };
        if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(flush);
        else setTimeout(flush, 50);
      }
      function onStop() { if (controller) controller.abort(); }
      function onExternalAbort() { onStop(); }
      if (stopBtn) {
        stopBtn.hidden = false;
        stopBtn.disabled = false;
        stopBtn.addEventListener("click", onStop);
      }
      if (externalSignal && externalSignal.addEventListener) {
        if (externalSignal.aborted) onStop();
        else externalSignal.addEventListener("abort", onExternalAbort);
      }
      if (outputEl && outputEl.dataset) outputEl.dataset.aibRunning = "1";
      if (toolbar) toolbar.hidden = true;
      rawText = "";
      renderOutput(null);
      var cost = estimateCostNote(selection.provider, selection.model, estimate.tokens);
      setStatus("Sending about " + formatTokens(estimate.tokens) + " tokens (rough estimate" +
        (estimate.attachments ? "; attachments not counted" : "") + ") to " +
        escapeHtml(label || "the provider") +
        (selection.model ? " (" + escapeHtml(selection.model) + ")" : "") + "…" +
        (cost ? " " + escapeHtml(cost) : ""), "");

      function cleanup() {
        if (outputEl && outputEl.dataset) delete outputEl.dataset.aibRunning;
        if (stopBtn) {
          stopBtn.removeEventListener("click", onStop);
          if (ownStop) stopBtn.hidden = true;
          else stopBtn.disabled = true;
        }
        if (externalSignal && externalSignal.removeEventListener) {
          externalSignal.removeEventListener("abort", onExternalAbort);
        }
      }
      function showToolbar() {
        if (!toolbar) return;
        toolbar.hidden = !rawText;
        var copyBtn = toolbar.querySelector('[data-aib="copy"]');
        var dlBtn = toolbar.querySelector('[data-aib="download"]');
        copyBtn.onclick = function () { copyText(rawText, copyBtn); };
        dlBtn.onclick = function () {
          downloadText(rawText, opts.filename || opts.downloadName || "ai-output.txt");
        };
      }

      return c.chat({
        provider: selection.provider,
        model: selection.model,
        messages: opts.messages,
        system: opts.system,
        temperature: opts.temperature,
        maxTokens: opts.maxTokens,
        signal: controller ? controller.signal : externalSignal,
        timeoutMs: opts.timeoutMs,
        baseUrl: opts.baseUrl,
        onToken: function (textSoFar) {
          rawText = String(textSoFar == null ? "" : textSoFar);
          queueRender();
          if (typeof opts.onToken === "function") {
            try { opts.onToken(rawText); } catch (e) {}
          }
        },
        onUsage: opts.onUsage
      }).then(function (result) {
        cleanup();
        rawText = String((result && result.text) || rawText || "");
        renderOutput(null);
        showToolbar();
        var usage = result && result.usage;
        var usageLine;
        if (usage && (usage.inputTokens != null || usage.outputTokens != null)) {
          usageLine = "Done · " + formatTokens(usage.inputTokens) + " in / " +
            formatTokens(usage.outputTokens) + " out tokens · " +
            (typeof usage.costUsd === "number"
              ? "$" + usage.costUsd.toFixed(usage.costUsd < 0.01 ? 4 : 2)
              : "cost not reported by provider");
        } else {
          usageLine = "Done · usage not reported by provider · cost not reported by provider";
        }
        setStatus(escapeHtml(usageLine), "ok");
        var done = {
          ok: true, text: rawText, usage: usage || null,
          model: (result && result.model) || selection.model || null,
          provider: (result && result.provider) || selection.provider,
          finishReason: (result && result.finishReason) || null
        };
        if (typeof opts.onDone === "function") { try { opts.onDone(done); } catch (e) {} }
        return done;
      }).catch(function (err) {
        cleanup();
        if (err && typeof err.partialText === "string" && err.partialText) {
          rawText = err.partialText;
        }
        var code = (err && err.code) || "provider-error";
        renderOutput(rawText
          ? (code === "aborted" ? "Stopped — partial answer above."
             : "Partial answer above — the run did not finish.")
          : null);
        showToolbar();
        setStatus(errorHtml(err, label), "err");
        if (typeof opts.onError === "function") { try { opts.onError(err); } catch (e) {} }
        return {
          ok: false, cancelled: code === "aborted", partialText: rawText,
          error: { code: code, message: (err && err.message) || "Something went wrong." }
        };
      });
    }
  }

  function ensureToolbar(outputEl) {
    if (!outputEl || !outputEl.parentNode || typeof document === "undefined") return null;
    var next = outputEl.nextElementSibling;
    // The auto-created status <p> may sit between output and toolbar.
    var probe = next;
    for (var i = 0; i < 3 && probe; i++) {
      if (probe.dataset && probe.dataset.aibToolbar === "1") return probe;
      probe = probe.nextElementSibling;
    }
    var bar = document.createElement("div");
    bar.className = "aib-actions w-row";
    bar.dataset.aibToolbar = "1";
    bar.hidden = true;
    bar.innerHTML =
      '<button type="button" class="act2" data-aib="copy">Copy output</button>' +
      '<button type="button" class="act2" data-aib="download">Download .txt</button>' +
      '<button type="button" class="act2" data-aib="stop" hidden>Stop</button>';
    outputEl.parentNode.insertBefore(bar, outputEl.nextSibling);
    return bar;
  }
  function copyText(text, btn) {
    function done(ok) {
      if (!btn) return;
      var original = btn.textContent;
      btn.textContent = ok ? "Copied" : "Copy failed — select the text manually";
      setTimeout(function () { btn.textContent = original; }, 1800);
    }
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); },
        function () { done(fallbackCopy(text)); });
    } else done(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function downloadText(text, filename) {
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = String(filename || "ai-output.txt").replace(/[^\w.\- ]+/g, "_");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // --- file helpers ----------------------------------------------------------------------
  function bytesToB64(bytes) {
    var binary = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }
  function unsupportedFile(message) {
    var err = new Error(message);
    err.code = "unsupported-file";
    return err;
  }
  function fileToPdfPart(file) {
    return file.arrayBuffer().then(function (buffer) {
      return {
        type: "pdf",
        mime: "application/pdf",
        dataB64: bytesToB64(new Uint8Array(buffer)),
        filename: file.name || "document.pdf",
        capabilityNote: "Only some providers accept a PDF file directly " +
          "(Gemini, Claude, OpenAI, OpenRouter). For the others, extract " +
          "the PDF text first and send that instead."
      };
    });
  }
  function loadImageBitmap(file) {
    if (typeof createImageBitmap !== "undefined") {
      // imageOrientation honours EXIF rotation before we strip metadata.
      return createImageBitmap(file, { imageOrientation: "from-image" })
        .catch(function () { return createImageBitmap(file); });
    }
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(unsupportedFile("That image could not be read. Try a JPG, PNG or WebP."));
      };
      img.src = url;
    });
  }
  function fileToImagePart(file, opts) {
    opts = opts || {};
    var maxDimension = Math.max(64, opts.maxDimension || opts.maxDim || 1568);
    return loadImageBitmap(file).then(function (bitmap) {
      var width = bitmap.width, height = bitmap.height;
      if (!width || !height) throw unsupportedFile("That image could not be read.");
      var scale = Math.min(1, maxDimension / Math.max(width, height));
      var outW = Math.max(1, Math.round(width * scale));
      var outH = Math.max(1, Math.round(height * scale));
      var canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      var ctx = canvas.getContext("2d");
      // White backdrop so transparent PNGs do not turn black as JPEG.
      var keepPng = /png/i.test(file.type || "") && opts.format !== "jpeg";
      if (!keepPng) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, outW, outH); }
      ctx.drawImage(bitmap, 0, 0, outW, outH);
      if (bitmap.close) bitmap.close();
      var mime = keepPng ? "image/png" : "image/jpeg";
      var dataUrl = canvas.toDataURL(mime, opts.quality != null ? opts.quality : 0.88);
      return {
        type: "image",
        mime: mime,
        dataB64: dataUrl.slice(dataUrl.indexOf(",") + 1),
        width: outW,
        height: outH,
        note: "Re-encoded in your browser before sending, which strips " +
          "photo metadata such as location (EXIF)."
      };
    });
  }
  function fileToParts(file, opts) {
    if (!file) return Promise.reject(unsupportedFile("No file was given."));
    var type = file.type || "";
    var name = file.name || "";
    if (type === "application/pdf" || /\.pdf$/i.test(name)) return fileToPdfPart(file);
    if (/^image\//.test(type) || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(name)) {
      return fileToImagePart(file, opts);
    }
    return Promise.reject(unsupportedFile(
      "Only image and PDF files can be attached this way. For other files, paste the text instead."));
  }

  return {
    loadCore: loadCore,
    badgeHtml: badgeHtml,
    mountProviderBar: mountProviderBar,
    mountNoKeyCard: mountNoKeyCard,
    runChat: runChat,
    fileToParts: fileToParts,
    fileToImagePart: fileToImagePart,
    fileToPdfPart: fileToPdfPart,
    estimateCostNote: estimateCostNote,
    renderMarkdownLite: renderMarkdownLite,
    markdownLite: renderMarkdownLite,
    errorGuidance: errorGuidance,
    escapeHtml: escapeHtml,
    SETTINGS_TOOL_ID: SETTINGS_TOOL_ID
  };
});
