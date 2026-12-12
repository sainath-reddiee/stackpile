import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const css=fs.readFileSync('assets/css/shell.css','utf8');
test('panel head wraps, title min width',()=>{assert.match(css,/\.panel-head\{flex-wrap:wrap\}/);assert.match(css,/min-width:min\(240px,100%\)/);});
test('badges nowrap pill',()=>{assert.match(css,/\.tool-tags span[^{]*\{white-space:nowrap/);});
test('dropzone guarded',()=>{assert.match(css,/\.dz,\.st-drop\{width:100%;max-width:100%;min-width:0/);});
