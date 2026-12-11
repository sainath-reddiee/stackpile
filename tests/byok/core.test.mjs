// Stackpile BYOK AI core — contract tests for assets/js/ai-byok.js
// Run: node tests/byok/core.test.mjs   (from repo root; no dependencies)
// Fixtures are hand-written from the public provider API shapes
// (OpenAI-compatible SSE, Anthropic Messages SSE, Gemini streamGenerateContent SSE).
// They prove parsing/shaping/error-mapping against mocks only — see README.md
// for what mocks cannot prove (live CORS from the stackpile.dev origin, etc.).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODULE_PATH = path.resolve(HERE, '../../assets/js/ai-byok.js');

// ---------------------------------------------------------------- storage shims
class StorageShim {
  constructor() { this.map = new Map(); this.throwMode = false; }
  _guard() { if (this.throwMode) throw new Error('SecurityError: storage unavailable'); }
  getItem(k) { this._guard(); return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this._guard(); this.map.set(String(k), String(v)); }
  removeItem(k) { this._guard(); this.map.delete(k); }
  clear() { this._guard(); this.map.clear(); }
  key(i) { return [...this.map.keys()][i] ?? null; }
  get length() { return this.map.size; }
}
const localShim = new StorageShim();
const sessionShim = new StorageShim();
globalThis.localStorage = localShim;
globalThis.sessionStorage = sessionShim;
globalThis.window = globalThis;

// ---------------------------------------------------------------- fetch mock
let fetchCalls = [];
let fetchHandler = null;

function headersToObject(h) {
  const out = {};
  if (!h) return out;
  if (typeof h.forEach === 'function') { h.forEach((v, k) => { out[k.toLowerCase()] = v; }); return out; }
  if (Array.isArray(h)) { for (const [k, v] of h) out[String(k).toLowerCase()] = v; return out; }
  for (const [k, v] of Object.entries(h)) out[k.toLowerCase()] = v;
  return out;
}

globalThis.fetch = async (input, init = {}) => {
  let url, method, headers, bodyText, signal;
  if (input && typeof input === 'object' && typeof input.url === 'string') {
    url = input.url; method = input.method || 'GET';
    headers = headersToObject(input.headers);
    signal = input.signal;
    try { bodyText = await input.clone().text(); } catch { bodyText = ''; }
    if (init && init.body != null) bodyText = String(init.body);
    if (init && init.signal) signal = init.signal;
    if (init && init.headers) headers = { ...headers, ...headersToObject(init.headers) };
  } else {
    url = String(input);
    method = (init && init.method) || 'GET';
    headers = headersToObject(init && init.headers);
    bodyText = init && init.body != null ? String(init.body) : '';
    signal = init && init.signal;
  }
  let body = null;
  try { body = bodyText ? JSON.parse(bodyText) : null; } catch { body = null; }
  const call = { url, method: String(method).toUpperCase(), headers, body, bodyText, signal, init };
  fetchCalls.push(call);
  if (!fetchHandler) throw new TypeError('fetch mock: no handler installed');
  return fetchHandler(call);
};

function sseResponse(payload, { status = 200, chunking = 'whole', headers = {} } = {}) {
  const bytes = new TextEncoder().encode(payload);
  let chunks;
  if (chunking === 'bytes') chunks = [...bytes].map((b) => new Uint8Array([b]));
  else if (Array.isArray(chunking)) {
    chunks = []; let off = 0;
    for (const n of chunking) { chunks.push(bytes.slice(off, off + n)); off += n; }
    if (off < bytes.length) chunks.push(bytes.slice(off));
  } else chunks = [bytes];
  const stream = new ReadableStream({
    start(controller) {
      for (const c of chunks) if (c.length) controller.enqueue(c);
      controller.close();
    },
  });
  return new Response(stream, { status, headers: { 'content-type': 'text/event-stream', ...headers } });
}
function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
}
function textResponse(text, status = 200, contentType = 'text/html') {
  return new Response(text, { status, headers: { 'content-type': contentType } });
}

// ---------------------------------------------------------------- load module
let Ai = null;
let loadError = null;
try {
  const require = createRequire(import.meta.url);
  Ai = require(MODULE_PATH);
  if (Ai && Ai.default && typeof Ai.default === 'object') Ai = { ...Ai.default, ...Ai };
  if ((!Ai || !Ai.PROVIDERS) && globalThis.AiByok) Ai = globalThis.AiByok;
} catch (e) { loadError = e; }

// ---------------------------------------------------------------- tiny harness
const tests = [];
function test(name, fn) { tests.push([name, fn]); }
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function assertEq(actual, expected, msg) {
  if (actual !== expected) throw new Error(`${msg || 'not equal'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function assertIncludes(hay, needle, msg) {
  if (!String(hay).includes(needle)) throw new Error(`${msg || 'missing substring'}: ${JSON.stringify(needle)} not in ${JSON.stringify(String(hay).slice(0, 400))}`);
}
function assertNotIncludes(hay, needle, msg) {
  if (String(hay).includes(needle)) throw new Error(`${msg || 'forbidden substring present'}: ${JSON.stringify(needle)} found`);
}

const KEY = 'sk-test-SECRETKEY-1234567890abcd';
const KEY2 = 'sk-test-OTHERKEY-0987654321wxyz';

function providersList() {
  assert(Ai && Ai.PROVIDERS, 'AiByok.PROVIDERS missing');
  const p = Ai.PROVIDERS;
  return Array.isArray(p) ? p : Object.values(p);
}
function provider(id) {
  const found = providersList().find((e) => e && e.id === id);
  assert(found, `provider ${id} missing from PROVIDERS`);
  return found;
}
function reset() {
  localShim.throwMode = false; sessionShim.throwMode = false;
  localShim.map.clear(); sessionShim.map.clear();
  fetchCalls = []; fetchHandler = null;
  if (Ai && typeof Ai.removeAllKeys === 'function') { try { Ai.removeAllKeys(); } catch { /* surfaced by its own test */ } }
  localShim.map.clear(); sessionShim.map.clear();
  fetchCalls = [];
}
function saveAllKeys() {
  for (const p of providersList()) Ai.saveKey(p.id, KEY, { persist: false });
}
function chatArgs(providerId, overrides = {}) {
  const p = provider(providerId);
  return {
    provider: providerId,
    model: p.curatedModels[0].id,
    system: 'You are terse.',
    messages: [{ role: 'user', parts: [{ type: 'text', text: 'Say hi' }] }],
    temperature: 0.3,
    maxTokens: 321,
    ...overrides,
  };
}
async function expectChatError(providerId, overrides = {}) {
  let err = null;
  try { await Ai.chat(chatArgs(providerId, overrides)); } catch (e) { err = e; }
  assert(err, `chat(${providerId}) should have thrown`);
  return err;
}
function assertTypedError(err, code, providerId, status) {
  assertEq(err.code, code, `error code (message: ${err.message})`);
  if (providerId) assertEq(err.provider, providerId, 'error.provider');
  if (status != null) assertEq(err.status, status, 'error.status');
  assert(typeof err.message === 'string' && err.message.length > 0, 'error.message must be a non-empty string');
  assertNotIncludes(err.message, KEY, 'error message must never contain the API key');
  assertNotIncludes(JSON.stringify(err), KEY, 'serialized error must never contain the API key');
}
// Module documents onToken(textSoFar, delta): first arg cumulative, second the
// delta. Assert BOTH: deltas concatenate to the exact text, and textSoFar is a
// growing prefix ending at the exact text. (Contract given to tests did not
// specify the signature — see README "ambiguities".)
function tokenCollector() {
  const deltas = []; const soFars = [];
  return {
    fn: (soFar, delta) => { soFars.push(soFar); deltas.push(delta); },
    assertExact(expected, label) {
      assert(deltas.length >= 1, `${label}: onToken called`);
      assert(deltas.every((d) => typeof d === 'string'), `${label}: onToken second arg (delta) always a string, got ${JSON.stringify(deltas)}`);
      assertEq(deltas.join(''), expected, `${label}: onToken deltas concatenate to exact text`);
      assertEq(soFars[soFars.length - 1], expected, `${label}: final onToken textSoFar is exact text`);
      for (const s of soFars) assert(expected.startsWith(s), `${label}: textSoFar ${JSON.stringify(s)} is a prefix of final text`);
    },
  };
}
function usageNumbers(usage) {
  const nums = [];
  (function walk(v) {
    if (typeof v === 'number') nums.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  })(usage);
  return nums;
}

// SSE fixtures (hand-written from provider shapes)
const OPENAI_SSE =
  ': keepalive\r\n\r\n' +
  'data: {"id":"chatcmpl-1","choices":[{"index":0,"delta":{"role":"assistant","content":""},"finish_reason":null}]}\r\n\r\n' +
  'data: {"choices":[{"index":0,"delta":{"reasoning_content":"hidden thinking","content":"Hé"},"finish_reason":null}]}\n\n' +
  'data: {"choices":[{"index":0,"delta":{"content":"llo 🌍"},"finish_reason":null}]}\n\n' +
  'data: {"choices":[{"index":0,"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":11,"completion_tokens":7,"total_tokens":18}}\n\n' +
  'data: [DONE]\n\n';
const ANTHROPIC_SSE =
  'event: message_start\r\ndata: {"type":"message_start","message":{"id":"msg_1","role":"assistant","usage":{"input_tokens":13,"output_tokens":1}}}\r\n\r\n' +
  'event: ping\r\ndata: {"type":"ping"}\r\n\r\n' +
  'event: content_block_start\r\ndata: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}\r\n\r\n' +
  'event: content_block_delta\r\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Héllo "}}\r\n\r\n' +
  'event: content_block_delta\r\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"hidden thinking"}}\r\n\r\n' +
  'event: content_block_delta\r\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"🌍"}}\r\n\r\n' +
  'event: content_block_stop\r\ndata: {"type":"content_block_stop","index":0}\r\n\r\n' +
  'event: message_delta\r\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":9}}\r\n\r\n' +
  'event: message_stop\r\ndata: {"type":"message_stop"}\r\n\r\n';
const GEMINI_SSE =
  'data: {"candidates":[{"content":{"role":"model","parts":[{"text":"hidden thinking","thought":true},{"text":"Héllo "}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":17,"candidatesTokenCount":5,"totalTokenCount":22}}\r\n\r\n' +
  'data: {"candidates":[{"content":{"role":"model","parts":[{"text":"🌍"}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":17,"candidatesTokenCount":6,"totalTokenCount":23}}\n\n';
function sseForAdapter(adapter) {
  return adapter === 'anthropic' ? ANTHROPIC_SSE : adapter === 'gemini' ? GEMINI_SSE : OPENAI_SSE;
}
const EXPECTED_TEXT = 'Héllo 🌍';

// ================================================================ registry
test('module loads and exports the full contract surface', () => {
  assert(!loadError, `module failed to load from ${MODULE_PATH}: ${loadError && loadError.message}`);
  for (const fn of ['saveKey', 'getKey', 'hasKey', 'removeKey', 'removeAllKeys', 'maskedKey',
    'getSettings', 'setSettings', 'testKey', 'listModels', 'chat',
    'estimateTokens', 'chunkText', 'escapeHtml']) {
    assertEq(typeof Ai[fn], 'function', `export ${fn}`);
  }
  assert(Ai.PROVIDERS, 'PROVIDERS exported');
});

test('PROVIDERS registry: all 8 providers, adapters, fields, curated models', () => {
  const expectedAdapter = {
    gemini: 'gemini', anthropic: 'anthropic', openrouter: 'openai', groq: 'openai',
    openai: 'openai', mistral: 'openai', deepseek: 'openai', ollama: 'openai',
  };
  const expectedHost = {
    gemini: 'generativelanguage.googleapis.com', anthropic: 'api.anthropic.com',
    openrouter: 'openrouter.ai', groq: 'api.groq.com', openai: 'api.openai.com',
    mistral: 'api.mistral.ai', deepseek: 'api.deepseek.com',
  };
  assertEq(providersList().length, 8, 'exactly 8 providers');
  for (const [id, adapter] of Object.entries(expectedAdapter)) {
    const p = provider(id);
    assertEq(p.adapter, adapter, `${id} adapter`);
    assert(typeof p.label === 'string' && p.label.length > 0, `${id} label`);
    assert(typeof p.baseUrl === 'string' && p.baseUrl.length > 0, `${id} baseUrl`);
    if (id === 'ollama') assert(/localhost|127\.0\.0\.1/.test(p.baseUrl), `ollama baseUrl must be local, got ${p.baseUrl}`);
    else {
      assert(p.baseUrl.startsWith('https://'), `${id} baseUrl must be https`);
      assertIncludes(p.baseUrl, expectedHost[id], `${id} baseUrl host`);
    }
    assert(typeof p.getKeyUrl === 'string' && p.getKeyUrl.startsWith('https://'), `${id} getKeyUrl https`);
    assert('freeTier' in p, `${id} freeTier field present`);
    assert(typeof p.notes === 'string', `${id} notes string`);
    assert(typeof p.keyHint === 'string' && p.keyHint.length > 0, `${id} keyHint`);
    assert(Array.isArray(p.curatedModels) && p.curatedModels.length >= 1, `${id} curatedModels non-empty`);
    for (const m of p.curatedModels) {
      assert(typeof m.id === 'string' && m.id.length > 0, `${id} model id`);
      assert(typeof m.label === 'string' && m.label.length > 0, `${id} model ${m.id} label`);
      assertEq(typeof m.vision, 'boolean', `${id} model ${m.id} vision boolean`);
      assertEq(typeof m.pdf, 'boolean', `${id} model ${m.id} pdf boolean`);
      assert(typeof m.contextK === 'number' && m.contextK > 0, `${id} model ${m.id} contextK > 0`);
    }
  }
  // capability flags the scanner UI will rely on
  assert(provider('gemini').curatedModels.some((m) => m.pdf && m.vision), 'gemini needs a vision+pdf curated model');
  assert(provider('anthropic').curatedModels.some((m) => m.pdf && m.vision), 'anthropic needs a vision+pdf curated model');
  assert(provider('openai').curatedModels.some((m) => m.vision), 'openai needs a vision curated model');
});

// ================================================================ key store
test('key store: persist:true writes localStorage only, under contract key', () => {
  reset();
  Ai.saveKey('openai', KEY, { persist: true });
  const raw = localShim.getItem('stackpile_ai_keys_v1');
  assert(raw && raw.includes(KEY), 'key must be in localStorage stackpile_ai_keys_v1');
  assert(!sessionShim.getItem('stackpile_ai_keys_session_v1')?.includes(KEY), 'persisted key must not also sit in sessionStorage');
  assertEq(Ai.getKey('openai'), KEY, 'getKey round-trip');
  assertEq(Ai.hasKey('openai'), true, 'hasKey true');
  assertEq(Ai.hasKey('groq'), false, 'hasKey false for unsaved provider');
  assert(!Ai.getKey('groq'), 'getKey for unsaved provider is empty');
});

test('key store: default (no persist) writes sessionStorage only', () => {
  reset();
  Ai.saveKey('groq', KEY);
  const raw = sessionShim.getItem('stackpile_ai_keys_session_v1');
  assert(raw && raw.includes(KEY), 'key must be in sessionStorage stackpile_ai_keys_session_v1');
  assert(!localShim.getItem('stackpile_ai_keys_v1')?.includes(KEY), 'session key must not leak into localStorage');
  assertEq(Ai.getKey('groq'), KEY, 'getKey round-trip (session)');
  reset();
  Ai.saveKey('groq', KEY, { persist: false });
  assert(sessionShim.getItem('stackpile_ai_keys_session_v1')?.includes(KEY), 'persist:false -> session');
  assert(!localShim.getItem('stackpile_ai_keys_v1')?.includes(KEY), 'persist:false must not touch local');
});

test('key store: most recent save wins across stores (no stale shadowing)', () => {
  reset();
  Ai.saveKey('openai', KEY, { persist: true });
  Ai.saveKey('openai', KEY2, { persist: false });
  assertEq(Ai.getKey('openai'), KEY2, 'session save after persist save must win');
  Ai.saveKey('openai', KEY, { persist: true });
  assertEq(Ai.getKey('openai'), KEY, 'persist save after session save must win (stale session copy must not shadow)');
});

test('key store: keys are per-provider; removeKey and removeAllKeys clear both stores', () => {
  reset();
  Ai.saveKey('openai', KEY, { persist: true });
  Ai.saveKey('groq', KEY2, { persist: false });
  Ai.removeKey('openai');
  assertEq(Ai.hasKey('openai'), false, 'removed provider gone');
  assertEq(Ai.getKey('groq'), KEY2, 'other provider untouched');
  assert(!localShim.getItem('stackpile_ai_keys_v1')?.includes(KEY), 'removed key gone from localStorage raw');
  Ai.saveKey('anthropic', KEY, { persist: true });
  Ai.saveKey('mistral', KEY2, { persist: false });
  Ai.removeAllKeys();
  for (const p of providersList()) assertEq(Ai.hasKey(p.id), false, `removeAllKeys clears ${p.id}`);
  assert(!localShim.getItem('stackpile_ai_keys_v1')?.includes(KEY), 'removeAllKeys clears local raw');
  assert(!sessionShim.getItem('stackpile_ai_keys_session_v1')?.includes(KEY2), 'removeAllKeys clears session raw');
});

test('key store: maskedKey never contains the full key', () => {
  reset();
  Ai.saveKey('openai', KEY, { persist: false });
  // Contract does not fix maskedKey's argument; accept provider-id or raw-key form,
  // but whichever form it is, the mask must hide the secret body.
  let masked = Ai.maskedKey('openai');
  const looksLikeMaskedProviderName = typeof masked === 'string' && !masked.includes(KEY.slice(-4)) && masked.length <= 12;
  if (looksLikeMaskedProviderName || !masked) masked = Ai.maskedKey(KEY);
  assert(typeof masked === 'string' && masked.length > 0, 'maskedKey returns a non-empty string');
  assertNotIncludes(masked, KEY, 'mask must not contain full key');
  assertNotIncludes(masked, 'SECRETKEY', 'mask must not contain key body');
  assert(/[•*…]/.test(masked) || masked.includes('...'), `mask should show masking characters, got ${JSON.stringify(masked)}`);
  assert(masked.length < KEY.length, 'mask shorter than key');
  // empty state must not throw
  reset();
  const empty = Ai.maskedKey('openai');
  assert(empty === '' || empty == null || typeof empty === 'string', 'maskedKey with no key does not throw');
});

test('settings: round-trip via stackpile_ai_settings_v1, merge keeps other fields', () => {
  reset();
  Ai.setSettings({ provider: 'groq', model: 'some-model', temperature: 0.2 });
  const s = Ai.getSettings();
  assertEq(s.provider, 'groq', 'settings.provider');
  assertEq(s.model, 'some-model', 'settings.model');
  assertEq(s.temperature, 0.2, 'settings.temperature');
  assert(localShim.getItem('stackpile_ai_settings_v1'), 'settings persisted under contract key in localStorage');
  Ai.setSettings({ temperature: 0.9 });
  const s2 = Ai.getSettings();
  assertEq(s2.temperature, 0.9, 'settings update');
  assertEq(s2.provider, 'groq', 'partial setSettings must not wipe provider');
});

test('storage-throws resilience: no raw storage exception escapes', () => {
  reset();
  localShim.throwMode = true; sessionShim.throwMode = true;
  try {
    Ai.saveKey('openai', KEY, { persist: true });   // must not throw (false / memory fallback both OK)
    Ai.saveKey('groq', KEY, { persist: false });
    const k = Ai.getKey('openai');
    assert(k == null || k === '' || k === KEY, 'getKey under throwing storage returns empty or memory value');
    assertEq(typeof Ai.hasKey('openai'), 'boolean', 'hasKey returns boolean under throwing storage');
    Ai.removeKey('openai');
    Ai.removeAllKeys();
    Ai.setSettings({ provider: 'groq' });
    const s = Ai.getSettings();
    assert(s && typeof s === 'object', 'getSettings returns an object under throwing storage');
    const m = Ai.maskedKey('openai');
    assert(m == null || typeof m === 'string', 'maskedKey does not throw under throwing storage');
  } finally {
    localShim.throwMode = false; sessionShim.throwMode = false;
  }
});

test('corrupt stored JSON does not crash key/settings reads', () => {
  reset();
  localShim.setItem('stackpile_ai_keys_v1', '{not json!!');
  sessionShim.setItem('stackpile_ai_keys_session_v1', '["array","not","object"]');
  localShim.setItem('stackpile_ai_settings_v1', '###');
  assert(!Ai.getKey('openai'), 'corrupt keys -> empty getKey');
  assertEq(Ai.hasKey('openai'), false, 'corrupt keys -> hasKey false');
  const s = Ai.getSettings();
  assert(s && typeof s === 'object', 'corrupt settings -> object');
  Ai.saveKey('openai', KEY, { persist: true });
  assertEq(Ai.getKey('openai'), KEY, 'save recovers over corrupt data');
});

// ================================================================ utilities
test('estimateTokens sanity', () => {
  assertEq(Ai.estimateTokens(''), 0, 'empty text -> 0');
  const one = Ai.estimateTokens('hello world');
  assert(one >= 1 && one <= 10, `short text estimate sane, got ${one}`);
  const fourHundred = Ai.estimateTokens('a'.repeat(400));
  assert(fourHundred >= 50 && fourHundred <= 250, `400 chars ~100 tokens (chars/4), got ${fourHundred}`);
  assert(Ai.estimateTokens('word '.repeat(1000)) > Ai.estimateTokens('word '.repeat(100)), 'monotonic in length');
});

test('chunkText: bounds, overlap, no loss (hard-split text)', () => {
  const text = Array.from({ length: 1000 }, (_, i) => String(i % 10)).join(''); // no spaces: forces hard split
  const chunks = Ai.chunkText(text, { maxChars: 200, overlap: 40 });
  assert(Array.isArray(chunks) && chunks.length >= 5, `expected >=5 chunks, got ${chunks && chunks.length}`);
  for (const c of chunks) assert(c.length <= 200, `chunk exceeds maxChars: ${c.length}`);
  for (let i = 1; i < chunks.length; i++) {
    const prevTail = chunks[i - 1].slice(-40);
    assert(chunks[i].startsWith(prevTail.slice(0, 20)) || chunks[i].includes(prevTail.slice(0, 20)),
      `chunk ${i} must overlap previous chunk tail`);
  }
  // no loss: stitch by removing the overlap from each subsequent chunk
  let stitched = chunks[0];
  for (let i = 1; i < chunks.length; i++) {
    let k = Math.min(40, chunks[i].length);
    while (k > 0 && !stitched.endsWith(chunks[i].slice(0, k))) k--;
    stitched += chunks[i].slice(k);
  }
  assertEq(stitched, text, 'stitched chunks reconstruct the original (no loss)');
});

test('chunkText: prose no-loss, short text single chunk, defaults work', () => {
  const prose = Array.from({ length: 300 }, (_, i) => `sentence${i} has some words here.`).join(' ');
  const chunks = Ai.chunkText(prose, { maxChars: 500, overlap: 50 });
  for (const c of chunks) assert(c.length <= 500, `prose chunk exceeds maxChars: ${c.length}`);
  const joined = chunks.join(' ');
  for (let i = 0; i < 300; i += 37) assertIncludes(joined, `sentence${i}`, 'every part of prose present in some chunk');
  assertEq(Ai.chunkText('tiny', { maxChars: 500, overlap: 50 }).join(''), 'tiny', 'short text round-trips');
  const dflt = Ai.chunkText(prose);
  assert(Array.isArray(dflt) && dflt.length >= 1, 'chunkText with defaults returns chunks');
  assertIncludes(dflt.join(' '), 'sentence299', 'default chunking loses nothing');
  const empty = Ai.chunkText('', { maxChars: 100, overlap: 10 });
  assert(Array.isArray(empty) && empty.every((c) => c === '' || c.length > 0), 'empty text -> array, no crash');
});

test('escapeHtml escapes all five characters', () => {
  assertEq(Ai.escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;', 'angle brackets + quotes');
  assert(/^a &amp; b(&#39;|&#x27;|&apos;)s$/.test(Ai.escapeHtml("a & b's")), 'ampersand + apostrophe escaped');
  assertNotIncludes(Ai.escapeHtml('<img src=x onerror=alert(1)>'), '<', 'no raw < survives');
  assertEq(Ai.escapeHtml('plain text 123'), 'plain text 123', 'plain text unchanged');
  assertEq(Ai.escapeHtml(''), '', 'empty unchanged');
});

// ================================================================ static guards
test('static guards on ai-byok.js source', () => {
  const raw = fs.readFileSync(MODULE_PATH, 'utf8');
  // strip comments so prose like "never ?key= in URL" doesn't false-positive;
  // line comments only when preceded by whitespace/;/} so https:// in strings survives
  const src = raw.replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n').map((l) => l.replace(/(^|[\s;}] )\/\/.*$/, '$1').replace(/(^|[\s;}])\/\/.*$/, '$1')).join('\n');
  assert(!/\beval\s*\(/.test(src), 'no eval(');
  assert(!/\.innerHTML\b/.test(src), 'no innerHTML');
  assert(!/document\.write\s*\(/.test(src), 'no document.write');
  assert(!src.includes('?key='), 'no ?key= (key must never ride in a URL)');
  assert(!/[?&](api[_-]?key|access_token)=/.test(src), 'no api_key/access_token query param construction');
  assert(!/console\.(log|debug|info|warn|error)\s*\([^)]*\b(apiKey|secret|rawKey|keyValue)\b/.test(src),
    'no console.* of key variables');
  assert(!/console\.(log|debug|info)\s*\(\s*(key|k)\s*\)/.test(src), 'no console.log(key)');
  assertIncludes(src, 'stackpile_ai_keys_v1', 'contract localStorage key present in source');
  assertIncludes(src, 'stackpile_ai_keys_session_v1', 'contract sessionStorage key present in source');
  assertIncludes(src, 'stackpile_ai_settings_v1', 'contract settings key present in source');
});

// ================================================================ request shaping
test('request shaping: URL, auth header, no key in URL — all 8 providers', async () => {
  for (const p of providersList()) {
    reset(); saveAllKeys();
    fetchHandler = () => sseResponse(sseForAdapter(p.adapter));
    const tokens = tokenCollector();
    const res = await Ai.chat(chatArgs(p.id, { onToken: tokens.fn }));
    assertEq(fetchCalls.length, 1, `${p.id}: exactly one fetch`);
    const call = fetchCalls[0];
    assertEq(call.method, 'POST', `${p.id}: POST`);
    assertNotIncludes(call.url, KEY, `${p.id}: API key must never appear in URL`);
    assert(!/[?&](key|api[_-]?key)=/.test(call.url), `${p.id}: no key query param in URL: ${call.url}`);
    const base = p.baseUrl.replace(/\/$/, '');
    assert(call.url.startsWith(base) || new URL(call.url).origin === new URL(base).origin,
      `${p.id}: URL ${call.url} must be under baseUrl ${base}`);
    assertIncludes(call.headers['content-type'] || '', 'application/json', `${p.id}: content-type json`);
    if (p.adapter === 'anthropic') {
      assertEq(call.headers['x-api-key'], KEY, 'anthropic x-api-key header');
      assertEq(call.headers['anthropic-dangerous-direct-browser-access'], 'true',
        'anthropic dangerous-direct-browser-access header must be present (browser CORS requirement)');
      assert(call.headers['anthropic-version'], 'anthropic-version header present');
      assertIncludes(call.url, '/messages', 'anthropic messages endpoint');
      assertEq(call.body.model, p.curatedModels[0].id, 'anthropic body.model');
      assertEq(call.body.max_tokens, 321, 'anthropic max_tokens from maxTokens (required by API)');
      assertEq(call.body.stream, true, 'anthropic stream:true when onToken given');
      assertIncludes(JSON.stringify(call.body.system || ''), 'You are terse.', 'anthropic system top-level');
    } else if (p.adapter === 'gemini') {
      assertEq(call.headers['x-goog-api-key'], KEY, 'gemini x-goog-api-key header (not ?key=)');
      assertIncludes(call.url, encodeURIComponent(p.curatedModels[0].id).replace(/%2F/g, '/'), 'gemini model in URL path');
      assertIncludes(call.url, 'streamGenerateContent', 'gemini streaming endpoint when onToken given');
      const bodyStr = JSON.stringify(call.body);
      assertIncludes(bodyStr, 'Say hi', 'gemini contents carry user text');
      assertIncludes(bodyStr, 'You are terse.', 'gemini systemInstruction carries system prompt');
      const gc = call.body.generationConfig || {};
      assertEq(gc.maxOutputTokens, 321, 'gemini generationConfig.maxOutputTokens');
      assertEq(gc.temperature, 0.3, 'gemini generationConfig.temperature');
    } else {
      assertIncludes(call.url, '/chat/completions', `${p.id}: chat/completions endpoint`);
      if (p.id === 'ollama') {
        assert(!call.headers.authorization || call.headers.authorization === `Bearer ${KEY}` || /ollama/i.test(call.headers.authorization),
          'ollama: no auth or bearer key');
      } else {
        assertEq(call.headers.authorization, `Bearer ${KEY}`, `${p.id}: Authorization Bearer header`);
      }
      assertEq(call.body.model, p.curatedModels[0].id, `${p.id}: body.model`);
      assertEq(call.body.stream, true, `${p.id}: stream:true when onToken given`);
      assertEq(call.body.temperature, 0.3, `${p.id}: temperature passthrough`);
      assert(call.body.max_tokens === 321 || call.body.max_completion_tokens === 321,
        `${p.id}: maxTokens mapped to max_tokens/max_completion_tokens, got ${JSON.stringify(call.body.max_tokens)}/${JSON.stringify(call.body.max_completion_tokens)}`);
      const msgs = call.body.messages;
      assert(Array.isArray(msgs), `${p.id}: messages array`);
      assertEq(msgs[0].role, 'system', `${p.id}: system message first`);
      assertIncludes(JSON.stringify(msgs[0].content), 'You are terse.', `${p.id}: system content`);
      assertIncludes(JSON.stringify(msgs[msgs.length - 1].content), 'Say hi', `${p.id}: user content`);
    }
    if (p.id === 'openrouter') {
      assertIncludes(call.headers['http-referer'] || '', 'stackpile', 'openrouter HTTP-Referer attribution');
      assert(call.headers['x-title'] || call.headers['x-openrouter-title'], 'openrouter X-Title attribution header');
    }
    assertEq(res.text, EXPECTED_TEXT, `${p.id}: streamed text exact (reasoning/thought parts excluded)`);
    tokens.assertExact(EXPECTED_TEXT, p.id);
    assertEq(res.provider, p.id, `${p.id}: result.provider`);
    assertEq(res.model, p.curatedModels[0].id, `${p.id}: result.model`);
    assert(res.finishReason, `${p.id}: result.finishReason present`);
  }
});

test('request shaping: multi-turn roles map per adapter (assistant -> model for gemini)', async () => {
  const messages = [
    { role: 'user', parts: [{ type: 'text', text: 'first question' }] },
    { role: 'assistant', parts: [{ type: 'text', text: 'first answer' }] },
    { role: 'user', parts: [{ type: 'text', text: 'follow up' }] },
  ];
  for (const id of ['openai', 'anthropic', 'gemini']) {
    reset(); saveAllKeys();
    const p = provider(id);
    fetchHandler = () => sseResponse(sseForAdapter(p.adapter));
    await Ai.chat(chatArgs(id, { messages, onToken: () => {} }));
    const bodyStr = JSON.stringify(fetchCalls[0].body);
    for (const t of ['first question', 'first answer', 'follow up']) assertIncludes(bodyStr, t, `${id}: history carries "${t}"`);
    if (id === 'gemini') assertIncludes(bodyStr, '"model"', 'gemini assistant role maps to "model"');
    else assertIncludes(bodyStr, '"assistant"', `${id}: assistant role preserved`);
  }
});

test('vision/pdf part encoding per adapter', async () => {
  const messages = [{
    role: 'user',
    parts: [
      { type: 'text', text: 'describe these' },
      { type: 'image', mime: 'image/png', dataB64: 'IMGDATA123' },
      { type: 'pdf', dataB64: 'PDFDATA456' },
    ],
  }];
  // OpenAI-compatible
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(OPENAI_SSE);
  await Ai.chat(chatArgs('openai', { messages, onToken: () => {} }));
  let body = fetchCalls[0].body; let s = JSON.stringify(body);
  assertIncludes(s, 'image_url', 'openai image part type image_url');
  assertIncludes(s, 'data:image/png;base64,IMGDATA123', 'openai image data URI with mime');
  assertIncludes(s, 'PDFDATA456', 'openai pdf data present');
  assert(/"type":"(file|input_file)"/.test(s) || s.includes('data:application/pdf;base64,PDFDATA456'),
    'openai pdf encoded as file/input_file part or pdf data URI');
  // Anthropic
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(ANTHROPIC_SSE);
  await Ai.chat(chatArgs('anthropic', { messages, onToken: () => {} }));
  s = JSON.stringify(fetchCalls[0].body);
  assertIncludes(s, '"type":"image"', 'anthropic image block');
  assertIncludes(s, '"media_type":"image/png"', 'anthropic image media_type');
  assertIncludes(s, 'IMGDATA123', 'anthropic image data');
  assertIncludes(s, '"type":"document"', 'anthropic pdf document block');
  assertIncludes(s, '"media_type":"application/pdf"', 'anthropic pdf media_type');
  assertIncludes(s, 'PDFDATA456', 'anthropic pdf data');
  assertIncludes(s, '"type":"base64"', 'anthropic base64 source');
  // Gemini
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(GEMINI_SSE);
  await Ai.chat(chatArgs('gemini', { messages, onToken: () => {} }));
  s = JSON.stringify(fetchCalls[0].body);
  assert(/inline_?[Dd]ata/.test(s), 'gemini inline_data parts');
  assert(/"mime_?[Tt]ype":"image\/png"/.test(s), 'gemini image mime type');
  assert(/"mime_?[Tt]ype":"application\/pdf"/.test(s), 'gemini pdf mime type');
  assertIncludes(s, 'IMGDATA123', 'gemini image data');
  assertIncludes(s, 'PDFDATA456', 'gemini pdf data');
});

// ================================================================ SSE parsing
test('SSE openai: byte-by-byte splits, CRLF, keepalive, [DONE], usage, onUsage', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(OPENAI_SSE, { chunking: 'bytes' });
  const tokens = tokenCollector(); const usages = [];
  const res = await Ai.chat(chatArgs('openai', { onToken: tokens.fn, onUsage: (u) => usages.push(u) }));
  assertEq(res.text, EXPECTED_TEXT, 'exact text through byte splits (incl. split multi-byte UTF-8)');
  tokens.assertExact(EXPECTED_TEXT, 'sse');
  assertNotIncludes(res.text, 'hidden thinking', 'reasoning_content excluded from text');
  const nums = usageNumbers(res.usage);
  assert(nums.includes(11) && nums.includes(7), `usage carries prompt=11 completion=7, got ${JSON.stringify(res.usage)}`);
  assert(usages.length >= 1, 'onUsage called when usage present');
  assert(/stop/i.test(res.finishReason), `finishReason stop, got ${res.finishReason}`);
});

test('SSE anthropic: byte-by-byte, event types, ping, usage merge, stop_reason', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(ANTHROPIC_SSE, { chunking: 'bytes' });
  const tokens = tokenCollector();
  const res = await Ai.chat(chatArgs('anthropic', { onToken: tokens.fn }));
  assertEq(res.text, EXPECTED_TEXT, 'exact text');
  tokens.assertExact(EXPECTED_TEXT, 'sse');
  assertNotIncludes(res.text, 'hidden thinking', 'thinking_delta excluded');
  const nums = usageNumbers(res.usage);
  assert(nums.includes(13) && nums.includes(9), `usage merges input=13 (message_start) + output=9 (message_delta), got ${JSON.stringify(res.usage)}`);
  assert(/end_turn/i.test(res.finishReason), `finishReason end_turn, got ${res.finishReason}`);
});

test('SSE gemini: byte-by-byte, candidates, thought part excluded, usageMetadata', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(GEMINI_SSE, { chunking: 'bytes' });
  const tokens = tokenCollector();
  const res = await Ai.chat(chatArgs('gemini', { onToken: tokens.fn }));
  assertEq(res.text, EXPECTED_TEXT, 'exact text');
  tokens.assertExact(EXPECTED_TEXT, 'sse');
  assertNotIncludes(res.text, 'hidden thinking', 'thought:true part excluded');
  const nums = usageNumbers(res.usage);
  assert(nums.includes(17) && (nums.includes(6) || nums.includes(23)), `usage from usageMetadata, got ${JSON.stringify(res.usage)}`);
  assert(/stop/i.test(res.finishReason), `finishReason STOP, got ${res.finishReason}`);
});

test('SSE adversarial chunk splits: mid-JSON, mid-line, uneven sizes, no trailing newline', async () => {
  for (const [id, payload] of [['groq', OPENAI_SSE], ['anthropic', ANTHROPIC_SSE], ['gemini', GEMINI_SSE]]) {
    for (const sizes of [[1, 2, 3, 5, 8, 13, 21], [7], [64, 1, 64, 1], [3, 3, 3, 1000]]) {
      reset(); saveAllKeys();
      fetchHandler = () => sseResponse(payload, { chunking: sizes });
      const res = await Ai.chat(chatArgs(id, { onToken: () => {} }));
      assertEq(res.text, EXPECTED_TEXT, `${id} split ${JSON.stringify(sizes)}`);
    }
    // final event without trailing blank line must still be flushed
    reset(); saveAllKeys();
    fetchHandler = () => sseResponse(payload.replace(/\r?\n\r?\n$/, ''), { chunking: 'whole' });
    const res = await Ai.chat(chatArgs(id, { onToken: () => {} }));
    assertEq(res.text, EXPECTED_TEXT, `${id} unterminated final event flushed`);
  }
});

test('SSE malformed data line: skipped or typed provider-error, never untyped crash', async () => {
  reset(); saveAllKeys();
  const payload =
    'data: {"choices":[{"delta":{"content":"ok "},"finish_reason":null}]}\n\n' +
    'data: {this is not json\n\n' +
    'data: {"choices":[{"delta":{"content":"done"},"finish_reason":"stop"}]}\n\n' +
    'data: [DONE]\n\n';
  fetchHandler = () => sseResponse(payload);
  try {
    const res = await Ai.chat(chatArgs('openai', { onToken: () => {} }));
    assertEq(res.text, 'ok done', 'malformed line skipped, surrounding text intact');
  } catch (e) {
    assertEq(e.code, 'provider-error', 'or typed provider-error');
  }
});

test('chat without onToken still resolves with full text', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(OPENAI_SSE);
  const res = await Ai.chat(chatArgs('openai'));
  assertEq(res.text, EXPECTED_TEXT, 'non-callback chat text');
});

// ================================================================ error mapping
function errorCase(name, providerId, makeResponse, code, status) {
  test(`error mapping: ${name} -> ${code}`, async () => {
    reset(); saveAllKeys();
    fetchHandler = () => makeResponse();
    const err = await expectChatError(providerId, { onToken: () => {} });
    assertTypedError(err, code, providerId, status);
  });
}
const oaErr = (message, type, code) => ({ error: { message, type, code } });

errorCase('401 invalid api key (openai shape)', 'openai',
  () => jsonResponse(oaErr('Incorrect API key provided.', 'invalid_request_error', 'invalid_api_key'), 401), 'invalid-key', 401);
errorCase('403 forbidden (openai shape)', 'groq',
  () => jsonResponse(oaErr('Forbidden', 'invalid_request_error', null), 403), 'invalid-key', 403);
errorCase('401 anthropic authentication_error', 'anthropic',
  () => jsonResponse({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }, 401), 'invalid-key', 401);
errorCase('400 gemini API key not valid', 'gemini',
  () => jsonResponse({ error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } }, 400), 'invalid-key', 400);
errorCase('402 insufficient credits (openrouter)', 'openrouter',
  () => jsonResponse(oaErr('Insufficient credits. Add more using https://openrouter.ai/settings/credits', null, 402), 402), 'credit', 402);
errorCase('429 plain rate limit', 'openai',
  () => jsonResponse(oaErr('Rate limit reached for requests', 'rate_limit_error', 'rate_limit_exceeded'), 429), 'rate-limit', 429);
errorCase('429 insufficient_quota body', 'openai',
  () => jsonResponse(oaErr('You exceeded your current quota, please check your plan and billing details.', 'insufficient_quota', 'insufficient_quota'), 429), 'quota', 429);
errorCase('429 gemini RESOURCE_EXHAUSTED quota', 'gemini',
  () => jsonResponse({ error: { code: 429, message: 'Quota exceeded for quota metric generate_content_free_tier_requests', status: 'RESOURCE_EXHAUSTED' } }, 429), 'quota', 429);
errorCase('404 model not found', 'openai',
  () => jsonResponse(oaErr('The model `nope-9000` does not exist or you do not have access to it.', 'invalid_request_error', 'model_not_found'), 404), 'model-not-found', 404);
errorCase('404 anthropic not_found_error model', 'anthropic',
  () => jsonResponse({ type: 'error', error: { type: 'not_found_error', message: 'model: claude-nope-9000' } }, 404), 'model-not-found', 404);
errorCase('400 context length exceeded (openai)', 'openai',
  () => jsonResponse(oaErr("This model's maximum context length is 128000 tokens. However, your messages resulted in 200000 tokens.", 'invalid_request_error', 'context_length_exceeded'), 400), 'context-too-long', 400);
errorCase('400 prompt is too long (anthropic)', 'anthropic',
  () => jsonResponse({ type: 'error', error: { type: 'invalid_request_error', message: 'prompt is too long: 250000 tokens > 200000 maximum' } }, 400), 'context-too-long', 400);
errorCase('400 input token count exceeds maximum (gemini)', 'gemini',
  () => jsonResponse({ error: { code: 400, message: 'The input token count (2000000) exceeds the maximum number of tokens allowed (1048576).', status: 'INVALID_ARGUMENT' } }, 400), 'context-too-long', 400);
errorCase('400 content_filter safety block (openai)', 'openai',
  () => jsonResponse(oaErr('Your request was rejected as a result of our safety system.', 'invalid_request_error', 'content_filter'), 400), 'blocked', 400);
errorCase('400 gemini safety block body', 'gemini',
  () => jsonResponse({ error: { code: 400, message: 'Blocked due to safety settings: SAFETY', status: 'INVALID_ARGUMENT' } }, 400), 'blocked', 400);
errorCase('500 provider error', 'mistral',
  () => jsonResponse(oaErr('Internal server error', 'server_error', null), 500), 'provider-error', 500);
errorCase('502 non-JSON html error body', 'deepseek',
  () => textResponse('<html><body>Bad Gateway</body></html>', 502), 'provider-error', 502);

test('error mapping: fetch TypeError (CORS/offline) -> cors-or-network', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => { throw new TypeError('Failed to fetch'); };
  const err = await expectChatError('openai', { onToken: () => {} });
  assertTypedError(err, 'cors-or-network', 'openai');
});

test('key scrubbing: provider error body echoing the key never surfaces it', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => jsonResponse(oaErr(`Incorrect API key provided: ${KEY}. Check your key ${KEY} again.`, 'invalid_request_error', 'invalid_api_key'), 401);
  const err = await expectChatError('openai', { onToken: () => {} });
  assertTypedError(err, 'invalid-key', 'openai', 401); // includes no-key-in-message/serialized asserts
  // also via testKey's error channel
  reset(); saveAllKeys();
  fetchHandler = () => jsonResponse(oaErr(`bad key ${KEY}`, 'invalid_request_error', 'invalid_api_key'), 401);
  const r = await Ai.testKey('openai');
  assertEq(r.ok, false, 'testKey ok:false');
  assertNotIncludes(JSON.stringify(r), KEY, 'testKey result must not echo the key');
});

test('no-key chat -> typed no-key and fetch is never called', async () => {
  reset(); // no keys saved
  fetchHandler = () => { throw new Error('fetch must not be called'); };
  const err = await expectChatError('openai', { onToken: () => {} });
  assertTypedError(err, 'no-key', 'openai');
  assertEq(fetchCalls.length, 0, 'no fetch without a key');
});

test('stream safety finish -> blocked (gemini SAFETY, openai content_filter, anthropic refusal)', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse('data: {"candidates":[{"content":{"role":"model","parts":[]},"finishReason":"SAFETY"}],"promptFeedback":{"blockReason":"SAFETY"}}\n\n');
  assertTypedError(await expectChatError('gemini', { onToken: () => {} }), 'blocked', 'gemini');
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse('data: {"choices":[{"delta":{"content":"partial"},"finish_reason":"content_filter"}]}\n\ndata: [DONE]\n\n');
  assertTypedError(await expectChatError('openai', { onToken: () => {} }), 'blocked', 'openai');
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(
    'event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":5,"output_tokens":1}}}\n\n' +
    'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"refusal"},"usage":{"output_tokens":2}}\n\n' +
    'event: message_stop\ndata: {"type":"message_stop"}\n\n');
  assertTypedError(await expectChatError('anthropic', { onToken: () => {} }), 'blocked', 'anthropic');
});

test('anthropic in-stream error event -> typed error', async () => {
  reset(); saveAllKeys();
  fetchHandler = () => sseResponse(
    'event: error\ndata: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}\n\n');
  const err = await expectChatError('anthropic', { onToken: () => {} });
  assert(['provider-error', 'rate-limit'].includes(err.code), `overloaded maps to provider-error/rate-limit, got ${err.code}`);
  assertEq(err.provider, 'anthropic', 'provider on in-stream error');
});

test('abort: caller AbortSignal mid-flight -> aborted', async () => {
  reset(); saveAllKeys();
  fetchHandler = (call) => new Promise((_, reject) => {
    const sig = call.signal;
    if (sig && sig.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    if (sig) sig.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
  });
  const controller = new AbortController();
  const promise = Ai.chat(chatArgs('openai', { signal: controller.signal, onToken: () => {} }));
  await new Promise((r) => setTimeout(r, 30));
  controller.abort();
  let err = null;
  try { await promise; } catch (e) { err = e; }
  assert(err, 'aborted chat must reject');
  assertTypedError(err, 'aborted', 'openai');
});

test('abort: mid-stream abort -> aborted (not silent partial success)', async () => {
  reset(); saveAllKeys();
  fetchHandler = (call) => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"partial"},"finish_reason":null}]}\n\n'));
        // emulate real fetch: aborting the signal errors the body stream
        if (call.signal) call.signal.addEventListener('abort',
          () => { try { controller.error(new DOMException('Aborted', 'AbortError')); } catch { /* closed */ } }, { once: true });
      },
    });
    return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  const controller = new AbortController();
  const tokens = [];
  const promise = Ai.chat(chatArgs('openai', { signal: controller.signal, onToken: (t) => tokens.push(t) }));
  await new Promise((r) => setTimeout(r, 50));
  controller.abort();
  let err = null;
  try { await promise; } catch (e) { err = e; }
  assert(err, 'mid-stream abort must reject, not resolve with partial text');
  assertTypedError(err, 'aborted', 'openai');
});

test('timeout: hung provider -> timeout (distinct from aborted)', async () => {
  reset(); saveAllKeys();
  fetchHandler = (call) => new Promise((_, reject) => {
    if (call.signal) call.signal.addEventListener('abort',
      () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
  });
  let err = null;
  try {
    await Ai.chat(chatArgs('openai', { onToken: () => {}, timeoutMs: 60, timeout: 60 }));
  } catch (e) { err = e; }
  assert(err, 'hung chat must reject via timeout, not hang forever');
  assertTypedError(err, 'timeout', 'openai');
});

// ================================================================ testKey / listModels
function modelsPayload(providerId, ids) {
  const p = provider(providerId);
  if (p.adapter === 'gemini') {
    return { models: ids.map((id) => ({ name: `models/${id}`, displayName: id, supportedGenerationMethods: ['generateContent', 'streamGenerateContent'] })) };
  }
  if (p.adapter === 'anthropic') return { data: ids.map((id) => ({ type: 'model', id, display_name: id })), has_more: false };
  return { object: 'list', data: ids.map((id) => ({ id, object: 'model' })) };
}
function modelIds(result) {
  const arr = Array.isArray(result) ? result : (result && (result.models || result.data)) || [];
  return arr.map((m) => (typeof m === 'string' ? m : (m.id || m.name || '')).replace(/^models\//, ''));
}

test('testKey: success per adapter, correct endpoint + auth, no key in URL', async () => {
  for (const id of ['openai', 'anthropic', 'gemini', 'groq', 'openrouter']) {
    reset(); saveAllKeys();
    fetchHandler = (call) => call.url.includes('/auth/key')
      ? jsonResponse({ data: { label: 'test', usage: 0, limit: null, is_free_tier: true } })
      : jsonResponse(modelsPayload(id, ['custom-model-xyz', provider(id).curatedModels[0].id]));
    const r = await Ai.testKey(id);
    assertEq(r.ok, true, `${id}: testKey ok (error: ${JSON.stringify(r.error)})`);
    assert(fetchCalls.length >= 1, `${id}: testKey hit the network`);
    const call = fetchCalls[0];
    assertNotIncludes(call.url, KEY, `${id}: no key in testKey URL`);
    if (id === 'openrouter') {
      // /models is public on OpenRouter, so the key must be validated on
      // the authenticated /auth/key endpoint first, then models listed.
      assertIncludes(call.url, '/auth/key', 'openrouter: validates on /auth/key first');
      assertEq(fetchCalls.length, 2, 'openrouter: auth check then models list');
      assertIncludes(fetchCalls[1].url, '/models', 'openrouter: models listed after validation');
    } else assertIncludes(call.url, '/models', `${id}: models endpoint`);
    if (id === 'anthropic') {
      assertEq(call.headers['x-api-key'], KEY, 'anthropic testKey x-api-key');
      assertEq(call.headers['anthropic-dangerous-direct-browser-access'], 'true', 'anthropic testKey browser-access header');
    } else if (id === 'gemini') assertEq(call.headers['x-goog-api-key'], KEY, 'gemini testKey x-goog-api-key');
    else assertEq(call.headers.authorization, `Bearer ${KEY}`, `${id} testKey bearer`);
    if (r.models) assert(modelIds(r.models).includes('custom-model-xyz'), `${id}: testKey models include live ids`);
  }
});

test('testKey: keyOverride used without saving; invalid key -> ok:false, no throw', async () => {
  reset(); // nothing saved
  fetchHandler = () => jsonResponse(modelsPayload('openai', ['m1']));
  const ok = await Ai.testKey('openai', KEY2);
  assertEq(ok.ok, true, 'override key validates');
  assertEq(fetchCalls[0].headers.authorization, `Bearer ${KEY2}`, 'override key sent, not a saved one');
  assertEq(Ai.hasKey('openai'), false, 'testKey must not persist the override key');
  reset(); saveAllKeys();
  fetchHandler = () => jsonResponse(oaErr('Incorrect API key provided.', 'invalid_request_error', 'invalid_api_key'), 401);
  const bad = await Ai.testKey('openai');
  assertEq(bad.ok, false, 'invalid key -> ok:false');
  assert(bad.error, 'invalid key -> error present');
  const code = typeof bad.error === 'object' ? bad.error.code : null;
  assert(code === 'invalid-key' || /invalid|incorrect|401/i.test(JSON.stringify(bad.error)),
    `testKey error identifies invalid key, got ${JSON.stringify(bad.error)}`);
  reset(); // no key at all
  fetchHandler = () => { throw new Error('must not fetch'); };
  const none = await Ai.testKey('openai');
  assertEq(none.ok, false, 'testKey with no key -> ok:false');
  assertEq(fetchCalls.length, 0, 'testKey with no key does not fetch');
});

test('testKey: openrouter fake key rejected despite public models list', async () => {
  reset(); // nothing saved; typed fake key
  fetchHandler = (call) => call.url.includes('/auth/key')
    ? jsonResponse(oaErr('Invalid API key', 'invalid_request_error', 'invalid_api_key'), 401)
    : jsonResponse(modelsPayload('openrouter', ['should-not-be-listed']));
  const bad = await Ai.testKey('openrouter', 'sk-or-fake-not-a-real-key');
  assertEq(bad.ok, false, 'fake openrouter key -> ok:false');
  const code = typeof bad.error === 'object' ? bad.error.code : null;
  assertEq(code, 'invalid-key', `fake openrouter key -> invalid-key, got ${JSON.stringify(bad.error)}`);
  assertEq(fetchCalls.length, 1, 'models list not fetched after auth rejection');
  assertNotIncludes(JSON.stringify(bad), 'sk-or-fake-not-a-real-key', 'result must not echo the key');
});

test('listModels: live ids returned per adapter (gemini models/ prefix stripped)', async () => {
  for (const id of ['openai', 'anthropic', 'gemini']) {
    reset(); saveAllKeys();
    fetchHandler = () => jsonResponse(modelsPayload(id, ['custom-model-xyz', 'another-model-1']));
    const result = await Ai.listModels(id);
    const ids = modelIds(result);
    assert(ids.includes('custom-model-xyz'), `${id}: live model id present, got ${JSON.stringify(ids)}`);
    assert(ids.includes('another-model-1'), `${id}: second live model id present`);
    assertNotIncludes(fetchCalls[0].url, KEY, `${id}: no key in listModels URL`);
  }
});

// ================================================================ runner
const TEST_TIMEOUT_MS = 8000;
let passed = 0; const failures = [];
for (const [name, fn] of tests) {
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => setTimeout(() => reject(new Error(`test timed out after ${TEST_TIMEOUT_MS}ms (possible hang in module)`)), TEST_TIMEOUT_MS)),
    ]);
    passed++;
    console.log(`ok   ${name}`);
  } catch (e) {
    failures.push([name, e]);
    console.log(`FAIL ${name}\n     ${String(e && e.message || e).split('\n').join('\n     ')}`);
  } finally {
    localShim.throwMode = false; sessionShim.throwMode = false;
  }
}
console.log(`\n${passed}/${tests.length} passed, ${failures.length} failed`);
if (loadError) console.log(`NOTE: module not loadable yet (${loadError.message}) — contract tests written ahead of the parallel build.`);
process.exit(failures.length ? 1 : 0);
