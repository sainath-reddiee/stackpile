import test from 'node:test';import assert from 'node:assert';import fs from 'fs';
const idx=fs.readFileSync('index.html','utf8'),a13=fs.readFileSync('assets/js/app-part-13.js','utf8'),a10=fs.readFileSync('assets/js/app-part-10.js','utf8'),sh=fs.readFileSync('assets/js/shell-extras.js','utf8'),css=fs.readFileSync('assets/css/recent-files.css','utf8');
test('home filter feature removed completely',()=>{
 assert.ok(!idx.includes('Filter the pile by tag'));assert.ok(!idx.includes('homeTagBar'));
 assert.ok(!idx.includes('id="homeCat"'));assert.ok(!idx.includes('id="homeSort"'));assert.ok(!idx.includes('homeTagChips'));
 assert.ok(!a13.includes('renderHomeTagBar'));assert.ok(!a13.includes('HOMEF'));assert.ok(!a10.includes('HOMEF'));});
test('categories dock opens popup panel, distinct from home',()=>{
 assert.ok(idx.includes('<button type="button" class="mtab" data-mob="cats" aria-haspopup="dialog"'));
 assert.ok(a13.includes('function openCategoriesPopup()'));
 assert.ok(a13.includes('else if(k==="cats"){openCategoriesPopup();return;}'));
 assert.ok(sh.includes('<b>Categories</b>'));assert.ok(sh.includes('bd-ico'));
 /* Count is a bare-number pill (bd-n), not "N tools" text. */
 assert.ok(sh.includes(`'<span class="bd-n">'+r[1]+'</span>`),'bare-number count pill');
 assert.ok(!sh.includes("+' tools</span>"),'no "N tools" suffix');
 assert.ok(css.includes('.bd-n{background:var(--panel);border:1.5px solid var(--line);border-radius:999px'),'count pill styled');
 assert.ok(css.includes('grid-template-columns:1fr 1fr'));});
test('search still wired',()=>{assert.ok(a13.includes('$("topSearch")'));assert.ok(idx.includes('id="topSearch"')||idx.includes('topSearch'));});
