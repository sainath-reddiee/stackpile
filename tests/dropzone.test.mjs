import fs from 'node:fs';import assert from 'node:assert';
const src=fs.readFileSync(new URL('../assets/js/app-part-10.js',import.meta.url),'utf8');
const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const code=slice('function routeFileKind','function homePaste')+src.slice(src.indexOf('function detectTextKind'),src.indexOf('document.addEventListener("paste"',src.indexOf('function detectTextKind')));
const fn=new Function(code+';return{routeFileKind,HOME_SUGGEST,detectTextKind};');
const {routeFileKind,HOME_SUGGEST,detectTextKind}=fn();
const cases=[['a.pdf','application/pdf','pdf'],['a.png','image/png','image'],['a.jpg','','image'],['a.csv','text/csv','csv'],['a.json','','json'],['a.zip','','zip'],['a.tar.gz','','zip'],['a.mp3','','audio'],['a.mp4','','video'],['a.xlsx','','xlsx'],['a.docx','','docx'],['a.pptx','','pptx'],['a.sql','','sql'],['a.xml','','xml'],['a.yaml','','yaml'],['a.html','','html'],['a.md','','markdown'],['a.py','','code'],['a.parquet','','parquet'],['a.svg','image/svg+xml','svg'],['a.ttf','','font'],['a.txt','','text'],['a.bin','','other'],['pasted-file.png','image/png','image']];
for(const [name,type,want] of cases)assert.equal(routeFileKind({name,type}),want,name);
for(const [k,list] of Object.entries(HOME_SUGGEST)){assert.ok(list.length,k);assert.ok(list[0][0],k);}
assert.equal(detectTextKind('{"a":1}'),'json');
assert.equal(detectTextKind('select * from t'),'sql');
assert.equal(detectTextKind('a,b\n1,2'),'csv');
assert.equal(detectTextKind('key: value\nother: 2'),'yaml');
assert.equal(detectTextKind('# Title\nbody'),'markdown');
assert.equal(detectTextKind('hello world'),'text');
// every suggested tool id exists in registry corpus
let corpus='';
for(const f of fs.readdirSync(new URL('../assets/js',import.meta.url)))if(f.endsWith('.js'))corpus+=fs.readFileSync(new URL('../assets/js/'+f,import.meta.url),'utf8');
for(const list of Object.values(HOME_SUGGEST))for(const [id] of list)assert.ok(corpus.includes('id:"'+id+'"'),'missing tool '+id);
assert.ok(src.includes('data-drop-tool'),'suggestion buttons');
assert.ok(src.includes('onHome'),'global paste on home');
console.log('dropzone matrix PASS',cases.length,'file cases,',Object.keys(HOME_SUGGEST).length,'kinds');
