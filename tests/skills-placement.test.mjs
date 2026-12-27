// /skills placement + static-route guards (plain fs assertions, no deps).
import fs from 'node:fs';
const r = f => fs.readFileSync(f, 'utf8');
let fail = 0; const ok = (c, m) => { if (!c) { console.error('FAIL', m); fail++; } };
const routes = JSON.parse(r('_routes.json'));
ok(routes.exclude.includes('/skills') && routes.exclude.includes('/skills/*'), '_routes excludes /skills (zero Functions)');
ok(r('sitemap.xml').includes('sitemap-skills.xml'), 'sitemap index has skills child');
const sm = r('sitemap-skills.xml');
ok((sm.match(/<loc>/g) || []).length === 61, 'sitemap-skills has 61 URLs');
ok(fs.existsSync('skills/index.html'), 'catalog page exists');
const idx = r('index.html');
ok(idx.includes('href="/skills"'), 'homepage/footer link /skills');
ok(!idx.includes('id="commonTasks"') && !idx.includes('id="navAll"'), 'removed items stay removed');
const app13 = r('assets/js/app-part-13.js');
ok(app13.includes('act-skills'), 'palette quick action');
ok(app13.includes('/skills'), 'suite/pipelines/home JS placement');
ok(r('llms.txt').includes('https://stackpile.dev/skills'), 'llms.txt skills entry');
if (fail) process.exit(1);
console.log('skills-placement: all assertions passed');
