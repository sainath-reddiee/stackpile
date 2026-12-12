// Filter the pile by tag (12 Dec): chips, counts, multi-select, URL, empty.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
const ctx={console,window:{},__lt:(p,o)=>o,esc:s=>String(s)};
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../assets/js/boot-registry.js',import.meta.url),'utf8'),ctx);
const src=readFileSync(new URL('../assets/js/app-part-10.js',import.meta.url),'utf8');
vm.runInContext(src.slice(src.indexOf('var TAG_LABELS'),src.indexOf('var HOMEF')),ctx);
vm.runInContext(src.slice(src.indexOf('function parseRouteQuery'),src.indexOf('function spNavClick')),ctx);
const T=ctx.TOOLS;
ok(T.length>500,'registry sample loaded '+T.length);
// every derived tag has a label (health/education/productivity regression)
const counts={};T.forEach(t=>ctx.toolTags(t).forEach(g=>counts[g]=(counts[g]||0)+1));
Object.keys(counts).forEach(g=>ok(ctx.TAG_LABELS[g],'label for '+g));
ok(ctx.TAG_LABELS.health==='Health'&&ctx.TAG_LABELS.education==='Education'&&ctx.TAG_LABELS.productivity==='Productivity','new labels');
// chip counts match registry-derived counts
const html=ctx.tagChipsHTML(T,[]);
Object.entries(counts).forEach(([g,c])=>ok(html.includes('data-ftag="'+g+'"')&&html.includes('>'+ctx.TAG_LABELS[g]+'<span class="cnt">'+c+'</span>'),'chip '+g+'='+c));
// selected out-of-scope chip stays visible/deselectable
const scoped=ctx.tagChipsHTML(T.filter(t=>t.cat==='PDF'),['health']);
ok(scoped.includes('data-ftag="health"')&&scoped.includes('fchip on'),'selected chip pinned');
// multi-select AND + empty combo
ok(ctx.toolsWithTags(T,['json','csv']).length>0,'json+csv matches');
ok(ctx.toolsWithTags(T,['json','csv']).every(t=>ctx.toolTags(t).includes('json')&&ctx.toolTags(t).includes('csv')),'AND semantics');
ok(ctx.toolsWithTags(T,['jwt','health']).length===0,'empty combo possible');
// URL round-trip incl. previously dropped tags
ok(ctx.parseRouteQuery('tag=health,education,productivity,pdf&sort=az').tags.join()=== 'health,education,productivity,pdf','URL tags parse');
ok(ctx.parseRouteQuery('tag=bogus,pdf').tags.join()==='pdf','bogus tag dropped');
// source guards: focus restore, empty state, see-matches, aria-live
ok(src.includes('nb.focus({preventScroll:true})'),'focus restored after toggle');
const p13=readFileSync(new URL('../assets/js/app-part-13.js',import.meta.url),'utf8');
ok(p13.includes('No tools match all of those tags'),'deck empty state');
ok(p13.includes('homeSeeMatches'),'see matching tools jump');
const idx=readFileSync(new URL('../index.html',import.meta.url),'utf8');
ok(idx.includes('id="homeFilterMeta" aria-live="polite"'),'meta aria-live');
ok(idx.includes('Filter the pile by tag'),'bar present');
// perf: full tag derivation well under a frame budget at scale
const t0=Date.now();for(let i=0;i<10;i++){ctx.TOOL_TAG_CACHE={};T.forEach(t=>ctx.toolTags(t));}
ok(Date.now()-t0<2000,'tag derivation fast '+(Date.now()-t0)+'ms/10x');
console.log('tag-filter',n,'pass; sample tags',Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([g,c])=>g+':'+c).join(' '));
