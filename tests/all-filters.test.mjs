import {readFileSync} from 'fs'; import assert from 'assert';
const p10=readFileSync('assets/js/app-part-10.js','utf8'),p13=readFileSync('assets/js/app-part-13.js','utf8'),idx=readFileSync('index.html','utf8');
// za URL round-trip parse
assert.ok(p10.includes('"new","az","za"'),'za parseable');
// home category filter present + inline + URL
assert.ok(idx.includes('id="homeCat"'),'homeCat select');
assert.ok(p13.includes('HOMEF.cat'),'home cat state');
assert.ok(p10.includes('all.cat=state.cat'),'cat in URL');
assert.ok(p13.includes('Clear all filters'),'clear labels');
// search flat sort + clear resets sort/query
assert.ok(p10.includes('var flat=sortToolsBy'),'search flat sorted');
assert.ok(p10.includes('SEARCHF.sort="rec";toolQuery=""'),'search clear resets');
// category clear resets sort
assert.ok(p10.includes('CATVIEW.sort="rec"'),'cat clear sort');
// blog/dir empty clear + dir count
assert.ok(p13.includes('blogClearFilter')&&p13.includes('dirClearFilters')&&idx.includes('id="dirCount"'),'empty clears');
// order/count functional: toolsWithTags + sort combo
const fn=p10.match(/function toolsWithTags[\s\S]*?\n\}/)[0]+p10.match(/function sortToolsBy[\s\S]*?\n\}/)[0];
const TOOLS=[{id:'b',name:'Banana',cat:'PDF'},{id:'a',name:'Apple',cat:'PDF'},{id:'c',name:'Cherry',cat:'Text'}];
const f=new Function('toolTags','tName','MOST_USED','TOOLS','recentIds',fn+';return{toolsWithTags,sortToolsBy};')(t=>t.cat==='PDF'?['pdf']:['text'],t=>t.name,[],TOOLS,[]);
assert.deepEqual(f.sortToolsBy(f.toolsWithTags(TOOLS.filter(t=>t.cat==='PDF'),['pdf']),'za').map(t=>t.name),['Banana','Apple']);
assert.equal(f.toolsWithTags(TOOLS,['pdf','text']).length,0);
console.log('all-filters 10/10');
