/*
 * Stackpile DE Studio: prompt-to-pipeline panel on DE tools.
 *
 * One collapsed panel, two sections:
 *  1. Prompt: plain-English intent -> DePrompt.generateAll cards
 *     (dbt model, schema.yml, Soda, Airflow, Snowflake, PySpark)
 *     with assumptions/TODOs/unknowns listed, copy buttons, and a
 *     "Download dbt project .zip" exit via DeExport.
 *  2. Click pipelines: DePipelines.renderPipelines chains, plus a
 *     zip download mapped from the (user-editable) step outputs
 *     currently shown in the cards.
 *
 * Deterministic and local only: no network, no auto-send, no AI.
 * Nothing runs until the user clicks Generate / Run all / Download.
 * Generated code is a draft: placeholders stay labelled TODO in the
 * artifacts themselves and in the assumptions list above them.
 *
 * Mount: de-ai-context.js maybeMount (called by app-part-10
 * selectTool) forwards to DeStudio.maybeMount(tool) guarded, so no
 * app-part edit was needed. Deep-link boot self-mounts from
 * window.activeTool. DE tools only (cat === "Data Engineering");
 * the panel is removed on every other tool.
 *
 * UMD: window.DeStudio in browser, module.exports in Node tests.
 * Pure mapping helpers (artifactsToExportSpec,
 * chainOutputsToExportSpec, escapeHtml) are exported for tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeStudio = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var DE_CAT = "Data Engineering";
  var SAMPLE_PROMPT =
    "daily revenue by region from orders, exclude cancelled, incremental";

  var ARTIFACTS = [
    { key: "dbtModel", label: "dbt model (.sql)" },
    { key: "dbtSchemaYml", label: "dbt schema.yml (tests + docs)" },
    { key: "sodaChecks", label: "Soda checks (.yml)" },
    { key: "airflowDag", label: "Airflow DAG (.py)" },
    { key: "snowflakeSql", label: "Snowflake SQL" },
    { key: "pyspark", label: "PySpark job (.py)" }
  ];

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function snake(s, fallback) {
    var out = String(s == null ? "" : s).trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (!out || /^[0-9]/.test(out)) out = (fallback || "stackpile") +
      (out ? "_" + out : "");
    return out;
  }

  function codeOf(artifact) {
    if (!artifact) return "";
    return typeof artifact === "string" ? artifact : String(artifact.code || "");
  }

  function uniq(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (x) {
      var v = String(x == null ? "" : x).trim();
      if (v && !seen[v]) { seen[v] = 1; out.push(v); }
    });
    return out;
  }

  /* ------------------------------------------------ export mapping */

  /*
   * DePrompt.generateAll bundle -> DeExport.buildDbtProject spec.
   * Model + schema.yml + Soda + DAG land in their project slots;
   * Snowflake/PySpark variants ride along as extraFiles so nothing
   * generated is silently dropped from the zip.
   */
  function artifactsToExportSpec(bundle) {
    if (!bundle || !codeOf(bundle.dbtModel).trim()) {
      throw new Error("Nothing to export yet — click Generate first, " +
        "then download the project zip.");
    }
    var intent = bundle.intent || {};
    var target = snake(intent.target && intent.target.name, "model");
    var spec = {
      name: target + "_project",
      models: [{
        name: target,
        sql: codeOf(bundle.dbtModel),
        schemaYml: codeOf(bundle.dbtSchemaYml) || undefined
      }],
      extraFiles: {}
    };
    if (codeOf(bundle.sodaChecks).trim()) {
      spec.sodaChecks = codeOf(bundle.sodaChecks);
    }
    if (codeOf(bundle.airflowDag).trim()) {
      spec.dag = { name: target + "_dag", code: codeOf(bundle.airflowDag) };
    }
    if (codeOf(bundle.snowflakeSql).trim()) {
      spec.extraFiles["snowflake/" + target + ".sql"] =
        codeOf(bundle.snowflakeSql);
    }
    if (codeOf(bundle.pyspark).trim()) {
      spec.extraFiles["pyspark/" + target + ".py"] = codeOf(bundle.pyspark);
    }
    if (!Object.keys(spec.extraFiles).length) delete spec.extraFiles;
    return spec;
  }

  // Best-effort model name from a dbt-model step output. Only names
  // the output itself states are used; otherwise a labelled fallback.
  function deriveModelName(output, fallback) {
    var text = String(output || "");
    var m = text.match(/models\/(?:staging\/|marts\/)?([a-z][a-z0-9_]*)\.sql/i) ||
      text.match(/--\s*model(?:\s+name)?\s*[:=]\s*([a-z][a-z0-9_]*)/i) ||
      text.match(/alias\s*=\s*['"]([a-z][a-z0-9_]*)['"]/i);
    return snake(m ? m[1] : fallback, "model");
  }

  var CHAIN_EXTRA_PATHS = {
    "data-contract": "contracts/data_contract.txt",
    "dbt-ci": ".github/workflows/dbt-ci.yml",
    "dq-sql-gen": "checks/reconciliation_checks.sql",
    "freshness-sla": "checks/freshness_sla.txt"
  };

  /*
   * Click-pipeline step outputs -> DeExport spec. steps:
   * [{toolId, label, output, status}] as shown in the cards (user
   * edits included). dbt-model/dbt-tests/soda-gen/airflow-dag map
   * to project slots; every other ok step is kept under pipeline/
   * (or its conventional path) instead of being dropped. Failed /
   * skipped / empty steps are excluded and named in spec.skipped
   * is NOT a buildDbtProject field, so callers read the returned
   * {spec, included, skipped} wrapper from chainExport() below;
   * this function returns the spec only for direct use in tests.
   */
  function chainOutputsToExportSpec(steps, chainId) {
    return chainExport(steps, chainId).spec;
  }

  function chainExport(steps, chainId) {
    var list = Array.isArray(steps) ? steps : [];
    var spec = { name: snake(chainId, "pipeline") + "_project",
      models: [], extraFiles: {} };
    var soda = [], included = [], skipped = [], usedPaths = {};
    var modelNames = {};

    function extra(path, content) {
      var p = path, n = 2;
      while (usedPaths[p]) {
        p = path.replace(/(\.[^.]+)$/, "_" + n + "$1");
        if (p === path) p = path + "_" + n;
        n++;
      }
      usedPaths[p] = 1;
      spec.extraFiles[p] = content;
    }

    list.forEach(function (step, i) {
      var output = step && step.output != null ? String(step.output) : "";
      var label = (step && step.label) || ("step " + (i + 1));
      if (!step || (step.status && step.status !== "ok") || !output.trim()) {
        skipped.push(label);
        return;
      }
      included.push(label);
      var toolId = step.toolId || null;
      if (toolId === "dbt-model") {
        var name = deriveModelName(output,
          spec.models.length ? "model_" + (spec.models.length + 1) : "stg_model");
        if (modelNames[name]) name = name + "_" + (spec.models.length + 1);
        modelNames[name] = 1;
        spec.models.push({ name: name, sql: output });
      } else if (toolId === "dbt-tests") {
        var last = spec.models[spec.models.length - 1];
        if (last && !last.schemaYml) last.schemaYml = output;
        else extra("models/schema.yml", output);
      } else if (toolId === "soda-gen") {
        soda.push({ name: soda.length ? "soda_checks_" + (soda.length + 1)
          : "soda_checks", content: output });
      } else if (toolId === "airflow-dag" && !spec.dag) {
        spec.dag = { name: snake(chainId, "pipeline") + "_dag", code: output };
      } else if (toolId && CHAIN_EXTRA_PATHS[toolId]) {
        extra(CHAIN_EXTRA_PATHS[toolId], output);
      } else {
        extra("pipeline/" + snake(toolId || label, "step") + ".txt", output);
      }
    });

    if (soda.length === 1) spec.sodaChecks = soda[0].content;
    else if (soda.length > 1) spec.sodaChecks = soda;
    if (!Object.keys(spec.extraFiles).length) delete spec.extraFiles;
    if (!spec.models.length && !spec.sodaChecks && !spec.dag &&
        !spec.extraFiles) {
      throw new Error("No completed pipeline steps to export — run the " +
        "pipeline first, then download the project zip.");
    }
    return { spec: spec, included: included, skipped: skipped };
  }

  function isDeTool(tool) {
    return !!(tool && tool.cat === DE_CAT &&
      typeof tool.id === "string" && tool.id);
  }

  /* ------------------------------------------------------------ UI */

  var CSS = ""
    + ".de-studio{margin:18px 0}"
    + ".de-studio .des-card{border:1.5px solid var(--line,#d8c9ae);"
    + "border-radius:14px;padding:12px;margin:0 0 10px;background:var(--bg,#fff)}"
    + ".de-studio .des-card h3{margin:0 0 8px;font-size:.98rem}"
    + ".de-studio textarea{width:100%;box-sizing:border-box}"
    + ".de-studio .des-notes{margin:0 0 12px;padding-left:18px;font-size:.88rem}"
    + ".de-studio .des-tab[aria-selected=true]{font-weight:800}";

  function injectCss(doc) {
    if (doc.getElementById("deStudioCss")) return;
    var st = doc.createElement("style");
    st.id = "deStudioCss";
    st.textContent = CSS;
    doc.head.appendChild(st);
  }

  var panel = null;
  var currentToolId = null;
  var lastBundle = null;
  var pipelinesMounted = false;

  function setStatus(msg, isError) {
    if (!panel) return;
    var el = panel.querySelector("[data-des-status]");
    if (!el) return;
    el.textContent = msg || "";
    el.style.color = isError ? "#b3261e" : "";
    el.style.fontWeight = isError ? "700" : "";
  }

  function notesHtml(bundle) {
    var intent = bundle.intent || {};
    var groups = [
      ["Assumptions — check these", uniq([].concat(intent.assumptions || [],
        ARTIFACTS.reduce(function (acc, a) {
          return acc.concat((bundle[a.key] || {}).assumptions || []);
        }, [])))],
      ["TODO before running", uniq([].concat(intent.todos || [],
        ARTIFACTS.reduce(function (acc, a) {
          return acc.concat((bundle[a.key] || {}).todos || []);
        }, [])))],
      ["Not understood from the prompt", uniq(intent.unknowns || [])]
    ];
    return groups.filter(function (g) { return g[1].length; })
      .map(function (g) {
        return "<h3>" + escapeHtml(g[0]) + "</h3><ul class=\"des-notes\">" +
          g[1].map(function (n) {
            return "<li>" + escapeHtml(n) + "</li>";
          }).join("") + "</ul>";
      }).join("");
  }

  function renderBundle(bundle) {
    var wrap = panel.querySelector("[data-des-results]");
    var cards = ARTIFACTS.filter(function (a) {
      return codeOf(bundle[a.key]).trim();
    }).map(function (a) {
      return '<section class="des-card"><h3>' + escapeHtml(a.label) +
        '</h3><textarea class="out" readonly spellcheck="false" rows="12" ' +
        'data-des-artifact="' + escapeHtml(a.key) + '">' +
        escapeHtml(codeOf(bundle[a.key])) + "</textarea>" +
        '<div class="actions"><button type="button" class="act2" ' +
        'data-des-copy="' + escapeHtml(a.key) + '">Copy</button></div></section>';
    }).join("");
    wrap.innerHTML = notesHtml(bundle) + cards;
    wrap.querySelectorAll("[data-des-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ta = wrap.querySelector(
          '[data-des-artifact="' + btn.getAttribute("data-des-copy") + '"]');
        if (!ta) return;
        if (root.navigator && root.navigator.clipboard &&
            root.navigator.clipboard.writeText) {
          root.navigator.clipboard.writeText(ta.value).then(function () {
            btn.textContent = "Copied";
          }, function () { ta.select(); });
        } else {
          ta.select();
        }
      });
    });
    var dl = panel.querySelector("[data-des-download]");
    if (dl) dl.disabled = false;
  }

  function onGenerate() {
    var input = panel.querySelector("[data-des-prompt]");
    var prompt = input ? input.value.trim() : "";
    if (!root.DePrompt || !root.DePrompt.generateAll) {
      setStatus("Prompt engine did not load — reload the page and retry.", true);
      return;
    }
    if (!prompt) {
      setStatus("Describe the pipeline first, e.g. \"" + SAMPLE_PROMPT + "\".", true);
      return;
    }
    try {
      lastBundle = root.DePrompt.generateAll(prompt);
    } catch (e) {
      lastBundle = null;
      setStatus((e && e.message) || String(e), true);
      return;
    }
    renderBundle(lastBundle);
    setStatus("Generated locally from your prompt — deterministic draft, " +
      "nothing was sent anywhere. Resolve the TODOs before running.");
  }

  function downloadSpec(spec, doneMsg) {
    if (!root.DeExport || !root.DeExport.downloadProject) {
      setStatus("Export module did not load — reload the page and retry.", true);
      return;
    }
    try {
      var r = root.DeExport.downloadProject(spec);
      setStatus(doneMsg + " (" + r.filename + ", " + r.files + " files).");
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
    }
  }

  function onDownloadPrompt() {
    try {
      downloadSpec(artifactsToExportSpec(lastBundle),
        "Downloaded dbt project zip");
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
    }
  }

  // Read the pipeline cards exactly as shown (user edits included).
  function readChainSteps() {
    var steps = [];
    panel.querySelectorAll("[data-des-pipelines] .dep-card").forEach(
      function (card) {
        var meta = card.querySelector(".dep-meta");
        var head = card.querySelector("h3");
        var out = card.querySelector("[data-dep-out]");
        var toolId = meta ? meta.textContent.split("·")[0].trim() : "";
        steps.push({
          toolId: toolId && toolId !== "generated locally" ? toolId : null,
          label: head ? head.textContent.replace(/^\d+\.\s*/, "") : "step",
          status: card.getAttribute("data-status") || (out ? "ok" : "error"),
          output: out ? out.value : ""
        });
      });
    return steps;
  }

  function onDownloadChain() {
    var select = panel.querySelector("[data-des-pipelines] #depChain");
    try {
      var r = chainExport(readChainSteps(), select ? select.value : "pipeline");
      downloadSpec(r.spec, "Downloaded pipeline project zip from " +
        r.included.length + " completed step(s)" +
        (r.skipped.length
          ? "; excluded: " + r.skipped.join(", ") : ""));
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
    }
  }

  function mountPipelines() {
    if (pipelinesMounted) return;
    var host = panel.querySelector("[data-des-pipelines]");
    if (!host) return;
    if (!root.DePipelines || !root.DePipelines.renderPipelines) {
      host.innerHTML = '<p class="msg">Click-pipeline engine did not ' +
        "load — reload the page and retry.</p>";
      return;
    }
    try {
      root.DePipelines.renderPipelines(host);
      pipelinesMounted = true;
    } catch (e) {
      host.innerHTML = '<p class="msg">' +
        escapeHtml((e && e.message) || String(e)) + "</p>";
    }
  }

  function buildPanel(doc) {
    injectCss(doc);
    var el = doc.createElement("section");
    el.id = "deStudio";
    el.className = "de-studio";
    el.setAttribute("aria-label", "DE Studio — prompt to pipeline");
    el.innerHTML =
      '<div class="actions">' +
        '<button type="button" class="act2" data-des-toggle ' +
        'aria-expanded="false">DE Studio — prompt to pipeline</button>' +
      "</div>" +
      "<div data-des-body hidden>" +
        '<p class="msg">Start from intent or run an end-to-end click ' +
        "pipeline, then download the whole dbt project as a zip. " +
        "Everything is generated deterministically on this device — " +
        "no network, no AI, nothing sent anywhere. Output is a draft: " +
        "assumptions and TODO placeholders are listed, never hidden.</p>" +
        '<div class="actions" role="tablist">' +
          '<button type="button" class="act2 des-tab" data-des-tab="prompt" ' +
          'aria-selected="true">Prompt to code</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="pipelines" ' +
          'aria-selected="false">Click pipelines</button>' +
        "</div>" +
        '<div data-des-section="prompt">' +
          '<label class="f" for="deStudioPrompt">Describe the pipeline</label>' +
          '<textarea id="deStudioPrompt" data-des-prompt rows="3" ' +
          'spellcheck="false" placeholder="e.g. ' +
          escapeHtml(SAMPLE_PROMPT) + '">' +
          escapeHtml(SAMPLE_PROMPT) + "</textarea>" +
          '<div class="actions">' +
            '<button type="button" class="act" data-des-generate>Generate</button>' +
            '<button type="button" class="act2" data-des-download disabled>' +
            "Download dbt project .zip</button>" +
          "</div>" +
          "<div data-des-results></div>" +
        "</div>" +
        '<div data-des-section="pipelines" hidden>' +
          "<div data-des-pipelines></div>" +
          '<div class="actions">' +
            '<button type="button" class="act2" data-des-download-chain>' +
            "Download project .zip from pipeline steps</button>" +
          "</div>" +
          '<p class="msg">Zip is built from the step outputs exactly as ' +
          "shown above (your edits included): dbt model, schema tests, " +
          "Soda checks and DAG go to their project folders, other steps " +
          "are kept under pipeline/. Failed or skipped steps are excluded " +
          "and named in the status line.</p>" +
        "</div>" +
        '<div class="msg" data-des-status role="status" aria-live="polite"></div>' +
      "</div>";

    var toggle = el.querySelector("[data-des-toggle]");
    var body = el.querySelector("[data-des-body]");
    toggle.addEventListener("click", function () {
      var open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    el.querySelectorAll("[data-des-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tab = btn.getAttribute("data-des-tab");
        el.querySelectorAll("[data-des-tab]").forEach(function (b) {
          b.setAttribute("aria-selected",
            b.getAttribute("data-des-tab") === tab ? "true" : "false");
        });
        el.querySelectorAll("[data-des-section]").forEach(function (s) {
          s.hidden = s.getAttribute("data-des-section") !== tab;
        });
        if (tab === "pipelines") mountPipelines();
      });
    });
    el.querySelector("[data-des-generate]")
      .addEventListener("click", onGenerate);
    el.querySelector("[data-des-download]")
      .addEventListener("click", onDownloadPrompt);
    el.querySelector("[data-des-download-chain]")
      .addEventListener("click", onDownloadChain);
    return el;
  }

  /*
   * Mount for DE tools, remove for everything else. Forwarded from
   * de-ai-context maybeMount on every tool open; cheap, idempotent,
   * never throws into selectTool (caller guards, and so do we).
   */
  function maybeMount(tool) {
    if (!root || !root.document) return false;
    var doc = root.document;
    if (!isDeTool(tool)) {
      currentToolId = null;
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      return false;
    }
    if (!panel) panel = buildPanel(doc);
    var anchor = doc.getElementById("deAiContext") ||
      doc.getElementById("textUI") || doc.getElementById("toolExtras");
    if (anchor && anchor.parentNode && panel.previousSibling !== anchor) {
      anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    }
    if (currentToolId !== tool.id) {
      // Fresh tool: collapse. Prompt + generated cards persist so
      // switching tools does not destroy work in progress.
      currentToolId = tool.id;
      var body = panel.querySelector("[data-des-body]");
      var toggle = panel.querySelector("[data-des-toggle]");
      if (body) body.hidden = true;
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }
    return true;
  }

  // Deep-link boot: selectTool may have run before this deferred script.
  if (root && root.document && root.activeTool) {
    try { maybeMount(root.activeTool); } catch (e) { /* optional panel */ }
  }

  return {
    DE_CAT: DE_CAT,
    SAMPLE_PROMPT: SAMPLE_PROMPT,
    ARTIFACTS: ARTIFACTS,
    isDeTool: isDeTool,
    escapeHtml: escapeHtml,
    artifactsToExportSpec: artifactsToExportSpec,
    chainOutputsToExportSpec: chainOutputsToExportSpec,
    chainExport: chainExport,
    maybeMount: maybeMount
  };
});
