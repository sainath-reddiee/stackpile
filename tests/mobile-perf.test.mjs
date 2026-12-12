import fs from 'fs';import assert from 'assert';
const h=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('assets/css/shell.css','utf8');
const ext=[...h.matchAll(/<script([^>]*)src="\/assets\/js\/[^"]+"/g)];
assert(ext.length>=40&&ext.every(m=>m[1].includes('defer')),'all boot scripts defer');
assert(css.includes('content-visibility:auto'));
assert(css.includes('@media (max-width:700px)'));
console.log('mobile-perf PASS',ext.length,'deferred');
