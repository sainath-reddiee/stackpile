import test from 'node:test';import assert from 'node:assert';import fs from 'fs';
const a13=fs.readFileSync('assets/js/app-part-13.js','utf8');
const a10=fs.readFileSync('assets/js/app-part-10.js','utf8');
const seg=a13.slice(a13.indexOf('function renderHomeTagBar()'),a13.indexOf('function renderPileDeck()'));
test('tag tap shows inline results under tag bar',()=>{
 assert.ok(seg.includes('homeTagResults'));assert.ok(seg.includes('tools</b> tagged'));
 assert.ok(seg.includes('homeTagClear2'));assert.ok(!seg.includes('setTimeout(function(){d.scrollIntoView'));
 assert.ok(!a10.includes('nb.focus'));});
