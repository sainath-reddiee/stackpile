// Browse drawer links: current bottom-sheet design (23 Dec 2026 triage).
// The bd-link-hi highlight variant and the pinned bd-foot footer were
// removed by the owner; these tests lock that removal in — do not
// restore them to make an old assertion pass.
import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const css=fs.readFileSync('assets/css/recent-files.css','utf8');
const js=fs.readFileSync('assets/js/shell-extras.js','utf8');
test('drawer builds a bd-links nav, locale-wrapped, no hi variant, no bd-foot',()=>{
  assert.match(js,/<nav class="bd-links" aria-label="More">/);
  for(const p of ['/blog','/page/about','/page/privacy','/page/install','/page/sponsors','/page/coffee'])
    assert.ok(js.includes('spLocaleUrl("'+p+'")'),p+' locale-wrapped');
  assert.equal((js.match(/class="bd-link"/g)||[]).length,6,'exactly six plain chips');
  assert.ok(!js.includes('bd-link-hi'),'hi variant removed from JS');
  assert.ok(!js.includes('bd-foot'),'pinned footer removed from JS');
  assert.ok(!css.includes('bd-link-hi'),'hi variant removed from CSS');
  assert.ok(!css.includes('.bd-foot'),'pinned footer removed from CSS');
});
test('bd-links is a 2-column grid, not inline mashed text',()=>{
  assert.match(css,/\.bd-links\{flex:0 0 auto;display:grid;grid-template-columns:1fr 1fr;gap:8px/);
});
test('bd-link chips are 48px tap targets',()=>{
  assert.match(css,/\.bd-link\{display:flex;align-items:center;justify-content:center;box-sizing:border-box;height:48px;min-height:48px;[^}]*border-radius:999px;[^}]*text-decoration:none/);
  assert.match(css,/\.bd-link:focus-visible\{outline:2\.5px solid var\(--teal\)/);
});
test('dark theme chips keep the same 48px geometry',()=>{
  assert.match(css,/html\[data-theme="dark"\] \.bd-link\{display:flex;align-items:center;justify-content:center;box-sizing:border-box;height:48px;min-height:48px/);
});
test('chips share the grid row equally (1fr tracks, no fixed widths)',()=>{
  assert.match(css,/grid-template-columns:1fr 1fr/);
  assert.ok(!/\.bd-link\{[^}]*width:/.test(css),'chip width comes from the grid track');
});
test('links scroll with the list inside the bottom sheet; header stays sticky',()=>{
  assert.match(css,/\.bd\{[^}]*display:flex;flex-direction:column/);
  assert.match(css,/\.bd-scroll\{flex:1 1 auto;min-height:0;overflow-y:auto/);
  assert.match(css,/\.bd-list\{overflow:visible;flex:none\}/);
  assert.ok(js.indexOf('class="bd-scroll"')<js.indexOf('class="bd-links"'),
    'links live inside the scroll region, after the category list');
  assert.match(css,/\.bd-top\{position:sticky;top:0/);
});
