# BYOK AI core tests

Contract tests for `assets/js/ai-byok.js` (the bring-your-own-key AI core:
provider registry, key store, streaming chat across the OpenAI-compatible,
Anthropic, and Gemini adapters).

## Run

From the repo root, no dependencies, Node ≥ 18 (uses global `fetch`
`Response`/`ReadableStream`/`DOMException`):

```sh
node tests/byok/core.test.mjs
```

Exit code `0` = all green, `1` = failures listed with one line each.
If `assets/js/ai-byok.js` does not exist yet, the suite still runs and
reports the load failure as the first defect instead of crashing.

## What is covered

- **Registry** — all 8 providers (gemini, openrouter, groq, anthropic,
  openai, mistral, deepseek, ollama), adapter mapping, baseUrl host,
  `getKeyUrl`, `freeTier`, `notes`, `keyHint`, curated models with
  boolean `vision`/`pdf` and positive `contextK`; vision+PDF curated
  models exist where the scanner needs them (gemini, anthropic).
- **Key store** — `persist:true` → `localStorage["stackpile_ai_keys_v1"]`
  only; default/`persist:false` → `sessionStorage["stackpile_ai_keys_session_v1"]`
  only; most-recent save wins across stores (no stale shadowing);
  per-provider isolation; `removeKey`/`removeAllKeys` clear both stores;
  `maskedKey` never contains the key body; settings round-trip and
  partial merge via `stackpile_ai_settings_v1`; throwing storage and
  corrupt stored JSON never crash reads.
- **Request shaping** — per provider: POST to the right endpoint under
  `baseUrl`, correct auth header (`Authorization: Bearer …`,
  `x-api-key` + `anthropic-version` +
  `anthropic-dangerous-direct-browser-access: true` for Anthropic,
  `x-goog-api-key` for Gemini), **API key never in the URL** (Gemini
  especially — no `?key=`), OpenRouter `HTTP-Referer`/`X-Title`
  attribution, system prompt / temperature / `maxTokens` mapping,
  `stream:true` when `onToken` is given, multi-turn role mapping
  (assistant → `model` for Gemini), and vision/PDF part encoding per
  adapter (OpenAI `image_url` data URI + `file` part, Anthropic
  `image`/`document` base64 blocks, Gemini `inline_data`).
- **SSE parsing, adversarially** — byte-by-byte chunk splits (including
  splits inside multi-byte UTF-8), mid-JSON splits, uneven chunk sizes,
  CRLF, keepalive comments, `[DONE]`, unterminated final event,
  Anthropic event types (`message_start`/`ping`/`content_block_delta`/
  `message_delta`/`message_stop`), Gemini `candidates` + `usageMetadata`.
  Exact concatenated text and `onToken` concatenation are asserted;
  reasoning/thinking parts (`reasoning_content`, `thinking_delta`,
  Gemini `thought:true`) must not leak into the text; usage extraction
  is asserted where the fixture carries it (incl. Anthropic
  input-from-`message_start` + output-from-`message_delta` merge) and
  `onUsage` must fire.
- **Error mapping** — typed thrown errors `{code, message, provider, status?}`:
  401/403 → `invalid-key` (incl. Gemini's 400 "API key not valid"),
  402 → `credit`, 429 → `rate-limit`, 429 quota bodies
  (`insufficient_quota`, Gemini `RESOURCE_EXHAUSTED`) → `quota`,
  404 model → `model-not-found`, context-length bodies (all three
  adapters' wordings) → `context-too-long`, safety bodies and in-stream
  safety finishes (Gemini `SAFETY`, OpenAI `content_filter`, Anthropic
  `refusal`) → `blocked`, Anthropic in-stream `error` event,
  fetch `TypeError` → `cors-or-network`, caller abort (pre-stream and
  mid-stream) → `aborted`, hung provider with `timeoutMs` → `timeout`,
  5xx / non-JSON bodies → `provider-error`, no saved key → `no-key`
  with **zero** fetch calls.
- **Key scrubbing** — a provider error body that echoes the full API key
  must not surface it in the thrown message, the serialized error, or
  `testKey`'s result.
- **testKey / listModels** — success per adapter against the models
  endpoint with correct auth and no key in URL; `keyOverride` is used
  but never persisted; invalid key → `{ok:false, error}` without
  throwing; no key → `ok:false` with zero fetches; `listModels` returns
  live ids (Gemini `models/` prefix stripped).
- **Utilities** — `estimateTokens` sanity/monotonicity, `chunkText`
  bounds/overlap/no-loss (hard-split and prose), `escapeHtml` all five
  characters.
- **Static guards** on the module source: no `eval(`, no `innerHTML`,
  no `document.write`, no `?key=` / `api_key=` URL construction, no
  `console.*` of key variables, contract storage keys present.

## Fixture provenance

All fixtures are hand-written from the public provider API shapes —
OpenAI-compatible chat-completions SSE (`choices[].delta.content`,
`finish_reason`, final usage chunk, `[DONE]`), Anthropic Messages SSE
(typed events, `text_delta`, `stop_reason`), and Gemini
`streamGenerateContent` SSE (`candidates[].content.parts`,
`usageMetadata`) — plus each provider's documented error envelope.
No fixture was captured from a live account, and no real key appears
anywhere in this directory (test keys are obvious fakes).

## What mocks cannot prove — blocking pre-launch probe

These tests mock `fetch` and Web Storage in Node. They prove parsing,
shaping, mapping, and storage logic. They prove **nothing** about the
live browser path. Before Batch 2 ships any UI on this core, run a
live probe from the real `https://stackpile.dev` origin (a page served
from that origin, in a real browser) with **fake keys** for every
provider, and record per provider:

1. **CORS** — does the provider answer a cross-origin browser request
   from `stackpile.dev` at all (preflight + actual response readable)?
   A `TypeError: Failed to fetch` in the browser with a fake key is
   indistinguishable from a network failure in these mocks, and
   Anthropic additionally requires the
   `anthropic-dangerous-direct-browser-access` header to be accepted.
   Any provider that blocks browser CORS needs a UI warning or removal
   from the picker — it cannot be fixed client-side.
2. **Real error shapes** — that a fake key really yields the status/body
   the mapping table assumes (especially Gemini 400-vs-403 for a bad
   key, and OpenRouter/Groq 402/429 wordings).
3. **Real streaming** — first-token latency, chunk cadence, whether
   usage arrives without extra flags (OpenAI-compatible providers
   differ on `stream_options.include_usage`), and whether
   reasoning/thought parts appear in the shapes the fixtures assume.
4. **Ollama** — a page on `https://stackpile.dev` calling
   `http://localhost:11434` is mixed-content / Private Network Access
   territory in Chrome; verify what actually happens and what
   `OLLAMA_ORIGINS` guidance the UI must show.
5. **Model ids** — curated model ids and `contextK`/`vision`/`pdf`
   flags drift; re-verify against each provider's live models list.

Until that probe is recorded, treat "provider X works in the browser"
as unverified for every provider, however green this suite is.

## Contract ambiguities the tests had to resolve

The contract left some signatures unspecified; where the module header
documents a choice, the tests assert that documented behaviour (and the
choice is flagged here so Batch 2 UI code uses it correctly):

- `onToken(textSoFar, delta)` — first argument is the **cumulative**
  text, second is the delta (module header). Tests assert both: deltas
  concatenate to the exact text and `textSoFar` is a growing prefix.
  UI code must not concatenate the first argument.
- `maskedKey(providerId)` vs `maskedKey(rawKey)` — either is accepted;
  the mask must hide the key body either way.
- `listModels` return shape — array of ids, array of `{id}` objects, or
  `{models:[…]}` are all accepted; live ids must be present.
- `chat` timeout — module exposes `timeoutMs`, documented as bounding
  **time to first response only** (a long stream is not cut off). Tests
  assert a hung pre-response provider rejects as `timeout`, distinct
  from caller `aborted`.
- `saveKey` default — contract says localStorage **only** on
  `persist:true`, sessionStorage otherwise. The module header instead
  documents `default persist:true`. The test asserts the contract, so
  this currently **fails as a reported defect** until one side changes;
  it is not silently weakened here.
