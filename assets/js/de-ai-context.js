/*
 * Stackpile DE tools: "Send context to AI" panel.
 *
 * Deterministic tool output stays primary. This panel is an optional
 * layer on top: it assembles the tool name/description, the current
 * inputs (main input + extras field values), the deterministic output
 * if present, and the user's editable business context into a prompt
 * the user previews verbatim before anything is sent.
 *
 * Privacy rules (same BYOK contract as ai-byok.js / ai-byok-ui.js,
 * reused exactly, never weakened):
 *  - Nothing is sent automatically. Sending happens only on an explicit
 *    click of "Send to AI", after the exact prompt has been previewed.
 *  - The send path is AiByokUI.runChat -> AiByok.chat: the browser
 *    calls the user's chosen provider directly with the user's own
 *    key. No Stackpile server/proxy/relay sees the key or the content.
 *  - No key configured -> the panel explains BYOK setup (shared
 *    no-key card) and sends nothing.
 *  - Keys are never read, stored, or logged by this module; AiByok
 *    owns key storage (session-only by default, explicit-save only).
 *  - The only thing this module persists is the business-context text
 *    the user typed, in localStorage on this device, so it survives
 *    tool switches. It is included in the prompt only when non-empty
 *    and is visible in the preview. Clear it by emptying the field.
 *  - No telemetry, no analytics, no network calls of its own. The
 *    BYOK UI/core scripts are lazy-loaded only when the panel is
 *    first opened.
 *  - Model output is untrusted: AiByokUI.runChat escapes it before
 *    rendering, and the result is labelled AI-generated. The
 *    deterministic output box is never touched.
 *
 * Gating: mounts only for tools with cat === "Data Engineering".
 * Hook: app-part-10 selectTool calls DeAiContext.maybeMount(activeTool)
 * guarded; non-DE tools get the panel removed and nothing else changes.
 */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeAiContext = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var DE_CAT = "Data Engineering";
  var CONTEXT_KEY = "stackpile_de_ai_context_v1";
  var MAX_SECTION_CHARS = 60000;

  var ACTIONS = [
    { id: "explain", label: "Explain output",
      instruction: "Explain the deterministic output below in plain language: what it does, why each part is there, and what the user should check before using it. Do not rewrite it unless a part is wrong." },
    { id: "review", label: "Review for issues",
      instruction: "Review the inputs and deterministic output below for correctness issues, edge cases, and anti-patterns for a production data platform. List issues by severity with concrete fixes. If something is correct, say so briefly instead of inventing problems." },
    { id: "adapt", label: "Adapt to my stack",
      instruction: "Adapt the deterministic output below to the user's stack and business context. Keep the logic identical unless the context requires a change, and list every change you made and why. Flag anything you had to assume." },
    { id: "variants", label: "Suggest variants",
      instruction: "Suggest business variants the user may not have considered for this scenario (for example different load patterns, late/duplicate data, schema drift, timezone boundaries, scale). For each variant, say when it matters and what would change in the output." },
    { id: "convert", label: "Convert my paste to this tool's format",
      instruction: "Convert the user's paste into this tool's native input format, following the sample exactly. Return ONLY the converted input — no explanation, no markdown fences, no commentary. Preserve every table name, column name, type, test, and number from the paste; never invent values the paste does not contain. If the paste cannot be converted without inventing information, return a single line starting with 'ERROR:' saying what is missing." }
  ];

  function isDeTool(tool) {
    return !!(tool && tool.cat === DE_CAT && typeof tool.id === "string" && tool.id);
  }

  function actionById(id) {
    for (var i = 0; i < ACTIONS.length; i++) if (ACTIONS[i].id === id) return ACTIONS[i];
    return ACTIONS[0];
  }

  function capSection(text, label) {
    var s = String(text == null ? "" : text);
    if (s.length <= MAX_SECTION_CHARS) return s;
    return s.slice(0, MAX_SECTION_CHARS) +
      "\n[... " + label + " truncated at " + MAX_SECTION_CHARS +
      " characters for this prompt; the full text stays in the tool ...]";
  }

  /*
   * Convert action (input-flexibility escape hatch): the user pasted a
   * real artifact (DDL / schema.yml / SQL / CSV / English) the tool's
   * native DSL refused. Prompt carries the tool's sample as the format
   * spec plus the paste; model must return ONLY converted input. The
   * result is labelled AI-generated and is applied only when the user
   * clicks "Use as input" — never automatically.
   */
  function buildConvertPrompt(opts, tool, inputs, businessContext) {
    var sample = String(opts.sample != null ? opts.sample : (tool.sample || ""));
    var paste = "";
    var others = [];
    inputs.forEach(function (inp) {
      if (!paste && inp && inp.label === "Main input") paste = String(inp.value || "");
      else if (inp) others.push(inp);
    });
    if (!paste && inputs.length) paste = String(inputs[0].value || "");
    var system = [
      "You convert a data engineer's pasted artifact into the exact input format of a Stackpile tool.",
      "Return ONLY the converted input text. No explanation, no markdown fences, no commentary before or after.",
      "Preserve every table name, column name, type, test, and number from the paste. Never invent values the paste does not contain.",
      "If conversion is impossible without inventing information, return a single line starting with 'ERROR:' naming what is missing."
    ].join("\n");
    var lines = [];
    lines.push("Task: " + actionById("convert").instruction);
    lines.push("");
    lines.push("Tool: " + (tool.name || tool.id || "(unknown tool)"));
    if (tool.desc) lines.push("Tool description: " + tool.desc);
    lines.push("");
    lines.push("This tool's native input format — sample input (follow this syntax exactly):");
    lines.push(sample.trim() ? capSection(sample, "sample") : "(no sample available — infer the format from the tool description)");
    lines.push("");
    lines.push("Business context (provided by the user):");
    lines.push(businessContext ? capSection(businessContext, "business context") : "(none provided)");
    if (others.length) {
      lines.push("");
      lines.push("Other current tool settings (context only, do not convert these):");
      others.forEach(function (inp) {
        lines.push("- " + String(inp.label || "Field") + ": " +
          (String(inp.value || "").trim() ? capSection(String(inp.value), String(inp.label || "Field")) : "(empty)"));
      });
    }
    lines.push("");
    lines.push("User paste to convert:");
    lines.push(paste.trim() ? capSection(paste, "paste") : "(empty — nothing to convert)");
    return { system: system, user: lines.join("\n"), action: "convert" };
  }

  // Strip a wrapping code fence if the model added one despite orders.
  function extractConvertedInput(text) {
    var s = String(text == null ? "" : text).trim();
    var m = s.match(/^```[^\n]*\n([\s\S]*?)\n?```$/);
    if (m) s = m[1].trim();
    return s;
  }

  /*
   * Pure prompt assembly. inputs: [{label, value}] in display order.
   * Empty input values are kept (labelled "(empty)") so the preview is
   * an exact record of the tool state; output/businessContext sections
   * are omitted only when empty, and that omission is stated.
   */
  function buildPrompt(opts) {
    opts = opts || {};
    var tool = opts.tool || {};
    var action = actionById(opts.action);
    var inputs = Array.isArray(opts.inputs) ? opts.inputs : [];
    var output = String(opts.output == null ? "" : opts.output);
    var businessContext = String(opts.businessContext == null ? "" : opts.businessContext).trim();

    if (action.id === "convert") return buildConvertPrompt(opts, tool, inputs, businessContext);

    var system = [
      "You are a senior data engineer helping a user of Stackpile, a set of on-device data-engineering tools.",
      "The tool already produced a deterministic output from the inputs below; treat that output as the baseline, not as something to regenerate from scratch.",
      "Be concrete and production-minded. Never invent table names, column names, or numbers that are not in the context; flag assumptions explicitly.",
      "Your answer will be labelled AI-generated and the user will verify it before use."
    ].join("\n");

    var lines = [];
    lines.push("Task: " + action.instruction);
    lines.push("");
    lines.push("Tool: " + (tool.name || tool.id || "(unknown tool)"));
    if (tool.desc) lines.push("Tool description: " + tool.desc);
    lines.push("");
    lines.push("Business context (provided by the user):");
    lines.push(businessContext ? capSection(businessContext, "business context") : "(none provided)");
    lines.push("");
    lines.push("Current tool inputs:");
    if (!inputs.length) lines.push("(no input fields)");
    inputs.forEach(function (inp) {
      var label = String((inp && inp.label) || "Input");
      var value = String(inp && inp.value != null ? inp.value : "");
      lines.push("- " + label + ":");
      lines.push(value.trim() ? capSection(value, label) : "(empty)");
    });
    lines.push("");
    lines.push("Deterministic tool output:");
    lines.push(output.trim() ? capSection(output, "output") : "(not run yet — no output)");
    return { system: system, user: lines.join("\n"), action: action.id };
  }

  /*
   * Send gate, separated from the DOM so it is testable: with no key
   * for the selected provider (and provider is not keyless Ollama),
   * runChat is never called and nothing is sent.
   */
  function sendContext(opts) {
    opts = opts || {};
    var selection = opts.selection || {};
    var provider = selection.provider;
    var hasKey = typeof opts.hasKey === "function" ? opts.hasKey : function () { return false; };
    if (provider !== "ollama" && !hasKey(provider)) {
      return Promise.resolve({
        ok: false,
        error: { code: "no-key", message: "No API key configured for this provider — nothing was sent. Add your own key (BYOK) to use this panel." }
      });
    }
    if (typeof opts.runChat !== "function") {
      return Promise.resolve({
        ok: false,
        error: { code: "byok-unavailable", message: "The BYOK module is not loaded — nothing was sent." }
      });
    }
    return opts.runChat({
      selection: selection,
      system: opts.prompt.system,
      messages: [{ role: "user", parts: [{ type: "text", text: opts.prompt.user }] }],
      outputEl: opts.outputEl || null,
      statusEl: opts.statusEl || null,
      stopBtn: opts.stopBtn || null,
      filename: "stackpile-de-ai-answer.txt"
    });
  }

  // --- DOM collection -------------------------------------------------------
  function fieldLabel(el, doc) {
    var id = el.getAttribute && el.getAttribute("id");
    if (id && doc) {
      var lab = doc.querySelector('label[for="' + id + '"]');
      if (lab && lab.textContent.trim()) return lab.textContent.trim();
    }
    var aria = el.getAttribute && el.getAttribute("aria-label");
    if (aria && aria.trim()) return aria.trim();
    return id || el.getAttribute && el.getAttribute("name") || "Field";
  }

  function collectExtras(container, doc) {
    var out = [];
    if (!container || !container.querySelectorAll) return out;
    var fields = container.querySelectorAll("input, select, textarea");
    Array.prototype.forEach.call(fields, function (el) {
      var type = String(el.getAttribute && el.getAttribute("type") || "").toLowerCase();
      if (type === "password" || type === "file" || type === "hidden" || type === "submit" || type === "button") return;
      var value;
      if (type === "checkbox" || type === "radio") value = el.checked ? "yes" : "no";
      else value = el.value != null ? String(el.value) : "";
      out.push({ label: fieldLabel(el, doc), value: value });
    });
    return out;
  }

  function collectState(tool, doc) {
    doc = doc || (root && root.document);
    var inputs = [];
    var main = doc && doc.getElementById("toolInput");
    if (main && main.style.display !== "none") {
      inputs.push({ label: "Main input", value: String(main.value || "") });
    }
    inputs = inputs.concat(collectExtras(doc && doc.getElementById("toolExtras"), doc));
    var outEl = doc && doc.getElementById("toolOutput");
    return {
      tool: tool,
      inputs: inputs,
      sample: tool && tool.sample ? String(tool.sample) : "",
      output: outEl ? String(outEl.value || "") : ""
    };
  }

  // --- panel ------------------------------------------------------------------
  var panel = null;        // root element, created once
  var currentTool = null;
  var providerBar = null;
  var noKeyCard = null;
  var byokReady = null;    // Promise, lazy on first open

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function loadByokUi() {
    if (root.AiByokUI) return Promise.resolve(root.AiByokUI);
    return new Promise(function (resolve, reject) {
      var s = root.document.createElement("script");
      s.src = "assets/js/ai-byok-ui.js" + (root.__SPV ? "?v=" + encodeURIComponent(String(root.__SPV)) : "");
      s.async = true;
      s.onload = function () {
        if (root.AiByokUI) resolve(root.AiByokUI);
        else reject(new Error("The BYOK module loaded but did not start."));
      };
      s.onerror = function () { reject(new Error("Could not load the BYOK module. Check your connection and try again.")); };
      (root.document.head || root.document.documentElement).appendChild(s);
    });
  }

  function ensureByok() {
    if (!byokReady) {
      byokReady = loadByokUi()
        .then(function (UI) { return UI.loadCore().then(function () { return UI; }); })
        .catch(function (e) { byokReady = null; throw e; });
    }
    return byokReady;
  }

  function storedContext() {
    try { return root.localStorage.getItem(CONTEXT_KEY) || ""; } catch (e) { return ""; }
  }
  function storeContext(v) {
    try {
      if (v) root.localStorage.setItem(CONTEXT_KEY, v);
      else root.localStorage.removeItem(CONTEXT_KEY);
    } catch (e) { /* storage unavailable: context simply does not persist */ }
  }

  function currentPrompt() {
    var state = collectState(currentTool, root.document);
    var ctxEl = panel.querySelector("[data-deai-context]");
    var actEl = panel.querySelector("[data-deai-action]");
    return buildPrompt({
      tool: state.tool,
      inputs: state.inputs,
      output: state.output,
      businessContext: ctxEl ? ctxEl.value : "",
      sample: state.sample,
      action: actEl ? actEl.value : "explain"
    });
  }

  function refreshPreview() {
    var pre = panel.querySelector("[data-deai-preview]");
    if (!pre || pre.hidden) return;
    var p = currentPrompt();
    pre.value = "SYSTEM:\n" + p.system + "\n\nUSER:\n" + p.user;
  }

  function setStatus(text, isError) {
    var el = panel.querySelector("[data-deai-status]");
    if (!el) return;
    el.textContent = text || "";
    el.className = "msg" + (isError ? " err" : "");
  }

  function mountByokControls(UI) {
    var barEl = panel.querySelector("[data-deai-bar]");
    var noKeyEl = panel.querySelector("[data-deai-nokey]");
    // No separate badge: mountProviderBar renders its own provider-specific
    // "Uses your API key" line; a generic badge above it duplicated it.
    if (!providerBar && barEl) {
      providerBar = UI.mountProviderBar(barEl, {
        onChange: function (sel) { if (noKeyCard) noKeyCard.update(sel.provider); }
      });
    }
    if (!noKeyCard && noKeyEl && providerBar) {
      noKeyCard = UI.mountNoKeyCard(noKeyEl, { provider: providerBar.getSelection().provider });
    }
  }

  function onSend() {
    var sendBtn = panel.querySelector("[data-deai-send]");
    var resultWrap = panel.querySelector("[data-deai-result-wrap]");
    var resultEl = panel.querySelector("[data-deai-result]");
    var prompt = currentPrompt();
    // Preview must show exactly what is about to be sent.
    var pre = panel.querySelector("[data-deai-preview]");
    if (pre) {
      pre.hidden = false;
      pre.value = "SYSTEM:\n" + prompt.system + "\n\nUSER:\n" + prompt.user;
    }
    setStatus("Loading your provider settings…");
    ensureByok().then(function (UI) {
      mountByokControls(UI);
      var selection = providerBar ? providerBar.getSelection() : {};
      var core = root.AiByok;
      return sendContext({
        prompt: prompt,
        selection: selection,
        hasKey: function (p) { return !!(core && core.hasKey && core.hasKey(p)); },
        runChat: UI.runChat,
        outputEl: resultEl,
        statusEl: panel.querySelector("[data-deai-status]"),
        stopBtn: panel.querySelector("[data-deai-stop]")
      }).then(function (r) {
        if (r && r.ok) {
          if (resultWrap) resultWrap.hidden = false;
          var useBtn = panel.querySelector("[data-deai-use-input]");
          if (useBtn) {
            if (prompt.action === "convert" && r.text && extractConvertedInput(r.text).indexOf("ERROR:") !== 0) {
              useBtn.hidden = false;
              useBtn.onclick = function () {
                var main = root.document.getElementById("toolInput");
                if (!main) { setStatus("No main input field on this tool to fill.", true); return; }
                main.value = extractConvertedInput(r.text);
                try { main.dispatchEvent(new root.Event("input", { bubbles: true })); } catch (e) { /* older browsers */ }
                setStatus("Converted input placed in the main input box (AI-generated — check it, then click Run). Nothing was run automatically.");
              };
            } else useBtn.hidden = true;
          }
          setStatus("Done. AI-generated answer below — verify before use. Your deterministic output above is unchanged.");
        } else if (r && r.error && r.error.code === "no-key") {
          setStatus(r.error.message, true);
          if (noKeyCard) noKeyCard.refresh();
        } else if (r && r.error) {
          setStatus(r.error.message || "The AI request failed. Nothing else was sent.", true);
        }
      });
    }).catch(function (e) {
      setStatus((e && e.message) || "Could not load the BYOK module — nothing was sent.", true);
    }).then(function () {
      if (sendBtn) sendBtn.disabled = false;
    });
    if (sendBtn) sendBtn.disabled = true;
  }

  function buildPanel(doc) {
    var el = doc.createElement("section");
    el.id = "deAiContext";
    el.className = "de-ai-context";
    el.setAttribute("aria-label", "Send context to AI");
    var options = ACTIONS.map(function (a) {
      return '<option value="' + escapeHtml(a.id) + '">' + escapeHtml(a.label) + "</option>";
    }).join("");
    el.innerHTML =
      '<div class="actions">' +
        '<button type="button" class="act2" data-deai-toggle aria-expanded="false">Send context to AI</button>' +
      "</div>" +
      '<div data-deai-body hidden>' +
        "<p class=\"msg\">Optional AI layer on top of this tool. The deterministic output above stays primary. " +
        "Nothing is sent until you preview the exact prompt and click Send. Uses your own API key (BYOK): " +
        "content goes directly from your browser to the provider you choose, not to Stackpile.</p>" +
        "<div data-deai-bar></div>" +
        "<div data-deai-nokey></div>" +
        '<label class="f" for="deAiBusinessContext">Your business context (saved on this device only)</label>' +
        '<textarea id="deAiBusinessContext" data-deai-context rows="3" spellcheck="false" ' +
          'placeholder="e.g. Snowflake + dbt, SCD2 dims, IST timezone, daily batch, late data up to 3 days"></textarea>' +
        '<label class="f" for="deAiAction">What should the AI do?</label>' +
        '<select id="deAiAction" data-deai-action>' + options + "</select>" +
        '<div class="actions">' +
          '<button type="button" class="act2" data-deai-preview-btn>Preview exact prompt</button>' +
          '<button type="button" class="act" data-deai-send>Send to AI</button>' +
          '<button type="button" class="act2" data-deai-stop hidden>Stop</button>' +
        "</div>" +
        '<label class="f" for="deAiPreview">Exact prompt that will be sent</label>' +
        '<textarea id="deAiPreview" data-deai-preview class="out" readonly spellcheck="false" rows="12" hidden></textarea>' +
        '<div class="msg" data-deai-status role="status" aria-live="polite"></div>' +
        '<div data-deai-result-wrap hidden>' +
          "<h3>AI-generated — verify before use</h3>" +
          '<div data-deai-result></div>' +
          '<div class="actions"><button type="button" class="act2" data-deai-use-input hidden>Use as input</button></div>' +
        "</div>" +
      "</div>";

    var toggle = el.querySelector("[data-deai-toggle]");
    var body = el.querySelector("[data-deai-body]");
    toggle.addEventListener("click", function () {
      var open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        ensureByok().then(mountByokControls).catch(function (e) {
          setStatus((e && e.message) || "Could not load the BYOK module — nothing was sent.", true);
        });
        refreshPreview();
      }
    });
    el.querySelector("[data-deai-preview-btn]").addEventListener("click", function () {
      var pre = el.querySelector("[data-deai-preview]");
      pre.hidden = false;
      refreshPreview();
    });
    el.querySelector("[data-deai-send]").addEventListener("click", onSend);
    var ctxEl = el.querySelector("[data-deai-context]");
    ctxEl.value = storedContext();
    ctxEl.addEventListener("input", function () {
      storeContext(ctxEl.value);
      refreshPreview();
    });
    el.querySelector("[data-deai-action]").addEventListener("change", refreshPreview);
    return el;
  }

  /*
   * Mount for DE tools, remove for everything else. Called from
   * selectTool on every tool open; cheap and idempotent.
   */
  function maybeMount(tool) {
    if (!root || !root.document) return false;
    var doc = root.document;
    if (!isDeTool(tool)) {
      currentTool = null;
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      if (root.DeStudio) try { root.DeStudio.maybeMount(tool); if(root.DeBlogLinks)try{root.DeBlogLinks.maybeMount(tool);}catch(e){}; } catch (e) {}
      return false;
    }
    currentTool = tool;
    if (!panel) panel = buildPanel(doc);
    var anchor = doc.getElementById("textUI") || doc.getElementById("toolExtras");
    if (anchor && anchor.parentNode && panel.parentNode !== anchor.parentNode) {
      anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    } else if (anchor && anchor.parentNode && panel.previousSibling !== anchor) {
      anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    }
    // Fresh tool: collapse, clear stale preview/result/status. The
    // business context and provider choice intentionally persist.
    var body = panel.querySelector("[data-deai-body]");
    var toggle = panel.querySelector("[data-deai-toggle]");
    if (body) body.hidden = true;
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    var pre = panel.querySelector("[data-deai-preview]");
    if (pre) { pre.hidden = true; pre.value = ""; }
    var resultWrap = panel.querySelector("[data-deai-result-wrap]");
    if (resultWrap) resultWrap.hidden = true;
    var resultEl = panel.querySelector("[data-deai-result]");
    if (resultEl) resultEl.innerHTML = "";
    var useBtn = panel.querySelector("[data-deai-use-input]");
    if (useBtn) { useBtn.hidden = true; useBtn.onclick = null; }
    setStatus("");
    if (root.DeStudio) try { root.DeStudio.maybeMount(tool); if(root.DeBlogLinks)try{root.DeBlogLinks.maybeMount(tool);}catch(e){}; } catch (e) {}
    return true;
  }

  // Deep-link boot: selectTool may have run before this deferred script.
  if (root && root.document && root.activeTool) {
    try { maybeMount(root.activeTool); } catch (e) { /* panel is optional; never break the tool */ }
  }

  return {
    ACTIONS: ACTIONS,
    DE_CAT: DE_CAT,
    isDeTool: isDeTool,
    buildPrompt: buildPrompt,
    sendContext: sendContext,
    collectExtras: collectExtras,
    collectState: collectState,
    extractConvertedInput: extractConvertedInput,
    maybeMount: maybeMount
  };
});
