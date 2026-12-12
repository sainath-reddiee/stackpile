/*
 * Stackpile BYOK AI core (bring your own key). Lazy-loaded by AI tools only.
 * The browser calls the chosen provider DIRECTLY with the user's own key;
 * no Stackpile server/proxy/relay ever sees it. Keys live only in this
 * browser (localStorage on explicit persist save, sessionStorage otherwise),
 * go only in headers to the chosen provider, and never appear in URLs,
 * logs or errors (provider error text is scrubbed). Returns plain text;
 * callers escape before DOM insertion (escapeHtml provided).
 *
 * API: PROVIDERS (array, also keyed by id), provider(id),
 * saveKey(provider,key,{persist}) [default session-only; persist:true = remember on device],
 * getKey/hasKey/removeKey/removeAllKeys/maskedKey (masked string or null),
 * getSettings/setSettings ({defaultProvider,defaultModel,perProviderModel:{}},
 * extra keys like ollamaBaseUrl preserved),
 * testKey(provider,keyOverride?) -> {ok,models?:[ids],error?},
 * listModels(provider) -> [{id,label?}] live from provider models endpoint
 *   with user's key (cached; curated fallback: array.fallback),
 * cachedModels/allModels(provider) -> curated + cached fetched, deduped,
 * chat({provider,model,messages:[{role,parts:[{type:"text",text}|
 *   {type:"image",mime,dataB64}|{type:"pdf",mime,dataB64}]}],system,
 *   temperature,maxTokens,signal,onToken(textSoFar,delta),onUsage,baseUrl,
 *   timeoutMs}) -> {text,usage:{inputTokens,outputTokens,costUsd?}|null,
 *   model,provider,finishReason}. baseUrl honoured for Ollama only.
 *   timeoutMs bounds time to first response. No auto-retry (double-billing).
 * estimateTokens(text) rough chars/4, escapeHtml(s),
 * chunkText(text,{maxChars,overlap}), chunkPages(pages,{maxChars,overlap})
 *   pages: [string]|[{text,page}], chunks keep "[p.N]" markers.
 * Errors: Error {code,message,provider,status?} (see ERROR_CODES).
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.AiByok = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var LOCAL_KEYS = "stackpile_ai_keys_v1",
    SESSION_KEYS = "stackpile_ai_keys_session_v1",
    SETTINGS_KEY = "stackpile_ai_settings_v1", TEST_TIMEOUT_MS = 15000;

  // --- Provider registry
  function trimSlash(u) { return String(u || "").replace(/\/+$/, ""); }

  function makeBuilders(entry) {
    entry.modelsUrl = function (baseOverride) {
      var base = trimSlash(baseOverride || entry.baseUrl);
      if (entry.id === "ollama") return base + "/api/tags";
      return base + "/models";
    };
    entry.chatUrl = function (model, baseOverride) {
      var base = trimSlash(baseOverride || entry.baseUrl);
      if (entry.id === "gemini") {
        return base + "/models/" + encodeURIComponent(model || "") +
          ":streamGenerateContent?alt=sse";
      }
      if (entry.id === "anthropic") return base + "/messages";
      if (entry.id === "ollama") return base + "/v1/chat/completions";
      return base + "/chat/completions";
    };
    return entry;
  }

  function model(id, label, vision, pdf, contextK) {
    return { id: id, label: label, vision: !!vision, pdf: !!pdf, contextK: contextK || null };
  }

  var PROVIDER_LIST = [
    { id: "gemini", label: "Gemini", adapter: "gemini",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta", getKeyUrl: "https://aistudio.google.com/apikey",
      freeTier: true, keyHint: "Starts AIza", notes: "Free tier: Google may use prompts to improve its models. Paid tier prompts are not used for training.",
      curatedModels: [
        model("gemini-2.5-flash", "Gemini 2.5 Flash", true, true, 1000),
        model("gemini-2.5-pro", "Gemini 2.5 Pro", true, true, 1000),
        model("gemini-2.5-flash-lite", "Gemini 2.5 Flash-Lite", true, true, 1000),
        model("gemini-2.0-flash", "Gemini 2.0 Flash", true, true, 1000),
        model("gemini-2.0-flash-lite", "Gemini 2.0 Flash-Lite", true, true, 1000)
      ] },
    { id: "openrouter", label: "OpenRouter", adapter: "openai",
      baseUrl: "https://openrouter.ai/api/v1", getKeyUrl: "https://openrouter.ai/keys",
      freeTier: true, keyHint: "Starts sk-or-", notes: "One key, many models, some free. Prompts go via OpenRouter to the model's provider.",
      curatedModels: [
        model("openrouter/auto", "Auto", true, true, 200),
        model("google/gemini-2.5-flash", "Gemini 2.5 Flash", true, true, 1000),
        model("anthropic/claude-sonnet-4.5", "Claude Sonnet 4.5", true, true, 200),
        model("openai/gpt-4o-mini", "GPT-4o mini", true, false, 128),
        model("deepseek/deepseek-chat-v3-0324", "DeepSeek Chat V3", false, false, 128),
        model("meta-llama/llama-3.3-70b-instruct", "Llama 3.3 70B", false, false, 128),
        model("qwen/qwen-2.5-72b-instruct", "Qwen 2.5 72B", false, false, 128),
        model("google/gemini-2.5-flash-lite", "Gemini 2.5 Flash-Lite", true, true, 1000)
      ] },
    { id: "groq", label: "Groq", adapter: "openai",
      baseUrl: "https://api.groq.com/openai/v1", getKeyUrl: "https://console.groq.com/keys",
      freeTier: true, keyHint: "Starts gsk_", notes: "Free tier with rate limits; very fast. PDFs sent as extracted text.",
      curatedModels: [
        model("llama-3.3-70b-versatile", "Llama 3.3 70B Versatile", false, false, 128),
        model("llama-3.1-8b-instant", "Llama 3.1 8B Instant", false, false, 128),
        model("meta-llama/llama-4-scout-17b-16e-instruct", "Llama 4 Scout 17B", true, false, 128),
        model("meta-llama/llama-4-maverick-17b-128e-instruct", "Llama 4 Maverick 17B", true, false, 128),
        model("qwen/qwen3-32b", "Qwen3 32B", false, false, 128),
        model("openai/gpt-oss-120b", "GPT-OSS 120B", false, false, 128),
        model("openai/gpt-oss-20b", "GPT-OSS 20B", false, false, 128)
      ] },
    { id: "anthropic", label: "Anthropic", adapter: "anthropic",
      baseUrl: "https://api.anthropic.com/v1", getKeyUrl: "https://console.anthropic.com/settings/keys",
      freeTier: false, keyHint: "Starts sk-ant-", notes: "Paid credits required. Zero-data-retention orgs may block direct browser calls.",
      curatedModels: [
        model("claude-sonnet-4-5", "Claude Sonnet 4.5", true, true, 200),
        model("claude-haiku-4-5", "Claude Haiku 4.5", true, true, 200),
        model("claude-opus-4-5", "Claude Opus 4.5", true, true, 200),
        model("claude-sonnet-4-0", "Claude Sonnet 4", true, true, 200),
        model("claude-3-7-sonnet-latest", "Claude 3.7 Sonnet", true, true, 200),
        model("claude-3-5-haiku-latest", "Claude 3.5 Haiku", true, true, 200)
      ] },
    { id: "openai", label: "OpenAI", adapter: "openai",
      baseUrl: "https://api.openai.com/v1", getKeyUrl: "https://platform.openai.com/api-keys",
      freeTier: false, keyHint: "Starts sk-", notes: "Paid credits required (not ChatGPT Plus).",
      curatedModels: [
        model("gpt-4o-mini", "GPT-4o mini", true, true, 128),
        model("gpt-4o", "GPT-4o", true, true, 128),
        model("gpt-4.1-mini", "GPT-4.1 mini", true, true, 1000),
        model("gpt-4.1", "GPT-4.1", true, true, 1000),
        model("gpt-4.1-nano", "GPT-4.1 nano", true, true, 1000),
        model("o4-mini", "o4-mini", true, true, 200),
        model("gpt-5-mini", "GPT-5 mini", true, true, 400),
        model("gpt-5", "GPT-5", true, true, 400)
      ] },
    { id: "mistral", label: "Mistral", adapter: "openai",
      baseUrl: "https://api.mistral.ai/v1", getKeyUrl: "https://console.mistral.ai/api-keys/",
      freeTier: true, keyHint: "No fixed prefix", notes: "Free experiment tier with rate limits. PDFs sent as extracted text.",
      curatedModels: [
        model("mistral-small-latest", "Mistral Small", true, false, 128),
        model("mistral-medium-latest", "Mistral Medium", true, false, 128),
        model("codestral-latest", "Codestral", false, false, 256),
        model("mistral-large-latest", "Mistral Large", true, false, 128),
        model("ministral-8b-latest", "Ministral 8B", true, false, 128),
        model("pixtral-large-latest", "Pixtral Large", true, false, 128)
      ] },
    { id: "deepseek", label: "DeepSeek", adapter: "openai",
      baseUrl: "https://api.deepseek.com", getKeyUrl: "https://platform.deepseek.com/api_keys",
      freeTier: false, keyHint: "Starts sk-", notes: "Low-cost paid API. Prompts are processed in China. PDFs sent as extracted text.",
      curatedModels: [
        model("deepseek-chat", "DeepSeek Chat", false, false, 128),
        model("deepseek-reasoner", "DeepSeek Reasoner", false, false, 128)
      ] },
    { id: "ollama", label: "Ollama", adapter: "openai",
      baseUrl: "http://localhost:11434", getKeyUrl: "https://ollama.com/download",
      freeTier: true, keyHint: "No key needed", notes: "Local only; nothing leaves your machine. Start Ollama with OLLAMA_ORIGINS=https://stackpile.dev. PDFs sent as extracted text.",
      curatedModels: [
        model("llama3.1", "Llama 3.1", false, false, 128),
        model("qwen2.5", "Qwen 2.5", false, false, 128),
        model("llava", "LLaVA", true, false, 32),
        model("qwen2.5-coder", "Qwen 2.5 Coder", false, false, 128),
        model("deepseek-r1", "DeepSeek R1", false, false, 128),
        model("gemma3", "Gemma 3", true, false, 128),
        model("mistral", "Mistral", false, false, 32)
      ] }
  ].map(makeBuilders);

  var PROVIDERS = PROVIDER_LIST.slice();
  PROVIDER_LIST.forEach(function (p) { PROVIDERS[p.id] = p; });

  function provider(id) {
    for (var i = 0; i < PROVIDER_LIST.length; i++) {
      if (PROVIDER_LIST[i].id === id) return PROVIDER_LIST[i];
    }
    return null;
  }

  // --- Storage (guarded; in-memory fallback for private mode / Node)
  var memoryStores = { local: {}, session: {} };

  function storage(kind) {
    try {
      var s = kind === "local"
        ? (typeof localStorage !== "undefined" ? localStorage : null)
        : (typeof sessionStorage !== "undefined" ? sessionStorage : null);
      if (!s) return null;
      var probe = "__stackpile_probe__";
      s.setItem(probe, "1"); s.removeItem(probe);
      return s;
    } catch (e) { return null; }
  }

  function readJson(kind, name) {
    var s = storage(kind);
    try {
      var raw = s ? s.getItem(name) : memoryStores[kind][name];
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) { return {}; }
  }

  function writeJson(kind, name, value) {
    var s = storage(kind);
    try {
      if (value === null) {
        if (s) s.removeItem(name); else delete memoryStores[kind][name];
      } else if (s) s.setItem(name, JSON.stringify(value));
      else memoryStores[kind][name] = JSON.stringify(value);
    } catch (e) {
      try {
        if (value === null) delete memoryStores[kind][name];
        else memoryStores[kind][name] = JSON.stringify(value);
      } catch (ignore) {}
    }
  }

  /* Central-store change notice: every BYOK tool reads this same store, so
     a key saved anywhere (AI Settings, inline add, Workflow) refreshes all
     mounted provider bars. Detail carries provider id only, never the key. */
  function emitKeysChanged(providerId) {
    try {
      if (typeof window !== "undefined" && window.dispatchEvent &&
          typeof CustomEvent !== "undefined") {
        window.dispatchEvent(new CustomEvent("stackpile:ai-keys-changed",
          { detail: { provider: providerId || null } }));
      }
    } catch (e) { /* notice is best-effort */ }
  }

  function saveKey(providerId, key, opts) {
    var persist = !!(opts && opts.persist === true);
    var clean = typeof key === "string" ? key.trim() : "";
    if (!clean) { removeKey(providerId); return false; }
    var local = readJson("local", LOCAL_KEYS);
    var session = readJson("session", SESSION_KEYS);
    if (persist) {
      local[providerId] = clean;
      delete session[providerId];
    } else {
      session[providerId] = clean;
      delete local[providerId];
    }
    writeJson("local", LOCAL_KEYS, local);
    writeJson("session", SESSION_KEYS, session);
    emitKeysChanged(providerId);
    return true;
  }

  function getKey(providerId) {
    var session = readJson("session", SESSION_KEYS);
    if (typeof session[providerId] === "string" && session[providerId]) {
      return session[providerId];
    }
    var local = readJson("local", LOCAL_KEYS);
    if (typeof local[providerId] === "string" && local[providerId]) {
      return local[providerId];
    }
    return null;
  }

  function hasKey(providerId) { return !!getKey(providerId); }

  function removeKey(providerId) {
    var local = readJson("local", LOCAL_KEYS);
    var session = readJson("session", SESSION_KEYS);
    delete local[providerId];
    delete session[providerId];
    writeJson("local", LOCAL_KEYS, local);
    writeJson("session", SESSION_KEYS, session);
    emitKeysChanged(providerId);
  }

  /* "session" | "device" | null — where a saved key lives (never the value). */
  function keyPersistence(providerId) {
    var session = readJson("session", SESSION_KEYS);
    if (typeof session[providerId] === "string" && session[providerId]) return "session";
    var local = readJson("local", LOCAL_KEYS);
    if (typeof local[providerId] === "string" && local[providerId]) return "device";
    return null;
  }

  /* Provider ids with a saved key, for status summaries. Ids only. */
  function savedProviders() {
    return PROVIDER_LIST.filter(function (p) { return hasKey(p.id); })
      .map(function (p) { return p.id; });
  }

  function removeAllKeys() {
    writeJson("local", LOCAL_KEYS, null);
    writeJson("session", SESSION_KEYS, null);
    memoryStores.local = {}; memoryStores.session = {};
    emitKeysChanged(null);
  }

  function maskedKey(providerId) {
    var key = getKey(providerId);
    if (!key) return null;
    if (key.length <= 8) return "…" + key.slice(-2);
    return key.slice(0, 3) + "…" + key.slice(-4);
  }

  function getSettings() {
    var stored = readJson("local", SETTINGS_KEY);
    var out = {
      defaultProvider: stored.defaultProvider || null,
      defaultModel: stored.defaultModel || null,
      perProviderModel: (stored.perProviderModel &&
        typeof stored.perProviderModel === "object") ? stored.perProviderModel : {}
    };
    Object.keys(stored).forEach(function (k) {
      if (!(k in out)) out[k] = stored[k];
    });
    return out;
  }

  function setSettings(patch) {
    var current = getSettings();
    if (patch && typeof patch === "object") {
      Object.keys(patch).forEach(function (k) {
        if (k === "perProviderModel" && patch[k] && typeof patch[k] === "object") {
          var merged = {};
          Object.keys(current.perProviderModel).forEach(function (p) {
            merged[p] = current.perProviderModel[p];
          });
          Object.keys(patch[k]).forEach(function (p) { merged[p] = patch[k][p]; });
          current.perProviderModel = merged;
        } else {
          current[k] = patch[k];
        }
      });
    }
    writeJson("local", SETTINGS_KEY, current);
    return current;
  }

  // --- Typed errors + key scrubbing
  function scrub(text, key) {
    var out = String(text == null ? "" : text);
    if (key) out = out.split(key).join("[redacted]");
    out = out.replace(/Bearer\s+[A-Za-z0-9._\-]{8,}/g, "Bearer [redacted]");
    return out;
  }

  function typedError(code, message, providerId, status, key) {
    var err = new Error(scrub(message, key));
    err.code = code;
    err.provider = providerId || null;
    if (status != null) err.status = status;
    return err;
  }

  function plainError(err, providerId, key) {
    var out = {
      code: (err && err.code) || "provider-error",
      message: scrub((err && err.message) || "Something went wrong.", key),
      provider: (err && err.provider) || providerId || null
    };
    if (err && err.status != null) out.status = err.status;
    return out;
  }

  function providerErrorMessage(bodyText, key) {
    var text = String(bodyText || "").trim();
    if (!text) return "";
    try {
      var j = JSON.parse(text);
      var msg = (j.error && (j.error.message || j.error.type || j.error.code)) ||
        j.message || j.detail || "";
      if (typeof msg !== "string") msg = JSON.stringify(msg);
      return scrub(msg, key).slice(0, 300);
    } catch (e) {
      return scrub(text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " "), key)
        .trim().slice(0, 300);
    }
  }

  function mapHttpError(status, bodyText, entry, key, context) {
    var detail = providerErrorMessage(bodyText, key);
    var hay = (detail + " " + String(bodyText || "")).toLowerCase();
    var label = entry ? entry.label : "The provider";
    var code, message;
    function has() {
      for (var i = 0; i < arguments.length; i++) {
        if (hay.indexOf(arguments[i]) !== -1) return true;
      }
      return false;
    }
    if (has("insufficient_quota", "quota exceeded", "exceeded your current quota",
            "resource_exhausted", "resource exhausted")) {
      code = "quota";
      message = label + " says your quota is used up. Check plan limits or wait for reset.";
    } else if (status === 402 || has("insufficient balance", "insufficient credit",
            "insufficient credits", "not enough credit", "billing", "payment required",
            "credit balance is too low")) {
      code = "credit";
      message = label + " says this account has no credit left. Add credit, then retry.";
    } else if (status === 401 || (status === 403 && has("api key", "api_key", "unauthorized",
            "authentication", "invalid key")) || has("invalid api key", "incorrect api key",
            "invalid_api_key", "api key not valid", "api_key_invalid")) {
      code = "invalid-key";
      message = label + " rejected this API key. Check it is complete and still active.";
    } else if (status === 429 || has("rate limit", "rate_limit", "too many requests")) {
      code = "rate-limit";
      message = label + " is rate-limiting this key. Wait a little and retry.";
    } else if (status === 413 || has("context length", "context_length", "too long",
            "maximum context", "token limit", "input is too", "prompt is too",
            "exceeds the maximum", "request too large")) {
      code = "context-too-long";
      message = "Input too long for this model. Shorten it, split it, or pick a larger-context model.";
    } else if (has("safety", "blocked", "content_filter", "content filter",
            "prohibited content", "finishreason\": \"safety")) {
      code = "blocked";
      message = label + " blocked this under its safety policy. Rephrase or switch provider.";
    } else if ((status === 404 && context === "chat") ||
               has("model not found", "model_not_found", "does not exist",
                   "unknown model", "invalid model", "no such model",
                   "not a valid model", "model is not available")) {
      code = "model-not-found";
      message = label + " could not find that model for this key. Pick one from the list.";
    } else if (status === 403) {
      code = "invalid-key";
      message = label + " refused this key (403); it may lack permission for this model.";
    } else {
      code = "provider-error";
      message = label + " returned an error (" + status + "). Retry or switch model/provider.";
    }
    if (detail) message += " Provider said: " + detail;
    return typedError(code, message, entry && entry.id, status, key);
  }

  function networkError(entry, key) {
    var label = entry ? entry.label : "The provider";
    var message = "Could not reach " + label + " from your browser. " +
      "This opaque network/CORS failure hides the exact cause: no connection, " +
      "ad-blocker/VPN, provider down, or the browser blocked from calling " +
      "the provider directly (CORS). ";
    if (entry && entry.id === "openai") {
      message += "Note: OpenAI returns this same opaque failure for some " +
        "invalid keys, so double-check the key. ";
    }
    if (entry && entry.id === "anthropic") {
      message += "Note: Anthropic zero-data-retention orgs block direct " +
        "browser calls, which looks exactly like this. ";
    }
    if (entry && entry.id === "ollama") {
      message += "Check Ollama is running at that URL with " +
        "OLLAMA_ORIGINS=https://stackpile.dev. ";
    }
    message += "Your key was not sent anywhere except " + label + ".";
    return typedError("cors-or-network", message, entry && entry.id, null, key);
  }

  // --- Fetch plumbing: abort/timeout linking, headers
  function resolveBase(entry, opts) {
    if (!entry || entry.id !== "ollama") return entry ? entry.baseUrl : "";
    var settings = getSettings();
    var base = (opts && opts.baseUrl) || settings.ollamaBaseUrl ||
      (settings.baseUrls && settings.baseUrls.ollama) || entry.baseUrl;
    base = trimSlash(String(base).trim());
    if (base && !/^https?:\/\//i.test(base)) base = "http://" + base;
    base = base.replace(/\/v1$/i, ""); // accept .../v1 as the root too
    return base || entry.baseUrl;
  }

  function headersFor(entry, key, streaming) {
    var h = { "Content-Type": "application/json" };
    if (streaming) h["Accept"] = "text/event-stream";
    if (entry.adapter === "anthropic") {
      if (key) h["x-api-key"] = key;
      h["anthropic-version"] = "2023-06-01";
      h["anthropic-dangerous-direct-browser-access"] = "true";
    } else if (entry.adapter === "gemini") {
      if (key) h["x-goog-api-key"] = key; // header only, never ?key= in URL
    } else if (key) {
      h["Authorization"] = "Bearer " + key;
    }
    if (entry.id === "openrouter") {
      h["HTTP-Referer"] = "https://stackpile.dev";
      h["X-Title"] = "Stackpile";
    }
    return h;
  }

  function linkedSignal(externalSignal, timeoutMs, entry, key) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timedOut = false, userAborted = false, timer = null, onAbort = null;
    if (controller && externalSignal) {
      if (externalSignal.aborted) { userAborted = true; controller.abort(); }
      else if (externalSignal.addEventListener) {
        onAbort = function () { userAborted = true; controller.abort(); };
        externalSignal.addEventListener("abort", onAbort);
      }
    }
    if (controller && timeoutMs) {
      timer = setTimeout(function () { timedOut = true; controller.abort(); }, timeoutMs);
    }
    return {
      signal: controller ? controller.signal : externalSignal,
      cleanup: function () {
        if (timer) clearTimeout(timer);
        if (onAbort && externalSignal.removeEventListener) {
          externalSignal.removeEventListener("abort", onAbort);
        }
      },
      failure: function () {
        if (timedOut) {
          return typedError("timeout",
            (entry ? entry.label : "The provider") + " did not respond in time. " +
            "Check your connection and try again.", entry && entry.id, null, key);
        }
        if (userAborted || (externalSignal && externalSignal.aborted)) {
          return typedError("aborted", "Request cancelled.",
            entry && entry.id, null, key);
        }
        return null;
      }
    };
  }

  function raceAbort(promise, link, entry, key) {
    if (!link.signal || !link.signal.addEventListener) return promise;
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        if (link.signal.aborted) reject(link.failure() ||
          typedError("aborted", "Request cancelled.", entry && entry.id, null, key));
        else link.signal.addEventListener("abort", function () {
          reject(link.failure() ||
            typedError("aborted", "Request cancelled.", entry && entry.id, null, key));
        }, { once: true });
      })
    ]);
  }

  function doFetch(url, init, entry, key, link) {
    var fetchFn = typeof fetch !== "undefined" ? fetch : null;
    if (!fetchFn) return Promise.reject(networkError(entry, key));
    var opts = {};
    Object.keys(init || {}).forEach(function (k) { opts[k] = init[k]; });
    opts.referrerPolicy = "no-referrer";
    if (link && link.signal) opts.signal = link.signal;
    var pending;
    try { pending = Promise.resolve(fetchFn(url, opts)); }
    catch (e) { pending = Promise.reject(e); }
    if (link) pending = raceAbort(pending, link, entry, key);
    return pending.catch(function (err) {
      if (err && typeof err.code === "string") throw err; // already typed (aborted/timeout)
      var failure = link && link.failure();
      if (failure) throw failure;
      if (err && (err.name === "AbortError" || err.name === "TimeoutError")) {
        throw typedError("aborted", "Request cancelled.", entry && entry.id, null, key);
      }
      throw networkError(entry, key);
    });
  }

  function readBodyText(response, entry, key, link) {
    var pending;
    if (response && typeof response.text === "function") {
      try { pending = Promise.resolve(response.text()); }
      catch (e) { pending = Promise.reject(e); }
    } else pending = Promise.resolve("");
    if (link) pending = raceAbort(pending, link, entry, key);
    return pending.catch(function (err) {
      if (err && typeof err.code === "string") throw err;
      var failure = link && link.failure();
      if (failure) throw failure;
      throw networkError(entry, key);
    });
  }

  // --- SSE parsing (robust to arbitrary chunk splits)
  function createSseParser(onEvent) {
    var buffer = "", dataLines = [], eventType = "";
    function dispatch() {
      if (dataLines.length) onEvent({ event: eventType || "message", data: dataLines.join("\n") });
      dataLines = []; eventType = "";
    }
    function handleLine(line) {
      if (line === "") { dispatch(); return; }
      if (line.charAt(0) === ":") return; // comment / keepalive
      var idx = line.indexOf(":");
      var field = idx === -1 ? line : line.slice(0, idx);
      var value = idx === -1 ? "" : line.slice(idx + 1);
      if (value.charAt(0) === " ") value = value.slice(1);
      if (field === "data") dataLines.push(value);
      else if (field === "event") eventType = value;
    }
    function drain(final) {
      for (;;) {
        var i = -1, isCr = false;
        for (var j = 0; j < buffer.length; j++) {
          if (buffer[j] === "\n") { i = j; break; }
          if (buffer[j] === "\r") { i = j; isCr = true; break; }
        }
        if (i === -1) break;
        if (isCr && i === buffer.length - 1 && !final) break; // may be CRLF split
        var line = buffer.slice(0, i);
        var consumed = i + 1;
        if (isCr && buffer[i + 1] === "\n") consumed = i + 2;
        buffer = buffer.slice(consumed);
        handleLine(line);
      }
      if (final) {
        if (buffer) { var rest = buffer; buffer = ""; handleLine(rest.replace(/\r$/, "")); }
        dispatch();
      }
    }
    return {
      push: function (text) { buffer += text; drain(false); },
      end: function () { drain(true); }
    };
  }

  // --- Message conversion
  function stripDataUrl(dataB64) {
    var s = String(dataB64 || "");
    var comma = s.indexOf(",");
    if (s.slice(0, 5) === "data:" && comma !== -1) return s.slice(comma + 1);
    return s;
  }

  function normaliseMessages(messages) {
    if (!Array.isArray(messages)) return [];
    return messages.map(function (m) {
      if (!m) return { role: "user", parts: [] };
      var parts = m.parts;
      if (!Array.isArray(parts)) {
        if (typeof m.content === "string") parts = [{ type: "text", text: m.content }];
        else if (typeof m.text === "string") parts = [{ type: "text", text: m.text }];
        else parts = [];
      }
      return { role: m.role || "user", parts: parts };
    });
  }

  var PDF_FILE_PART_PROVIDERS = { openai: true, openrouter: true };

  function assertPdfSupported(entry, messages, key) {
    if (entry.adapter === "anthropic" || entry.adapter === "gemini") return;
    if (PDF_FILE_PART_PROVIDERS[entry.id]) return;
    for (var i = 0; i < messages.length; i++) {
      for (var j = 0; j < messages[i].parts.length; j++) {
        if (messages[i].parts[j].type === "pdf") {
          throw typedError("provider-error",
            entry.label + " cannot accept PDF files. Extract the PDF text first, or pick Gemini/Claude/OpenAI/OpenRouter.", entry.id, null, key);
        }
      }
    }
  }

  function openAiContent(entry, parts) {
    var onlyText = parts.every(function (p) { return p.type === "text"; });
    if (onlyText) {
      return parts.map(function (p) { return p.text || ""; }).join("");
    }
    var out = [];
    parts.forEach(function (p) {
      if (p.type === "text") out.push({ type: "text", text: p.text || "" });
      else if (p.type === "image") {
        out.push({
          type: "image_url",
          image_url: { url: "data:" + (p.mime || "image/png") + ";base64," + stripDataUrl(p.dataB64) }
        });
      } else if (p.type === "pdf") {
        out.push({
          type: "file",
          file: {
            filename: p.filename || "document.pdf",
            file_data: "data:application/pdf;base64," + stripDataUrl(p.dataB64)
          }
        });
      }
    });
    return out;
  }

  function buildChatRequest(entry, modelId, messages, opts, key) {
    var systemTexts = [];
    if (opts.system) systemTexts.push(String(opts.system));
    var rest = [];
    messages.forEach(function (m) {
      if (m.role === "system") {
        m.parts.forEach(function (p) { if (p.type === "text") systemTexts.push(p.text || ""); });
      } else rest.push(m);
    });
    var system = systemTexts.join("\n\n");
    var temperature = typeof opts.temperature === "number" ? opts.temperature : undefined;
    var maxTokens = typeof opts.maxTokens === "number" ? opts.maxTokens : undefined;

    if (entry.adapter === "anthropic") {
      var aBody = {
        model: modelId,
        max_tokens: maxTokens || 4096,
        stream: true,
        messages: rest.map(function (m) {
          return {
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.parts.map(function (p) {
              if (p.type === "image") {
                return { type: "image", source: { type: "base64", media_type: p.mime || "image/png", data: stripDataUrl(p.dataB64) } };
              }
              if (p.type === "pdf") {
                return { type: "document", source: { type: "base64", media_type: "application/pdf", data: stripDataUrl(p.dataB64) } };
              }
              return { type: "text", text: p.text || "" };
            })
          };
        })
      };
      if (system) aBody.system = system;
      if (temperature !== undefined) aBody.temperature = temperature;
      return aBody;
    }

    if (entry.adapter === "gemini") {
      var gBody = {
        contents: rest.map(function (m) {
          return {
            role: m.role === "assistant" ? "model" : "user",
            parts: m.parts.map(function (p) {
              if (p.type === "image") {
                return { inlineData: { mimeType: p.mime || "image/png", data: stripDataUrl(p.dataB64) } };
              }
              if (p.type === "pdf") {
                return { inlineData: { mimeType: "application/pdf", data: stripDataUrl(p.dataB64) } };
              }
              return { text: p.text || "" };
            })
          };
        })
      };
      if (system) gBody.systemInstruction = { parts: [{ text: system }] };
      var gen = {};
      if (temperature !== undefined) gen.temperature = temperature;
      if (maxTokens !== undefined) gen.maxOutputTokens = maxTokens;
      if (Object.keys(gen).length) gBody.generationConfig = gen;
      return gBody;
    }

    var oMessages = [];
    if (system) oMessages.push({ role: "system", content: system });
    rest.forEach(function (m) {
      oMessages.push({
        role: m.role === "assistant" ? "assistant" : "user",
        content: openAiContent(entry, m.parts)
      });
    });
    var oBody = { model: modelId, messages: oMessages, stream: true };
    if (temperature !== undefined) oBody.temperature = temperature;
    if (maxTokens !== undefined) oBody.max_tokens = maxTokens;
    if (entry.id === "openai" || entry.id === "openrouter") {
      oBody.stream_options = { include_usage: true };
    }
    return oBody;
  }

  // --- Stream event interpretation
  function usageFrom(raw) {
    if (!raw || typeof raw !== "object") return null;
    var input = raw.prompt_tokens != null ? raw.prompt_tokens
      : raw.input_tokens != null ? raw.input_tokens
      : raw.promptTokenCount != null ? raw.promptTokenCount : null;
    var output = raw.completion_tokens != null ? raw.completion_tokens
      : raw.output_tokens != null ? raw.output_tokens
      : raw.candidatesTokenCount != null ? raw.candidatesTokenCount : null;
    if (input == null && output == null) return null;
    var usage = { inputTokens: input, outputTokens: output };
    if (typeof raw.cost === "number") usage.costUsd = raw.cost;
    return usage;
  }

  function applyStreamEvent(entry, evt, state, key, onDelta) {
    var data = evt.data.trim();
    if (!data || data === "[DONE]") return;
    var j;
    try { j = JSON.parse(data); } catch (e) { return; } // keepalive noise
    if (j.error) {
      var status = typeof j.error.code === "number" ? j.error.code
        : typeof j.error.status === "number" ? j.error.status : null;
      throw mapHttpError(status || 502, data, entry, key, "chat");
    }
    var delta = "";

    if (entry.adapter === "anthropic") {
      if (evt.event === "error" || j.type === "error") {
        throw mapHttpError(502, data, entry, key, "chat");
      }
      if (j.type === "message_start" && j.message) {
        var u0 = usageFrom(j.message.usage);
        if (u0) state.usage = mergeUsage(state.usage, u0);
      } else if (j.type === "content_block_delta" && j.delta) {
        if (typeof j.delta.text === "string") delta = j.delta.text;
      } else if (j.type === "content_block_start" && j.content_block &&
                 typeof j.content_block.text === "string") {
        delta = j.content_block.text;
      } else if (Array.isArray(j.content)) {
        delta = j.content.map(function (b) { return b.text || ""; }).join("");
        if (j.stop_reason) state.finishReason = j.stop_reason;
        var u2 = usageFrom(j.usage);
        if (u2) state.usage = mergeUsage(state.usage, u2);
      } else if (j.type === "message_delta") {
        if (j.delta && j.delta.stop_reason) state.finishReason = j.delta.stop_reason;
        var u1 = usageFrom(j.usage);
        if (u1) state.usage = mergeUsage(state.usage, u1);
      }
      if (state.finishReason === "refusal") state.blocked = true;
    } else if (entry.adapter === "gemini") {
      if (j.promptFeedback && j.promptFeedback.blockReason) state.blocked = true;
      var cand = j.candidates && j.candidates[0];
      if (cand) {
        var parts = (cand.content && cand.content.parts) || [];
        delta = parts.map(function (p) { return p.thought ? "" : (p.text || ""); }).join("");
        if (cand.finishReason) state.finishReason = cand.finishReason;
        if (cand.finishReason === "SAFETY" || cand.finishReason === "PROHIBITED_CONTENT" ||
            cand.finishReason === "BLOCKLIST" || cand.finishReason === "SPII") {
          state.blocked = true;
        }
      }
      var gu = usageFrom(j.usageMetadata);
      if (gu) state.usage = mergeUsage(state.usage, gu);
    } else {
      var choice = j.choices && j.choices[0];
      if (choice) {
        var d = choice.delta || choice.message || {};
        if (typeof d.content === "string") delta = d.content;
        else if (Array.isArray(d.content)) {
          delta = d.content.map(function (p) { return p.text || ""; }).join("");
        }
        if (choice.finish_reason) state.finishReason = choice.finish_reason;
        if (choice.finish_reason === "content_filter") state.blocked = true;
      }
      var ou = usageFrom(j.usage) || usageFrom(j.x_groq && j.x_groq.usage);
      if (ou) state.usage = mergeUsage(state.usage, ou);
    }

    if (delta) {
      state.text += delta;
      if (onDelta) onDelta(state.text, delta);
    }
  }

  function mergeUsage(prev, next) {
    if (!prev) return next;
    var out = {
      inputTokens: next.inputTokens != null ? next.inputTokens : prev.inputTokens,
      outputTokens: next.outputTokens != null ? next.outputTokens : prev.outputTokens
    };
    if (next.costUsd != null) out.costUsd = next.costUsd;
    else if (prev.costUsd != null) out.costUsd = prev.costUsd;
    return out;
  }

  function consumeStream(response, entry, key, link, state, onDelta) {
    var sawEvent = false, raw = "";
    var parser = createSseParser(function (evt) {
      sawEvent = true;
      applyStreamEvent(entry, evt, state, key, onDelta);
    });
    function feed(text) {
      if (raw.length < 262144) raw += text;
      parser.push(text);
    }
    function finish() {
      parser.end();
      if (!sawEvent && raw.trim()) {
        applyStreamEvent(entry, { event: "message", data: raw.trim() }, state, key, onDelta);
      }
    }
    var body = response && response.body;
    var next = null, cancel = null;
    if (body && typeof body.getReader === "function") {
      var reader = body.getReader();
      next = function () { return reader.read(); };
      cancel = function () { try { reader.cancel(); } catch (e) {} };
    } else if (body && typeof Symbol !== "undefined" && body[Symbol.asyncIterator]) {
      var iterator = body[Symbol.asyncIterator]();
      next = function () { return iterator.next(); };
    }
    if (!next) {
      return readBodyText(response, entry, key, link).then(function (text) {
        feed(text); finish();
      });
    }
    var decoder = typeof TextDecoder !== "undefined" ? new TextDecoder() : null;
    function pump() {
      var failure = link.failure();
      if (failure) { if (cancel) cancel(); throw failure; }
      return raceAbort(Promise.resolve(next()), link, entry, key).then(function (result) {
        if (result.done) {
          if (decoder) { var tail = decoder.decode(); if (tail) feed(tail); }
          finish();
          return null;
        }
        var chunk = result.value;
        if (typeof chunk === "string") feed(chunk);
        else if (chunk && decoder) feed(decoder.decode(chunk, { stream: true }));
        else if (chunk) feed(String(chunk));
        return pump();
      });
    }
    return pump().catch(function (err) {
      if (err && typeof err.code === "string") throw err;
      var failure = link.failure();
      if (failure) throw failure;
      if (err && err.name === "AbortError") {
        throw typedError("aborted", "Request cancelled.", entry.id, null, key);
      }
      throw networkError(entry, key);
    });
  }

  // --- Models list + key test
  function parseModels(entry, raw) {
    var j;
    try { j = JSON.parse(raw); } catch (e) { return []; }
    var out = [];
    if (entry.id === "ollama") {
      (j.models || []).forEach(function (m) {
        var id = m.name || m.model;
        if (id) out.push({ id: id, label: id });
      });
    } else if (entry.adapter === "gemini") {
      (j.models || []).forEach(function (m) {
        var methods = m.supportedGenerationMethods;
        if (Array.isArray(methods) && methods.indexOf("generateContent") === -1) return;
        var id = String(m.name || "").replace(/^models\//, "");
        if (id) out.push({ id: id, label: m.displayName || id });
      });
    } else {
      (j.data || []).forEach(function (m) {
        if (m && m.id) out.push({ id: m.id, label: m.display_name || m.name || m.id });
      });
    }
    return out;
  }

  function fetchModels(entry, key, opts) {
    var base = resolveBase(entry, opts);
    var link = linkedSignal(opts && opts.signal,
      (opts && opts.timeoutMs) || TEST_TIMEOUT_MS, entry, key);
    return doFetch(entry.modelsUrl(base), {
      method: "GET",
      headers: headersFor(entry, key, false)
    }, entry, key, link).then(function (response) {
      return readBodyText(response, entry, key, link).then(function (text) {
        link.cleanup();
        if (!response.ok) throw mapHttpError(response.status, text, entry, key, "models");
        return parseModels(entry, text);
      });
    }).catch(function (err) {
      link.cleanup();
      throw err;
    });
  }

  function unknownProvider(providerId) {
    return typedError("provider-error",
      "Unknown provider \"" + String(providerId) + "\". Pick one of: " +
      PROVIDER_LIST.map(function (p) { return p.id; }).join(", ") + ".",
      providerId || null);
  }

  function testKey(providerId, keyOverride, opts) {
    var entry = provider(providerId);
    if (!entry) {
      return Promise.resolve({ ok: false, error: plainError(unknownProvider(providerId), providerId) });
    }
    var key = typeof keyOverride === "string" && keyOverride.trim()
      ? keyOverride.trim() : getKey(providerId);
    if (!key && entry.id !== "ollama") {
      return Promise.resolve({
        ok: false,
        error: plainError(typedError("no-key",
          "No API key saved for " + entry.label + " yet.",
          entry.id), entry.id)
      });
    }
    var validate = entry.id === "openrouter"
      ? validateOpenRouterKey(entry, key, opts || {})
      : Promise.resolve();
    return validate.then(function () {
      return fetchModels(entry, key, opts || {});
    }).then(function (models) {
      cacheModels(providerId, models);
      return { ok: true, models: models.map(function (m) { return m.id; }) };
    }).catch(function (err) {
      return { ok: false, error: plainError(err, entry.id, key) };
    });
  }

  /* OpenRouter's /models listing is public: it answers 200 for any string,
     so it cannot validate a key. GET /auth/key is authenticated and 401s
     on a bad key. Validate there first; only then list models for the
     picker. */
  function validateOpenRouterKey(entry, key, opts) {
    var link = linkedSignal(opts && opts.signal,
      (opts && opts.timeoutMs) || TEST_TIMEOUT_MS, entry, key);
    return doFetch(trimSlash(entry.baseUrl) + "/auth/key", {
      method: "GET",
      headers: headersFor(entry, key, false)
    }, entry, key, link).then(function (response) {
      return readBodyText(response, entry, key, link).then(function (text) {
        link.cleanup();
        if (!response.ok) throw mapHttpError(response.status, text, entry, key, "models");
      });
    }).catch(function (err) {
      link.cleanup();
      throw err;
    });
  }

  /* Fetched model lists are cached (ids+labels only, never keys) in
     settings so every tool bar reuses the full provider list after one
     fetch in AI Settings. */
  function cachedModels(providerId) {
    var entry = provider(providerId);
    if (!entry) return [];
    var cache = getSettings().fetchedModels;
    var list = cache && Array.isArray(cache[providerId]) ? cache[providerId] : [];
    return list.filter(function (m) { return m && m.id; })
      .map(function (m) { return { id: m.id, label: m.label || m.id }; });
  }
  function cacheModels(providerId, models) {
    try {
      var settings = getSettings();
      var cache = (settings.fetchedModels && typeof settings.fetchedModels === "object")
        ? settings.fetchedModels : {};
      cache[providerId] = models.slice(0, 2000).map(function (m) {
        return { id: m.id, label: m.label || m.id };
      });
      setSettings({ fetchedModels: cache });
    } catch (e) { /* cache is best-effort */ }
  }
  /* Curated first (with capability bits), then fetched/cached, deduped. */
  function allModels(providerId) {
    var entry = provider(providerId);
    if (!entry) return [];
    var seen = {}, out = [];
    entry.curatedModels.forEach(function (m) {
      if (!seen[m.id]) { seen[m.id] = 1; out.push({ id: m.id, label: m.label, vision: m.vision, pdf: m.pdf, contextK: m.contextK, curated: true }); }
    });
    cachedModels(providerId).forEach(function (m) {
      if (!seen[m.id]) { seen[m.id] = 1; out.push({ id: m.id, label: m.label, fetched: true }); }
    });
    return out;
  }

  function listModels(providerId, opts) {
    var entry = provider(providerId);
    if (!entry) return Promise.reject(unknownProvider(providerId));
    var key = (opts && typeof opts.key === "string" && opts.key.trim())
      ? opts.key.trim() : getKey(providerId);
    return fetchModels(entry, key, opts || {}).then(function (models) {
      if (!models.length) throw typedError("provider-error",
        entry.label + " returned no models.", entry.id, null, key);
      models.fallback = false;
      cacheModels(providerId, models);
      return models;
    }).catch(function (err) {
      var curated = entry.curatedModels.map(function (m) {
        return { id: m.id, label: m.label, vision: m.vision, pdf: m.pdf, contextK: m.contextK };
      });
      curated.fallback = true;
      curated.error = plainError(err, entry.id, key);
      return curated;
    });
  }

  // --- Chat
  function chat(opts) {
    opts = opts || {};
    var entry = provider(opts.provider);
    if (!entry) return Promise.reject(unknownProvider(opts.provider));
    var settings = getSettings();
    var modelId = opts.model ||
      (settings.perProviderModel && settings.perProviderModel[entry.id]) ||
      settings.defaultModel ||
      (entry.curatedModels[0] && entry.curatedModels[0].id);
    var key = typeof opts.key === "string" && opts.key.trim()
      ? opts.key.trim() : getKey(entry.id);
    if (!key && entry.id !== "ollama") {
      return Promise.reject(typedError("no-key",
        "No API key saved for " + entry.label + " yet. Add your own key; it stays in your browser.", entry.id));
    }
    var messages = normaliseMessages(opts.messages);
    if (!messages.length) {
      return Promise.reject(typedError("provider-error",
        "Nothing to send: empty message list.", entry.id, null, key));
    }
    try { assertPdfSupported(entry, messages, key); }
    catch (e) { return Promise.reject(e); }

    var base = resolveBase(entry, opts);
    var url = entry.chatUrl(modelId, base);
    var body = buildChatRequest(entry, modelId, messages, opts, key);
    var link = linkedSignal(opts.signal, opts.timeoutMs || null, entry, key);
    var state = { text: "", usage: null, finishReason: null, blocked: false };
    var onDelta = typeof opts.onToken === "function" ? opts.onToken : null;

    return doFetch(url, {
      method: "POST",
      headers: headersFor(entry, key, true),
      body: JSON.stringify(body)
    }, entry, key, link).then(function (response) {
      if (!response.ok) {
        return readBodyText(response, entry, key, link).then(function (text) {
          throw mapHttpError(response.status, text, entry, key, "chat");
        });
      }
      return consumeStream(response, entry, key, link, state, onDelta);
    }).then(function () {
      link.cleanup();
      if (state.blocked) {
        var blockedErr = typedError("blocked",
          entry.label + " blocked this under its safety policy. Rephrase or switch provider.", entry.id, null, key);
        blockedErr.partialText = state.text;
        throw blockedErr;
      }
      if (state.usage && typeof opts.onUsage === "function") {
        try { opts.onUsage(state.usage); } catch (e) {}
      }
      return {
        text: state.text,
        usage: state.usage,
        model: modelId,
        provider: entry.id,
        finishReason: state.finishReason || null
      };
    }).catch(function (err) {
      link.cleanup();
      if (err && err.code === "aborted" && state.text && err.partialText == null) {
        err.partialText = state.text;
      }
      throw err;
    });
  }

  // --- Small helpers
  function estimateTokens(text) {
    if (text == null) return 0;
    var s = String(text);
    if (!s) return 0;
    return Math.ceil(s.length / 4);
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function chunkText(text, opts) {
    opts = opts || {};
    var maxChars = Math.max(100, opts.maxChars || 12000);
    var overlap = Math.max(0, Math.min(opts.overlap || 0, Math.floor(maxChars / 2)));
    var s = String(text == null ? "" : text);
    if (!s.trim()) return [];
    if (s.length <= maxChars) return [s];
    var chunks = [];
    var start = 0;
    while (start < s.length) {
      var end = Math.min(start + maxChars, s.length);
      if (end < s.length) {
        var windowStart = start + Math.floor(maxChars * 0.6);
        var slice = s.slice(windowStart, end);
        var cut = -1;
        var candidates = ["\n\n", "\n", ". ", " "];
        for (var c = 0; c < candidates.length && cut === -1; c++) {
          var idx = slice.lastIndexOf(candidates[c]);
          if (idx !== -1) cut = windowStart + idx + candidates[c].length;
        }
        if (cut > start) end = cut;
      }
      var chunk = s.slice(start, end);
      if (chunk.trim()) chunks.push(chunk);
      if (end >= s.length) break;
      start = Math.max(start + 1, end - overlap);
    }
    return chunks;
  }
  function chunkPages(pages, opts) {
    opts = opts || {};
    var maxChars = Math.max(100, opts.maxChars || 12000);
    if (!Array.isArray(pages)) return [];
    var chunks = [];
    var current = "";
    function flush() {
      if (current.trim()) chunks.push(current);
      current = "";
    }
    pages.forEach(function (page, i) {
      var text = typeof page === "string" ? page : String((page && page.text) || "");
      var num = page && typeof page === "object" && page.page != null ? page.page : i + 1;
      if (!text.trim()) return;
      var marked = "[p." + num + "]\n" + text;
      if (marked.length > maxChars) {
        flush();
        chunkText(text, { maxChars: maxChars - 12, overlap: opts.overlap || 0 })
          .forEach(function (piece) {
            chunks.push("[p." + num + "]\n" + piece);
          });
        return;
      }
      if (current && current.length + 2 + marked.length > maxChars) flush();
      current = current ? current + "\n\n" + marked : marked;
    });
    flush();
    return chunks;
  }

  return {
    PROVIDERS: PROVIDERS,
    provider: provider,
    saveKey: saveKey,
    getKey: getKey,
    hasKey: hasKey,
    removeKey: removeKey,
    removeAllKeys: removeAllKeys,
    maskedKey: maskedKey,
    keyPersistence: keyPersistence,
    savedProviders: savedProviders,
    getSettings: getSettings,
    setSettings: setSettings,
    testKey: testKey,
    listModels: listModels,
    cachedModels: cachedModels,
    allModels: allModels,
    chat: chat,
    estimateTokens: estimateTokens,
    escapeHtml: escapeHtml,
    chunkText: chunkText,
    chunkPages: chunkPages,
    ERROR_CODES: ["no-key","invalid-key","quota","credit","rate-limit",
      "model-not-found","context-too-long","blocked","cors-or-network",
      "provider-error","aborted","timeout"]
  };
});
