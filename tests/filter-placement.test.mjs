import test from 'node:test';import assert from 'node:assert';import fs from 'fs';
const a13=fs.readFileSync('assets/js/app-part-13.js','utf8');
const seg=a13.slice(a13.indexOf('function renderHomeTagBar()'),a13.indexOf('function renderPileDeck()'));
test('results inserted above tag chips, not appended below wall',()=>{
 assert.ok(seg.includes('bar.insertBefore(res,chipsEl)'));
 assert.ok(!seg.includes('bar.appendChild(res)'));});
test('tag chips collapse to 12 with Show all toggle',()=>{
 assert.ok(seg.includes('i>=12'));assert.ok(seg.includes('Show all '));
 assert.ok(seg.includes('homeTagsToggle'));assert.ok(seg.includes('HOME_TAGS_EXPANDED'));});
test('deck categories reorder+expand when sorting/filtering, auto-scroll results',()=>{
 const deck=a13.slice(a13.indexOf('function renderPileDeck()'),a13.indexOf('function renderChrome()'));
 assert.ok(deck.includes('deckCats'));assert.ok(deck.includes('localeCompare'));
 assert.ok(deck.includes('(filtering||sorting)?true'));
 assert.ok(seg.includes('HOME_SCROLL_RESULTS'));assert.ok(seg.includes('res.scrollIntoView'));});
