import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const css=fs.readFileSync('assets/css/recent-files.css','utf8');
test('sponsor badge not absolute (shell split-pdf badge collision)',()=>{assert.match(css,/\.sp-strip \.sp-badge,\.mu-sponsor \.sp-badge,\.sp-home-card \.sp-badge\{position:static/);});
test('compact tile no giant house box',()=>{assert.doesNotMatch(css,/\.sp-strip\.sp-house\{[^}]*dashed/);assert.match(css,/\.sp-tile\.sp-house\{background:transparent;box-shadow:none/);});
