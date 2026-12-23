import assert from 'node:assert';import fs from 'node:fs';
const r=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
assert(!r('assets/js/shell-extras.js').includes('Search everything'),'drawer Search everything back');
assert(!r('assets/js/shell-extras.js').includes('>All categories<'),'drawer All categories back');
assert(r('assets/js/bergamot.js').includes('data-bergamot-download'),'settings download button missing');
assert(r('assets/js/app-part-13.js').includes('pileDeck'),'tag deck missing');
assert(r('assets/css/recent-files.css').includes('100dvh'),'drawer dvh missing');
assert(r('_headers').includes('Strict-Transport-Security'),'HSTS missing');
/* Admin hardening (23 Dec 2026 triage): the public sponsors page must
   NOT link to /admin/sponsors/ — the console is reached directly,
   never advertised on a public page. */
assert(!r('assets/js/sponsors.js').includes('/admin/sponsors/'),'public admin link back');
assert(!r('assets/js/sponsors.js').includes('Sponsor admin'),'public admin label back');
assert(!r('assets/css/shell.css').includes('.sp-admin-link'),'dead admin-link CSS back');
console.log('regression 9/9');
