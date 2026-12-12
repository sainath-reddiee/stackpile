// BYOK centralisation: one key store, reused by every BYOK tool.
// Run: node tests/byok-central.test.mjs
import fs from 'node:fs';
import assert from 'node:assert';
import { createRequire } from 'node:module';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log('ok -', name); };

// --- core store behaviour (in-memory fallback in Node) ---
const require = createRequire(import.meta.url);
const AiByok = require('../assets/js/ai-byok.js');

ok('session is default, remember is opt-in', () => {
  AiByok.removeAllKeys();
  AiByok.saveKey('gemini', 'AIza-test-key-1234');
  assert.equal(AiByok.keyPersistence('gemini'), 'session');
  AiByok.saveKey('gemini', 'AIza-test-key-1234', { persist: true });
  assert.equal(AiByok.keyPersistence('gemini'), 'device');
  AiByok.saveKey('groq', 'gsk_test_key_5678');
  assert.deepEqual(AiByok.savedProviders().sort(), ['gemini', 'groq']);
});

ok('delete removes only that provider; remove-all clears', () => {
  AiByok.removeKey('gemini');
  assert.equal(AiByok.hasKey('gemini'), false);
  assert.equal(AiByok.hasKey('groq'), true);
  AiByok.removeAllKeys();
  assert.deepEqual(AiByok.savedProviders(), []);
});

ok('masked key never exposes the full key', () => {
  AiByok.saveKey('openai', 'sk-secretvalue-9999');
  const masked = AiByok.maskedKey('openai');
  assert.ok(!masked.includes('secretvalue'));
  AiByok.removeAllKeys();
});

// --- wiring: every BYOK surface reads the central store ---
const byokTools = ['ai-chatpdf-key', 'ai-summarize-key', 'ai-translate-key',
  'ai-rewrite-key', 'ai-extract-key', 'ai-vision-key', 'ai-sheet-key', 'ai-code-key'];
ok('all 8 your-key tools + Compare use shared provider bar / no-key card', () => {
  for (const t of byokTools) {
    const src = read(`assets/tools/ai-tools/${t}.js`);
    assert.ok(src.includes('mountProviderBar'), t);
    assert.ok(src.includes('mountNoKeyCard'), t);
  }
  const compare = read('assets/tools/pdf/pdf-compare.js');
  assert.ok(compare.includes('mountProviderBar') && compare.includes('mountNoKeyCard'));
});

ok('workflow reuses central store and clears typed key', () => {
  const wf = read('assets/tools/productivity/workflow-builder.js');
  assert.ok(wf.includes('AiByok.saveKey') && wf.includes('AiByok.hasKey'));
  assert.ok(wf.includes('reused here automatically'));
  assert.ok(wf.includes('keyInput.value=""'));
});

ok('provider bar shows saved-key state + change in Settings', () => {
  const ui = read('assets/js/ai-byok-ui.js');
  assert.ok(ui.includes('Using your saved'));
  assert.ok(ui.includes('Change it in AI Settings'));
  assert.ok(ui.includes('stackpile:ai-keys-changed'));
});

ok('no-key card offers inline add into the same store', () => {
  const ui = read('assets/js/ai-byok-ui.js');
  assert.ok(ui.includes('inline-save') && ui.includes('saveKey(entry.id'));
  assert.ok(ui.includes('reused by every BYOK tool'));
});

ok('core emits change notice with provider id only', () => {
  const core = read('assets/js/ai-byok.js');
  assert.ok(core.includes('stackpile:ai-keys-changed'));
  assert.ok(core.includes('detail: { provider: providerId || null }'));
});

ok('Settings page + footer + AI category link to AI Settings', () => {
  const index = read('index.html');
  assert.ok(index.includes('id="setAiKeysRow"'));
  assert.ok(index.includes('Manage AI keys'));
  assert.ok(index.includes('fx-a" href="/tool/ai-settings"'));
  const cat = read('assets/js/app-part-10.js');
  assert.ok(cat.includes('Add a key once in AI Settings and every BYOK tool reuses it'));
});

ok('AI Settings lists what one setup unlocks', () => {
  const s = read('assets/tools/ai-tools/ai-settings.js');
  assert.ok(s.includes('One setup unlocks every BYOK tool'));
  assert.ok(s.includes('Workflow Builder AI steps'));
});

ok('no key leakage: header-only, never in URLs or logs', () => {
  const core = read('assets/js/ai-byok.js');
  assert.ok(!/["'`]\?key=/.test(core)); // header-only; "?key=" appears only in a comment
  assert.ok(!/console\.(log|warn|error)/.test(core));
  const ui = read('assets/js/ai-byok-ui.js');
  assert.ok(!/console\.(log|warn|error)/.test(ui));
});

console.log(`\n${passed}/11 byok-central tests passed`);
