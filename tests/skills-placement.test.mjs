// /skills placement + static-route guards (plain fs assertions, no deps).
import fs from 'node:fs';
const r = f => fs.readFileSync(f, 'utf8');
let fail = 0; const ok = (c, m) => { if (!c) { console.error('FAIL', m); fail++; } };
const routes = JSON.parse(r('_routes.json'));
ok(routes.exclude.includes('/skills') && routes.exclude.includes('/skills/*'), '_routes excludes /skills (zero Functions)');
// Soft-404 B1+L1 (zero-CPU): skills/404.html is the real-404 mechanism
// (closest 404.html up the tree); a top-level 404.html would disable the
// native SPA fallback sitewide, and _redirects supports no 404 status
// (such a line is ignored) and needs no /* catch-all (native fallback).
ok(fs.existsSync('skills/404.html'), 'skills/404.html exists (real 404 for unknown slugs)');
ok(!fs.existsSync('404.html'), 'NO top-level 404.html (would kill SPA fallback)');
const nf = r('skills/404.html');
ok(nf.includes('content="noindex"'), 'skills/404.html is noindex');
ok(nf.includes('href="/assets/skills.css?v='), 'skills/404.html absolute versioned CSS ref');
ok(nf === r('skills-404.html'), 'skills/404.html matches skills-404.html body/chrome');
const redLines = r('_redirects').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
ok(!redLines.some(s => /\s404$/.test(s)), '_redirects has no 404-status line (unsupported, ignored)');
ok(!redLines.some(s => s.startsWith('/*')), '_redirects has no /* catch-all (native Pages fallback)');
ok(redLines.includes('/admin/sponsors/  /admin/sponsors/index.html  200'), 'admin rewrite kept');
// L1: localized skills forms excluded from Functions so the _redirects
// 301s fire in static serving instead of middleware 404ing them.
const LOCALES = 'ar de es fr id it ja ko nl pl pt ru tr uk vi zh'.split(' ');
for (const loc of LOCALES) {
  ok(routes.exclude.includes(`/${loc}/skills`) && routes.exclude.includes(`/${loc}/skills/*`), `_routes excludes /${loc}/skills[/ *] (locale 301 fires)`);
  ok(redLines.includes(`/${loc}/skills  /skills  301`) && redLines.includes(`/${loc}/skills/*  /skills/:splat  301`), `_redirects keeps /${loc}/skills 301s`);
}
ok(routes.include.length + routes.exclude.length <= 100, `_routes rule budget (${routes.include.length}+${routes.exclude.length}<=100)`);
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
