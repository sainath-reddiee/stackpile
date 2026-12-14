import fs from 'node:fs'; import assert from 'node:assert';
const s=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const i=s.indexOf('head-pipelines'), sup=s.indexOf('head-support');
assert(i>0 && sup>i,'pipelines icon before Support');
assert(s.includes('href="/page/pipelines" data-nav-page="pipelines" aria-label="1-Click Pipelines" title="1-Click Pipelines"'));
assert(s.includes('<circle cx="5" cy="6" r="2.6"/><circle cx="19" cy="6" r="2.6"/><circle cx="12" cy="18" r="2.6"/>'),'flow nodes');
assert(s.includes('data-mob="cats"'),'categories dock remains');
assert(s.includes('id="headCats"'),'categories drawer remains');
console.log('topbar-pipelines-icon 5/5');
