import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const css=fs.readFileSync('assets/css/recent-files.css','utf8');
const js=fs.readFileSync('assets/js/shell-extras.js','utf8');
test('drawer builds a bd-links nav with hi variants and a bd-foot',()=>{
  assert.match(js,/<nav class="bd-links" aria-label="More">/);
  assert.match(js,/class="bd-link bd-link-hi" href="\/page\/sponsors"/);
  assert.match(js,/class="bd-link bd-link-hi" href="\/page\/coffee"/);
  assert.match(js,/<div class="bd-foot"><a class="act2"/);
});
test('bd-links is a wrapping flex row, not inline mashed text',()=>{
  assert.match(css,/\.bd-links\{[^}]*display:flex;flex-wrap:wrap;gap:8px/);
});
test('bd-link chips are >=44px tap targets',()=>{
  assert.match(css,/\.bd-link\{[^}]*display:inline-flex;align-items:center;justify-content:center;[^}]*min-height:44px;[^}]*border-radius:999px;[^}]*text-decoration:none\}/);
  assert.match(css,/\.bd-link:focus-visible\{[^}]*outline:/);
});
test('hi variant is visually distinct, dark theme covered',()=>{
  assert.match(css,/\.bd-link-hi\{[^}]*background:var\(--yellow-soft\)[^}]*font-weight:800\}/);
  assert.match(css,/html\[data-theme="dark"\] \.bd-link\{/);
  assert.match(css,/html\[data-theme="dark"\] \.bd-link-hi\{/);
});
test('footer buttons share the row equally and wrap on narrow screens',()=>{
  assert.match(css,/\.bd-foot\{[^}]*display:flex;gap:8px;flex-wrap:wrap\}/);
  assert.match(css,/\.bd-foot \.act2\{flex:1 1 0;min-width:min\(140px,100%\);min-height:44px/);
});
test('category list scrolls, links and footer stay pinned',()=>{
  assert.match(css,/\.bd\{[^}]*display:flex;flex-direction:column/);
  assert.match(css,/\.bd-list\{[^}]*overflow-y:auto;flex:1 1 auto;min-height:0/);
  assert.match(css,/\.bd-links\{flex:0 0 auto/);
  assert.match(css,/\.bd-foot\{flex:0 0 auto/);
});
