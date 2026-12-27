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
// Stale-CSS regression (27 Dec 2026): a phone held pre-header skills.css
// under the old ?v= for 24h (max-age=86400 SWR) while the HTML was new,
// so the header rendered unstyled. Guard the invariants that prevent a
// repeat: (1) every header/footer class in generated HTML has a rule in
// assets/skills.css, (2) that file is byte-equal to the generator's
// embedded CSS (no hand-edited drift), (3) every generated page refs the
// generator's ASSET_VERSION (bump it on any skills.css/skills.js change).
const gen = r('scripts/generate-skills-pages.py');
const verM = gen.match(/^ASSET_VERSION = "([^"]+)"/m);
ok(verM, 'generator declares ASSET_VERSION');
const assetVersion = verM && verM[1];
const cssM = gen.match(/^CSS = """([\s\S]*?)"""/m);
ok(cssM, 'generator embeds CSS = """..."""');
ok(cssM && Buffer.from(cssM[1], 'utf8').equals(fs.readFileSync('assets/skills.css')),
  'assets/skills.css byte-equal to generator embedded CSS');
const css = r('assets/skills.css');
const detailPages = fs.readdirSync('skills', { withFileTypes: true })
  .filter(e => e.isDirectory()).map(e => `skills/${e.name}/index.html`).sort();
ok(detailPages.length === 60, `60 skill detail pages (got ${detailPages.length})`);
const skillPages = ['skills/index.html', ...detailPages, 'skills/404.html', 'skills-404.html'];
ok(skillPages.length === 63, `63 generated skills pages (got ${skillPages.length})`);
let refCount = 0;
for (const page of skillPages) {
  const html = r(page);
  const refs = [...html.matchAll(/skills\.(?:css|js)\?v=([A-Za-z0-9]+)/g)].map(m => m[1]);
  refCount += refs.length;
  ok(refs.length >= 1, `${page} has a versioned skills asset ref`);
  ok(refs.every(v => v === assetVersion),
    `${page} asset refs all ?v=${assetVersion} (got ${[...new Set(refs)].join(',')})`);
  ok(html.includes(`skills.css?v=${assetVersion}`), `${page} refs skills.css?v=${assetVersion}`);
  // Owner decision 28 Dec 2026: no logo/tagline/nav-pill header or visible
  // breadcrumb on skills pages -- only one Back to home button at the top.
  ok((html.match(/class="sp-back" href="\/"/g) || []).length === 1,
    `${page} has exactly one Back to home button href="/"`);
  ok(html.includes('← Back to home'), `${page} Back to home label`);
  ok(html.indexOf('sp-back') < html.indexOf('<main'), `${page} Back to home above <main>`);
  for (const gone of ['sp-pill', 'sp-nav', 'sp-head-in', 'class="breadcrumb"', 'Data-stack toolkit']) {
    ok(!html.includes(gone), `${page} header chrome removed: no ${gone}`);
  }
  for (const tag of ['header', 'footer']) {
    const block = html.match(new RegExp(`<${tag}\\b[\\s\\S]*?</${tag}>`));
    ok(block, `${page} has <${tag}>`);
    if (!block) continue;
    const classes = new Set([...block[0].matchAll(/class="([^"]*)"/g)]
      .flatMap(m => m[1].split(/\s+/).filter(Boolean)));
    ok(classes.size > 0, `${page} <${tag}> has classes`);
    for (const cls of classes) {
      const escCls = cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // (?![\w-]) so .sp-head-in alone cannot satisfy .sp-head, etc.
      ok(new RegExp(`\\.${escCls}(?![\\w-])`).test(css),
        `${page} <${tag}> class .${cls} has a rule in assets/skills.css`);
    }
  }
}
console.log(`skills asset guard: ${skillPages.length} pages, ${refCount} asset refs, ?v=${assetVersion}`);
if (fail) process.exit(1);
console.log('skills-placement: all assertions passed');
