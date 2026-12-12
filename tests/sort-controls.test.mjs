import {readFileSync} from 'fs'; import assert from 'assert';
const p10=readFileSync('assets/js/app-part-10.js','utf8'),p13=readFileSync('assets/js/app-part-13.js','utf8'),idx=readFileSync('index.html','utf8');
// functional order assertions on real sortToolsBy
const fn=p10.match(/function sortToolsBy[\s\S]*?\n\}/)[0];
const TOOLS=[{id:'b',name:'Banana'},{id:'a',name:'Apple'},{id:'c',name:'Cherry'}];
const sortToolsBy=new Function('tName','MOST_USED','TOOLS','recentIds',fn+';return sortToolsBy;')(t=>t.name,['c','a'],TOOLS,['b']);
assert.deepEqual(sortToolsBy(TOOLS,'az').map(t=>t.name),['Apple','Banana','Cherry']);
assert.deepEqual(sortToolsBy(TOOLS,'za').map(t=>t.name),['Cherry','Banana','Apple']);
assert.deepEqual(sortToolsBy(TOOLS,'pop').map(t=>t.id),['c','a','b']);
assert.deepEqual(sortToolsBy(TOOLS,'new').map(t=>t.id),['c','a','b']);
// inline results visible on sort alone (not only tags) + sorted label
assert.ok(p13.includes('HOMEF.tags.length||HOMEF.sort!=="rec"'),'inline on sort');
assert.ok(p13.includes('sorted '),'sorted label');
// Z-A option in all three selects
assert.equal((idx.match(/value="za"/g)||[]).length,3);
console.log('sort-controls 7/7');
