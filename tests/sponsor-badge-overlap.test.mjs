import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const css=fs.readFileSync('assets/css/recent-files.css','utf8');
test('sponsor badge not absolute (shell split-pdf badge collision)',()=>{assert.match(css,/\.sp-strip \.sp-badge,\.mu-sponsor \.sp-badge,\.sp-home-card \.sp-badge\{position:static/);});
test('house strip mobile stacks body full row',()=>{assert.match(css,/\.sp-strip \.sp-body\{order:2;flex:1 1 100%\}/);});
