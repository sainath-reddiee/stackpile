import assert from 'node:assert';
import fs from 'node:fs';
const css = fs.readFileSync('assets/css/shell.css','utf8');
const html = fs.readFileSync('index.html','utf8');
// Premium tokens present, light + dark
assert(css.includes('Premium skin (15 Dec 2026, restore point e40bc0f)'));
assert(css.includes('--accent:#0d5c4d'));
assert(css.includes('--border:1px solid #e4dacb'));
assert(/html\[data-theme="dark"\]\{[^}]*--bg:#14110d/.test(css));
assert(css.includes('prefers-reduced-motion'));
// Showcase present with real counts and sample pipelines
assert(html.includes('Drop a file. <em>Get the finished work.</em>'));
assert(html.includes('1,142 tools'));
assert(html.includes('/page/pipelines#screenshot-share-pack'));
assert(html.includes('/page/pipelines#csv-report'));
assert(html.includes('/page/pipelines#bank-statement-spend'));
// No feature drop: key surfaces still in shell
for (const s of ['quickActions','dropCard','chooseFileBtn']) assert(html.includes(s), s);
console.log('premium-skin: pass');
