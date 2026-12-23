"use strict";
/* Stackpile, Medical Coding "ICD booklet" tools (batch D), all browser-only:
   med-icd-booklet, med-my-codebook, med-denial-code-map, med-booklet-print.
   Reference data: the bundled ICD-10-CM FY2027 file (window.MED_CM27, "code|billable|description", in book order),
   ICD-10-PCS (window.MED_PCS27) and HCPCS Level II (window.MED_HCPCS27, loaded through the HCPCS lookup tool), all via the
   loaders the existing lookup tools use. CPT descriptors are NEVER bundled: the person may load her own licensed file, kept in
   memory unless she opts in to remembering it on this device. Storage holds only codes, tags and her own notes. */
(function(root){
var HAS_DOC=typeof document!=="undefined";
var M=root.MEDRID=root.MEDRID||{};
var OUI=(root.OFFICE&&root.OFFICE.ui)||null;

/* ------------------------------------------------------------------ helpers */
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function norm(c){return String(c==null?"":c).toUpperCase().replace(/[^A-Z0-9]/g,"");}
function dot(c){return c.length>3?c.slice(0,3)+"."+c.slice(3):c;}
function note(m){if(typeof toast==="function")toast(m);}
function lsGet(k){try{return root.localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{root.localStorage.setItem(k,v);return true;}catch(e){return false;}}
function lsDel(k){try{root.localStorage.removeItem(k);}catch(e){}}
function download(text,name,mime){
  var b=new Blob([text],{type:mime||"text/plain;charset=utf-8"});
  if(OUI&&OUI.download){OUI.download(b,name);return;}
  if(typeof dlBlob==="function"){dlBlob(b,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);
}
function readBuf(file){return file.arrayBuffer?file.arrayBuffer():new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsArrayBuffer(file);});}
function readText(file){return readBuf(file).then(function(b){var t=new TextDecoder("utf-8").decode(new Uint8Array(b));return t.charCodeAt(0)===0xFEFF?t.slice(1):t;});}
function readTableFile(file){
  var ext=((file.name||"").split(".").pop()||"").toLowerCase();
  if(ext==="xlsx"||ext==="xls"){
    if(!(root.OFFICE&&root.OFFICE.load))return Promise.reject(new Error("Spreadsheet support is not available here. Save the sheet as CSV and drop that instead."));
    return root.OFFICE.load("xlsx").then(function(){return readBuf(file);}).then(function(b){
      var wb=root.XLSX.read(b,{type:"array"});return root.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
    });
  }
  return readText(file);
}
function dropzone(zone,input,handler){
  if(OUI&&OUI.dropzone){OUI.dropzone(zone,input,handler);return;}
  if(input)input.addEventListener("change",function(){var fl=Array.prototype.slice.call(input.files||[]);try{input.value="";}catch(e){}if(fl.length)handler(fl);});
  if(zone){
    ["dragenter","dragover"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();});});
    zone.addEventListener("drop",function(e){e.preventDefault();var fl=Array.prototype.slice.call((e.dataTransfer&&e.dataTransfer.files)||[]);if(fl.length)handler(fl);});
  }
}
function detectDelim(text){
  var line=(text.split(/\r?\n/).filter(function(l){return l.trim();})[0])||"";var best=",",bc=0,q=false,cnt={",":0,"\t":0,";":0,"|":0};
  for(var i=0;i<line.length;i++){var c=line[i];if(c==='"')q=!q;else if(!q&&cnt[c]!==undefined)cnt[c]++;}
  [",","\t",";","|"].forEach(function(d){if(cnt[d]>bc){bc=cnt[d];best=d;}});
  return best;
}
function parseCSV(text,delim){
  text=String(text||"").replace(/^﻿/,"");if(!delim)delim=detectDelim(text);
  var rows=[],row=[],f="",q=false,n=text.length,i,c;
  for(i=0;i<n;i++){
    c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++;}else q=false;}else f+=c;}
    else if(c==='"'&&f==="")q=true;
    else if(c===delim){row.push(f);f="";}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);f="";rows.push(row);row=[];}
    else f+=c;
  }
  if(f!==""||row.length){row.push(f);rows.push(row);}
  return rows.filter(function(r){return r.some(function(x){return String(x).trim()!=="";});});
}
function csvCell(v){
  var s=v==null?"":String(v);
  if(/^[=@\t\r]/.test(s)||/^[+\-][^0-9.\s]/.test(s))s="'"+s;
  return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
}
function unguard(s){return /^'[=@+\-\t\r]/.test(s)?s.slice(1):s;}
function toCSV(rows){return rows.map(function(r){return r.map(csvCell).join(",");}).join("\r\n")+"\r\n";}
M.parseCSV=parseCSV;M.toCSV=toCSV;M.norm=norm;M.dot=dot;
function plainTitle(s){return String(s||"").replace(/\s[\u2013\u2014]\s/g,": ");}

/* ------------------------------------------------------------------ code systems (format checks only) */
var SYS=["CM","PCS","HCPCS","CPT","OTHER"];
var SYS_LABEL={CM:"ICD-10-CM",PCS:"ICD-10-PCS",HCPCS:"HCPCS Level II",CPT:"CPT",OTHER:"Other (payer or CDM)"};
function fmtOk(sys,c){
  if(sys==="CM")return /^[A-Z][0-9][0-9A-Z][0-9A-Z]{0,4}$/.test(c);
  if(sys==="PCS")return /^[0-9A-HJ-NP-Z]{7}$/.test(c)&&/^[0-9BCDFGHX]/.test(c);
  if(sys==="HCPCS")return /^[A-V][0-9]{4}$/.test(c);
  if(sys==="CPT")return /^([0-9]{5}|[0-9]{4}[FTU])$/.test(c);
  if(sys==="OTHER")return /^[A-Z0-9]{2,12}$/.test(c);
  return false;
}
M.fmtOk=fmtOk;
var HCPCS_LETTERS="ABCEGHJKLMPQRSTUV";
function guessSys(c){
  if(/^[0-9]/.test(c)&&fmtOk("CPT",c))return "CPT";
  if(c.length===7&&fmtOk("PCS",c)&&/^[0-9]/.test(c))return "PCS";
  if(fmtOk("HCPCS",c)&&HCPCS_LETTERS.indexOf(c[0])>=0&&!(D.cm&&D.cm.map[c]))return "HCPCS";
  if(fmtOk("CM",c))return "CM";
  if(fmtOk("PCS",c))return "PCS";
  return "OTHER";
}

/* ------------------------------------------------------------------ bundled data loaders and indexes */
var D={cm:null,pcs:null,hc:null};
function ensureCM(){
  if(root.MED_CM27)return Promise.resolve(root.MED_CM27);
  if(typeof medLoad==="function"&&typeof __MEDDATA_1!=="undefined")return medLoad(__MEDDATA_1,"MED_CM27");
  return Promise.reject(new Error("The bundled ICD-10-CM data is not available in this page."));
}
function ensurePCS(){
  if(root.MED_PCS27)return Promise.resolve(root.MED_PCS27);
  if(typeof medLoad==="function"&&typeof __MEDDATA_3!=="undefined")return medLoad(__MEDDATA_3,"MED_PCS27").catch(function(){return null;});
  return Promise.resolve(null);
}
function ensureHC(){
  if(root.MED_HCPCS27)return Promise.resolve(root.MED_HCPCS27);
  function fallback(){
    if(root.MED_HCPCS27)return Promise.resolve(root.MED_HCPCS27);
    try{var t=typeof toolById==="function"?toolById("med-hcpcs-lookup"):null;
      if(t&&typeof t.run==="function")return Promise.resolve(t.run("A4253")).then(function(){return root.MED_HCPCS27||null;},function(){return root.MED_HCPCS27||null;});}catch(e){}
    return Promise.resolve(null);
  }
  if(typeof medLoad==="function"&&typeof __MEDDATA_6!=="undefined"){
    return medLoad(__MEDDATA_6,"MED_HCPCS27").then(function(v){
      return (v&&v.codes)||root.MED_HCPCS27?root.MED_HCPCS27||v:fallback();
    },function(){return fallback();});
  }
  return fallback();
}
function ensureAll(){return ensureCM().then(function(){cmIdx();return Promise.all([ensurePCS(),ensureHC()]);}).then(function(){pcsMap();hcMap();return true;});}
function ensureSys(list){
  var ps=[ensureCM().then(function(){cmIdx();}).catch(function(){})];
  if(list.indexOf("PCS")>=0)ps.push(ensurePCS().then(function(){pcsMap();}));
  if(list.indexOf("HCPCS")>=0)ps.push(ensureHC().then(function(){hcMap();}));
  return Promise.all(ps);
}
var FALLBACK_CH=[["A00","B99","Chapter 1: Certain infectious and parasitic diseases"],["C00","D49","Chapter 2: Neoplasms"],["D50","D89","Chapter 3: Diseases of the blood and blood-forming organs"],["E00","E89","Chapter 4: Endocrine, nutritional and metabolic diseases"],["F01","F99","Chapter 5: Mental, behavioral and neurodevelopmental disorders"],["G00","G99","Chapter 6: Diseases of the nervous system"],["H00","H59","Chapter 7: Diseases of the eye and adnexa"],["H60","H95","Chapter 8: Diseases of the ear and mastoid process"],["I00","I99","Chapter 9: Diseases of the circulatory system"],["J00","J99","Chapter 10: Diseases of the respiratory system"],["K00","K95","Chapter 11: Diseases of the digestive system"],["L00","L99","Chapter 12: Diseases of the skin and subcutaneous tissue"],["M00","M99","Chapter 13: Diseases of the musculoskeletal system and connective tissue"],["N00","N99","Chapter 14: Diseases of the genitourinary system"],["O00","O9A","Chapter 15: Pregnancy, childbirth and the puerperium"],["P00","P96","Chapter 16: Certain conditions originating in the perinatal period"],["Q00","Q99","Chapter 17: Congenital malformations and chromosomal abnormalities"],["R00","R99","Chapter 18: Symptoms, signs and abnormal findings"],["S00","T98","Chapter 19: Injury, poisoning and certain other consequences of external causes"],["V00","Y99","Chapter 20: External causes of morbidity"],["Z00","Z99","Chapter 21: Factors influencing health status and contact with health services"],["U00","U85","Chapter 22: Codes for special purposes"]];
function cmIdx(){
  if(D.cm)return D.cm;
  var L=root.MED_CM27;if(!L)throw new Error("ICD-10-CM data not loaded");
  var n=L.length,list=new Array(n),map=Object.create(null),lc=new Array(n),kids=Object.create(null),i,e,s,a,b,l,p;
  for(i=0;i<n;i++){s=L[i];a=s.indexOf("|");b=s.indexOf("|",a+1);e={c:s.slice(0,a),b:s.slice(a+1,b)==="1",d:s.slice(b+1),i:i,p:""};list[i]=e;map[e.c]=e;lc[i]=e.d.toLowerCase();}
  for(i=0;i<n;i++){e=list[i];if(e.c.length>3){for(l=e.c.length-1;l>=3;l--){p=map[e.c.slice(0,l)];if(p){e.p=p.c;(kids[p.c]||(kids[p.c]=[])).push(e.c);break;}}}}
  var chDef=(root.MED_CHAPTERS&&root.MED_CHAPTERS.length)?root.MED_CHAPTERS:FALLBACK_CH;
  var chapters=chDef.map(function(r,ix){var m=/^Chapter\s+(\d+)\s*[\u2014\u2013:\-]\s*(.*)$/.exec(r[2]);return {n:m?+m[1]:ix+1,lo:r[0],hi:r[1],title:m?m[2]:plainTitle(r[2]),cats:[],ranges:[]};});
  var cats=[],rangeAll=[],rmap=Object.create(null);
  list.forEach(function(x){
    if(x.c.length!==3)return;cats.push(x.c);
    var ch=null;for(var k=0;k<chapters.length;k++){if(x.c>=chapters[k].lo&&x.c<=chapters[k].hi){ch=chapters[k];break;}}
    if(!ch){for(k=0;k<chapters.length;k++){if(x.c[0]>=chapters[k].lo[0]&&x.c[0]<=chapters[k].hi[0]){ch=chapters[k];break;}}}
    x.ch=ch?ch.n:0;if(ch)ch.cats.push(x.c);
    var key=x.c.slice(0,2),rk=(ch?ch.n:0)+"|"+key,r=rmap[rk];
    if(!r){r={k:key,ch:ch?ch.n:0,cats:[]};rmap[rk]=r;rangeAll.push(r);if(ch)ch.ranges.push(r);}
    r.cats.push(x.c);
  });
  rangeAll.forEach(function(r){r.lo=r.cats[0];r.hi=r.cats[r.cats.length-1];r.id=r.k;});
  var letters=[];cats.forEach(function(c){if(letters.indexOf(c[0])<0)letters.push(c[0]);});letters.sort();
  var rangeById=Object.create(null);rangeAll.forEach(function(r){rangeById[r.k]=r;});
  D.cm={list:list,map:map,lc:lc,kids:kids,chapters:chapters,cats:cats,ranges:rangeAll,rangeById:rangeById,letters:letters,seven:Object.create(null)};
  return D.cm;
}
function pcsMap(){
  if(D.pcs||!root.MED_PCS27)return D.pcs;
  var m=Object.create(null);root.MED_PCS27.forEach(function(r){var k=r.indexOf("|");m[r.slice(0,k)]=r.slice(k+1);});D.pcs=m;return m;
}
function hcMap(){
  if(D.hc||!root.MED_HCPCS27||!root.MED_HCPCS27.codes)return D.hc;
  var m=Object.create(null);root.MED_HCPCS27.codes.forEach(function(r){var p=r.split("|");m[p[0]]={l:p[1],s:p[2],term:p[4]};});D.hc=m;return m;
}
M.cmIdx=cmIdx;M.ensureCM=ensureCM;M.ensurePCS=ensurePCS;M.ensureHC=ensureHC;M.ensureAll=ensureAll;M.ensureSys=ensureSys;M.guessSys=guessSys;
function childrenOf(code){return (cmIdx().kids[code]||[]);}
function descendants(code,cap){var I=cmIdx(),out=[];cap=cap||1e9;(function rec(c){var ks=I.kids[c]||[];for(var i=0;i<ks.length&&out.length<cap;i++){out.push(ks[i]);rec(ks[i]);}})(code);return out;}
/* every billable code under this header runs to 7 characters (7th character required) */
function needs7(code){
  var I=cmIdx();if(code in I.seven)return I.seven[code];
  var ds=descendants(code),any=false,all=true;
  ds.forEach(function(k){var e=I.map[k];if(e.b){any=true;if(k.length!==7)all=false;}});
  return (I.seven[code]=any&&all);
}
function pathTo(code){var I=cmIdx(),out=[],e=I.map[code];while(e){out.unshift(e.c);e=e.p?I.map[e.p]:null;}return out;}
M.descendants=descendants;M.pathTo=pathTo;M.needs7=needs7;M.childrenOf=childrenOf;

/* ------------------------------------------------------------------ the person's own code sheets (CPT, payer, CDM): memory by default */
var US={sheets:[],map:Object.create(null),ls:[],remember:false};
var US_KEY="stackpile_user_codes_v1",US_FLAG="stackpile_user_codes_flag_v1";
function usEmit(){US.ls.slice().forEach(function(f){try{f();}catch(e){}});}
function usRebuild(){
  var m=Object.create(null);
  US.sheets.forEach(function(s){s.rows.forEach(function(r){m[r[0]]=r[1];});});
  US.map=m;
}
function usAdd(label,kind,rows){
  rows=rows.filter(function(r){return r&&r[0];});
  US.sheets=US.sheets.filter(function(s){return s.label!==label;});
  US.sheets.push({label:label,kind:kind==="CPT"?"CPT":"OTHER",rows:rows});
  usRebuild();usEmit();return rows.length;
}
function usRemove(label){US.sheets=US.sheets.filter(function(s){return s.label!==label;});usRebuild();if(US.remember)usPersist();usEmit();}
function usClear(){US.sheets=[];usRebuild();usEmit();}
function idbOpen(){return new Promise(function(res,rej){var f=root.indexedDB;if(!f)return rej(new Error("no indexedDB"));var r;try{r=f.open("stackpile_user_codes",1);}catch(e){return rej(e);}r.onupgradeneeded=function(){r.result.createObjectStore("kv");};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});}
function kvSet(v){
  return idbOpen().then(function(db){return new Promise(function(res,rej){var t=db.transaction("kv","readwrite");t.objectStore("kv").put(v,"sheets");t.oncomplete=function(){db.close();res("indexedDB");};t.onerror=function(){rej(t.error);};});})
   .catch(function(){if(lsSet(US_KEY,JSON.stringify(v)))return "localStorage";throw new Error("This browser would not store the sheet. It stays in memory for this tab.");});
}
function kvGet(){
  return idbOpen().then(function(db){return new Promise(function(res,rej){var t=db.transaction("kv","readonly"),r=t.objectStore("kv").get("sheets");r.onsuccess=function(){db.close();res(r.result||null);};r.onerror=function(){rej(r.error);};});})
   .catch(function(){try{return JSON.parse(lsGet(US_KEY)||"null");}catch(e){return null;}})
   .then(function(v){if(v)return v;try{return JSON.parse(lsGet(US_KEY)||"null");}catch(e){return null;}});
}
function kvDel(){lsDel(US_KEY);return idbOpen().then(function(db){return new Promise(function(res){var t=db.transaction("kv","readwrite");t.objectStore("kv").delete("sheets");t.oncomplete=function(){db.close();res();};t.onerror=function(){res();};});}).catch(function(){});}
function usPersist(){return kvSet({v:1,sheets:US.sheets.map(function(s){return {label:s.label,kind:s.kind,rows:s.rows};})});}
function usSetRemember(on){
  US.remember=!!on;
  if(on){lsSet(US_FLAG,"1");return usPersist();}
  lsDel(US_FLAG);return kvDel();
}
var usLoadedSaved=false;
function usLoadSaved(){
  if(usLoadedSaved||lsGet(US_FLAG)!=="1")return Promise.resolve(false);
  usLoadedSaved=true;US.remember=true;
  return kvGet().then(function(v){if(v&&Array.isArray(v.sheets)){v.sheets.forEach(function(s){if(s&&Array.isArray(s.rows)&&!US.sheets.some(function(x){return x.label===s.label;}))US.sheets.push({label:String(s.label||"Saved sheet"),kind:s.kind==="CPT"?"CPT":"OTHER",rows:s.rows.filter(function(r){return Array.isArray(r)&&r[0];})});});usRebuild();usEmit();return true;}return false;});
}
/* column detection: header words first, then a look at the data */
function sheetProbe(text){
  var t=parseCSV(text);if(!t.length)return {table:[],head:[],hasHeader:false,codeCol:0,descCol:1,cols:0};
  var cols=0;t.slice(0,50).forEach(function(r){if(r.length>cols)cols=r.length;});
  var first=t[0],hasHeader=false,codeCol=-1,descCol=-1;
  first.forEach(function(h,i){if(codeCol<0&&/cpt|hcpcs|code/i.test(String(h))){codeCol=i;hasHeader=true;}});
  if(codeCol<0)first.forEach(function(h,i){if(codeCol<0&&/proc|cdm|charge|item|service/i.test(String(h))){codeCol=i;hasHeader=true;}});
  first.forEach(function(h,i){if(descCol<0&&i!==codeCol&&/desc|long|name|text|title/i.test(String(h))){descCol=i;hasHeader=true;}});
  if(codeCol<0){var best=-1,bi=0;for(var c=0;c<cols;c++){var ok=0,seen=0;t.slice(hasHeader?1:0,40).forEach(function(r){if(r[c]!=null){seen++;if(/^[A-Za-z0-9]{2,12}$/.test(String(r[c]).trim().replace(/[-\s.]/g,"")))ok++;}});var sc=seen?ok/seen:0;if(sc>best){best=sc;bi=c;}}codeCol=bi;}
  if(descCol<0){var bl=-1,di=codeCol===0?1:0;for(var d=0;d<cols;d++){if(d===codeCol)continue;var tot=0;t.slice(hasHeader?1:0,40).forEach(function(r){tot+=String(r[d]||"").length;});if(tot>bl){bl=tot;di=d;}}descCol=di;}
  return {table:t,head:first,hasHeader:hasHeader,codeCol:codeCol,descCol:descCol,cols:cols};
}
function sheetRows(probe,codeCol,descCol,hasHeader){
  var out=[],seen=Object.create(null);
  probe.table.slice(hasHeader?1:0).forEach(function(r){
    var raw=String(r[codeCol]==null?"":r[codeCol]).trim(),c=norm(raw.split(/[\s]+/)[0].replace(/-.*$/,""));
    if(!/^[A-Z0-9]{2,12}$/.test(c)||seen[c])return;
    seen[c]=1;out.push([c,String(r[descCol]==null?"":r[descCol]).replace(/\s+/g," ").trim().slice(0,300)]);
  });
  return out;
}
var UC=M.userCodes=root.StackpileUserCodes={
  load:function(text,label,kind,o){o=o||{};var p=sheetProbe(text);var rows=sheetRows(p,o.codeCol!=null?o.codeCol:p.codeCol,o.descCol!=null?o.descCol:p.descCol,o.hasHeader!=null?o.hasHeader:p.hasHeader);return usAdd(label||"My code sheet",kind,rows);},
  probe:sheetProbe,rows:sheetRows,add:usAdd,remove:usRemove,clear:usClear,
  describe:function(code){var d=US.map[norm(code)];return d==null?"":d;},has:function(code){return norm(code) in US.map;},
  sheets:function(){return US.sheets.map(function(s){return {label:s.label,kind:s.kind,count:s.rows.length};});},
  count:function(){return Object.keys(US.map).length;},
  onchange:function(f){US.ls.push(f);return function(){US.ls=US.ls.filter(function(x){return x!==f;});};},
  remember:function(on){return usSetRemember(on);},isRemembered:function(){return US.remember||lsGet(US_FLAG)==="1";},loadSaved:usLoadSaved,
  search:function(q,limit){
    q=String(q||"").trim();if(!q||!Object.keys(US.map).length)return [];
    var cq=norm(q),words=q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean),out=[];limit=limit||200;
    var keys=Object.keys(US.map);
    var pre=/^[A-Z0-9]{2,12}$/.test(cq)&&/[0-9]/.test(cq);
    if(pre)keys.forEach(function(k){if(k.indexOf(cq)===0)out.push(k);});
    if(!out.length&&words.length)keys.forEach(function(k){var d=US.map[k].toLowerCase();if(words.every(function(w){return d.indexOf(w)>=0;}))out.push(k);});
    return out.slice(0,limit).map(function(k){return {code:k,desc:US.map[k],sys:/^[0-9]{4}[0-9FTU]$/.test(k)?"CPT":guessSys(k)==="CPT"?"CPT":"OTHER"};});
  }
};

/* describe any code: {sys, desc, billable?} using only bundled sets plus her own sheets */
function describe(code,sys){
  code=norm(code);sys=sys||guessSys(code);
  var r={code:code,sys:sys,desc:"",found:false};
  if(sys==="CM"&&D.cm&&D.cm.map[code]){var e=D.cm.map[code];r.desc=e.d;r.found=true;r.billable=e.b;}
  else if(sys==="PCS"&&D.pcs&&D.pcs[code]){r.desc=D.pcs[code];r.found=true;r.billable=true;}
  else if(sys==="HCPCS"&&D.hc&&D.hc[code]){r.desc=D.hc[code].l||D.hc[code].s;r.found=true;if(D.hc[code].term)r.term=true;}
  if(!r.found&&code in US.map){r.desc=US.map[code];r.found=true;r.mine=true;}
  return r;
}
M.describe=describe;

/* ------------------------------------------------------------------ My code book: the only thing persisted for pins */
var CB_KEY="stackpile_my_codebook_v1",CB_MAX=5000;
var CB={items:null,ls:[],err:"",loadErr:""};
function cleanTags(t){
  if(typeof t==="string")t=t.split(/[;,]/);if(!Array.isArray(t))return [];
  var out=[];t.forEach(function(x){x=String(x==null?"":x).toLowerCase().replace(/\s+/g," ").trim().slice(0,24);if(x&&out.indexOf(x)<0&&out.length<8)out.push(x);});return out;
}
function cleanNote(n){return String(n==null?"":n).replace(/[\r\n\t]+/g," ").trim().slice(0,240);}
function cleanItem(x,sysHint){
  if(!x)return null;var code=norm(typeof x==="string"?x:x.code);if(code.length<2||code.length>12)return null;
  var sys=(typeof x==="object"&&SYS.indexOf(x.sys)>=0)?x.sys:(sysHint&&SYS.indexOf(sysHint)>=0?sysHint:guessSys(code));
  return {code:code,sys:sys,tags:cleanTags(typeof x==="object"?x.tags:[]),note:cleanNote(typeof x==="object"?x.note:"")};
}
function cbLoad(){
  if(CB.items)return;var items=[],seen=Object.create(null),raw=lsGet(CB_KEY);
  if(raw){
    try{
      var o=JSON.parse(raw);
      if(!o||!Array.isArray(o.items))throw new Error("unexpected shape");
      o.items.forEach(function(x){var it=cleanItem(x);if(it&&!seen[it.code]&&items.length<CB_MAX){seen[it.code]=1;items.push(it);}});
    }catch(e){
      /* Corrupt storage must be loud: silently showing an empty book reads as data loss with no explanation. */
      CB.loadErr="Your saved code book could not be read (the stored data is corrupt), so it is shown empty. Nothing was overwritten yet: export a backup if you have one, or add a code to start a fresh book on this device.";
    }
  }
  CB.items=items;
}
function cbSave(){
  if(lsSet(CB_KEY,JSON.stringify({v:1,items:CB.items}))){CB.err="";CB.loadErr="";return true;}
  CB.err="This browser would not save the code book (storage full or blocked). Changes are in memory only and will be lost when this tab closes. Export a backup now.";
  return false;
}
function cbEmit(){CB.ls.slice().forEach(function(f){try{f();}catch(e){}});}
function cbFind(code){cbLoad();code=norm(code);for(var i=0;i<CB.items.length;i++)if(CB.items[i].code===code)return i;return -1;}
function cp(it){return {code:it.code,sys:it.sys,tags:it.tags.slice(),note:it.note};}
var CBK=M.codebook=root.StackpileCodebook={
  add:function(code,o){o=o||{};cbLoad();if(looksPHI(o.note)||looksPHI((o.tags||[]).join(" ")))return false;var it=cleanItem({code:code,sys:o.sys,tags:o.tags,note:o.note},o.sys);if(!it||CB.items.length>=CB_MAX&&cbFind(it.code)<0)return false;
    var i=cbFind(it.code);if(i>=0)return false;CB.items.push(it);cbSave();cbEmit();return true;},
  remove:function(code){var i=cbFind(code);if(i<0)return false;CB.items.splice(i,1);cbSave();cbEmit();return true;},
  has:function(code){return cbFind(code)>=0;},
  get:function(code){var i=cbFind(code);return i<0?null:cp(CB.items[i]);},
  list:function(){cbLoad();return CB.items.map(cp);},
  count:function(){cbLoad();return CB.items.length;},
  update:function(code,patch){var i=cbFind(code);if(i<0)return false;if(looksPHI(patch.note)||looksPHI((patch.tags||[]).join(" ")))return false;var it=CB.items[i];if(patch.note!=null)it.note=cleanNote(patch.note);if(patch.tags!=null)it.tags=cleanTags(patch.tags);if(patch.sys&&SYS.indexOf(patch.sys)>=0)it.sys=patch.sys;cbSave();cbEmit();return true;},
  move:function(code,to){var i=cbFind(code);if(i<0)return false;to=Math.max(0,Math.min(CB.items.length-1,to));var it=CB.items.splice(i,1)[0];CB.items.splice(to,0,it);cbSave();cbEmit();return true;},
  clear:function(){cbLoad();CB.items=[];cbSave();cbEmit();},
  onchange:function(f){CB.ls.push(f);return function(){CB.ls=CB.ls.filter(function(x){return x!==f;});};},
  error:function(){cbLoad();return CB.loadErr||CB.err;},
  merge:function(items,mode){
    cbLoad();var add=0,upd=0,phi=0,skipped=0;if(mode==="replace"){CB.items=[];}
    (items||[]).forEach(function(x){
      /* Imports get the same identifier check as typed notes: a backup file must not
         smuggle MRNs, dates or account numbers into storage unchecked. */
      if(x&&typeof x==="object"&&(looksPHI(x.note)||looksPHI(Array.isArray(x.tags)?x.tags.join(" "):x.tags))){phi++;return;}
      var it=cleanItem(x);if(!it){skipped++;return;}var i=cbFind(it.code);
      if(i<0){if(CB.items.length<CB_MAX){CB.items.push(it);add++;}else skipped++;}
      else{var cur=CB.items[i];it.tags.forEach(function(t){if(cur.tags.indexOf(t)<0&&cur.tags.length<8)cur.tags.push(t);});if(!cur.note&&it.note)cur.note=it.note;upd++;}});
    cbSave();cbEmit();return {added:add,updated:upd,phiSkipped:phi,skipped:skipped,error:CBK.error()};
  },
  exportJSON:function(){cbLoad();return JSON.stringify({app:"stackpile-my-codebook",v:1,items:CB.items},null,1);},
  importJSON:function(text,mode){
    var o;try{o=JSON.parse(text);}catch(e){throw new Error("That file is not valid JSON.");}
    var arr=Array.isArray(o)?o:(o&&Array.isArray(o.items)?o.items:null);if(!arr)throw new Error("No code list found in that file.");
    return CBK.merge(arr,mode);
  },
  exportCSV:function(){cbLoad();var rows=[["code","system","tags","note"]];CB.items.forEach(function(it){rows.push([it.code,it.sys,it.tags.join(";"),it.note]);});return toCSV(rows);},
  importCSV:function(text,mode){
    var t=parseCSV(text);if(!t.length)throw new Error("The CSV is empty.");
    var h=t[0].map(function(x){return String(x).trim().toLowerCase();}),ci=h.indexOf("code");if(ci<0){ci=0;}else t=t.slice(1);
    var si=h.indexOf("system"),ti=h.indexOf("tags"),ni=h.indexOf("note");
    var items=t.map(function(r){return {code:unguard(String(r[ci]||"")),sys:si>=0?String(r[si]||"").toUpperCase():"",tags:ti>=0?unguard(String(r[ti]||"")):"",note:ni>=0?unguard(String(r[ni]||"")):""};});
    return CBK.merge(items,mode);
  }
};
if(HAS_DOC&&root.addEventListener)root.addEventListener("storage",function(e){if(e&&e.key===CB_KEY){CB.items=null;cbEmit();}});

/* ------------------------------------------------------------------ search over the bundled ICD-10-CM tabular */
function wordsOf(s){return String(s||"").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);}
function wpos(lc,w){var p=lc.indexOf(w);while(p>0&&/[a-z0-9]/.test(lc.charAt(p-1)))p=lc.indexOf(w,p+1);return p;}
function wordHits(I,words,prefix){
  var out=[],n=I.list.length,i,e,lc,sc,k,w,bp,sum=0;
  words.forEach(function(x){sum+=x.length;});
  for(i=0;i<n;i++){
    e=I.list[i];if(prefix&&e.c.indexOf(prefix)!==0)continue;
    lc=I.lc[i];sc=0;
    for(k=0;k<words.length;k++){
      w=words[k];if(lc.indexOf(w)<0){sc=-1;break;}
      bp=wpos(lc,w);
      if(bp===0)sc+=14;else if(bp>0){sc+=6;var nx=lc.charAt(bp+w.length);if(!nx||/[^a-z0-9]/.test(nx))sc+=3;}else sc+=2;
    }
    if(sc<0)continue;
    sc+=(e.b?8:0)+Math.min(1,sum/lc.length)*10+(prefix?100:0);
    out.push({e:e,s:sc});
  }
  out.sort(function(a,b){return (b.s-a.s)||(a.e.i-b.e.i);});
  return out.map(function(x){return x.e;});
}
var SEARCH_MAX_WORDS=8;
function searchCM(q){
  var I=cmIdx();q=String(q||"").trim();
  if(!q)return {mode:"none",label:"",list:[]};
  var compact=q.replace(/[\s.\-]/g,"").toUpperCase(),tokens=q.split(/\s+/).filter(Boolean),res;
  if(/^[A-Z][0-9][0-9A-Z]{0,6}$/.test(compact)&&!/[^A-Za-z0-9.\s\-]/.test(q)){
    res=I.list.filter(function(e){return e.c.indexOf(compact)===0;});
    var ex=I.map[compact];
    if(ex&&res[0]!==ex)res=[ex].concat(res.filter(function(e){return e!==ex;}));
    if(res.length)return {mode:"code",label:"Codes starting with "+dot(compact)+" ("+res.length+")",list:res};
  }
  /* Cap the words actually searched: a pasted paragraph must not freeze the tab
     scanning every description once per word. Extra words are named, not silent. */
  function capWords(words){
    var seen=Object.create(null),out=[];
    words.forEach(function(w){if(!seen[w]){seen[w]=1;out.push(w);}});
    return {words:out.slice(0,SEARCH_MAX_WORDS),dropped:Math.max(0,out.length-SEARCH_MAX_WORDS)};
  }
  var t0=(tokens[0]||"").replace(/\./g,"").toUpperCase();
  if(tokens.length>1&&/^[A-Z][0-9][0-9A-Z]{0,6}$/.test(t0)){
    var cw=capWords(wordsOf(tokens.slice(1).join(" ")));
    if(cw.words.length){res=wordHits(I,cw.words,t0);if(res.length)return {mode:"hybrid",label:"Codes starting with "+dot(t0)+" that also contain: "+cw.words.join(", ")+" ("+res.length+")"+(cw.dropped?". Only the first "+SEARCH_MAX_WORDS+" search words were used ("+cw.dropped+" ignored): shorten the search to narrow it.":""),list:res,truncatedWords:cw.dropped};}
  }
  var cw2=capWords(wordsOf(q));
  if(!cw2.words.length)return {mode:"none",label:"",list:[]};
  res=wordHits(I,cw2.words,"");
  return {mode:"words",label:"Descriptions containing all of: "+cw2.words.join(", ")+" ("+res.length+"), billable codes first, then by word position and description length, not by how common a code is"+(cw2.dropped?". Only the first "+SEARCH_MAX_WORDS+" search words were used ("+cw2.dropped+" ignored): shorten the search to narrow it.":""),list:res,truncatedWords:cw2.dropped};
}
M.searchCM=searchCM;

/* ------------------------------------------------------------------ styles */
function css(){
  if(!HAS_DOC||$("mbk-css"))return;
  var c=[
   ".mbk-root{display:flex;flex-direction:column;gap:10px;color:var(--ink,#26190e);font-family:'Nunito',Inter,sans-serif}.mbk-root *{box-sizing:border-box}",
   ".mbk-warn{border:2px solid #b45309;background:#fef3c7;color:#451a03;border-radius:10px;padding:8px 12px;font-size:.85rem;line-height:1.45}",
   ".mbk-ok{border:2px solid #0f766e;background:#ccfbf1;color:#042f2e;border-radius:10px;padding:8px 12px;font-size:.85rem;line-height:1.45}",
   ".mbk-small{font-size:.78rem;color:var(--ink-2,#6b5b48);line-height:1.45}",
   ".mbk-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
   ".mbk-card{border:var(--border,2px solid #26190e);border-radius:12px;background:var(--panel,#fff);padding:10px 12px;box-shadow:3px 3px 0 var(--ink,#26190e)}",
   ".mbk-card h4{margin:0 0 6px;font-size:.95rem}",
   ".mbk-root input[type=text],.mbk-root input[type=search],.mbk-root input[type=number],.mbk-root select,.mbk-root textarea{font:inherit;font-size:.88rem;padding:6px 9px;border:2px solid var(--ink,#26190e);border-radius:9px;background:#fff;color:#26190e;max-width:100%}",
   "html[data-theme=dark] .mbk-root input,html[data-theme=dark] .mbk-root select,html[data-theme=dark] .mbk-root textarea{background:var(--panel);color:var(--ink)}",
   ".mbk-btn{font:inherit;font-size:.8rem;font-weight:800;padding:5px 10px;border:2px solid var(--ink,#26190e);border-radius:9px;background:#fff;color:#26190e;cursor:pointer;line-height:1.1}",
   ".mbk-btn:hover{background:#fde68a}.mbk-btn:focus-visible,.mbk-root :focus-visible{outline:3px solid #0d9488;outline-offset:1px}",
   ".mbk-btn.pri{background:var(--pink,#ffd1e0)}.mbk-btn.on{background:#fde68a}.mbk-btn[disabled]{opacity:.45;cursor:not-allowed}",
   "html[data-theme=dark] .mbk-btn{background:var(--panel);color:var(--ink)}html[data-theme=dark] .mbk-btn:hover{background:#3b3320}",
   ".mbk-search{flex:1 1 260px;display:flex;gap:6px}.mbk-search input{flex:1;min-width:0;font-size:1rem!important}",
   ".mbk-strip{position:sticky;top:0;z-index:12;background:var(--panel,#fff);border:var(--border,2px solid #26190e);border-radius:10px;padding:6px 8px;display:flex;flex-direction:column;gap:4px}",
   ".mbk-ixrow{display:flex;flex-wrap:wrap;gap:3px}.mbk-ix{font:inherit;font-size:.78rem;font-weight:800;min-width:30px;padding:3px 6px;border:1.5px solid var(--ink,#26190e);border-radius:7px;background:transparent;color:inherit;cursor:pointer}",
   ".mbk-ix:hover{background:#fde68a;color:#26190e}.mbk-ix.on{background:var(--ink,#26190e);color:var(--panel,#fff)}",
   ".mbk-crumbs{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:.82rem;font-weight:700}.mbk-crumbs button{font:inherit;font-weight:800;background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;padding:2px 3px}.mbk-crumbs .sep{opacity:.5}",
   ".mbk-book{position:relative}",
   ".mbk-page{background:#fffdf7;color:#26190e;border:2px solid var(--ink,#26190e);border-radius:6px 16px 16px 6px;box-shadow:inset 18px 0 16px -16px rgba(60,40,10,.45),4px 4px 0 var(--ink,#26190e);padding:14px 16px 18px 26px;min-height:300px;font-family:Georgia,'Times New Roman',serif}",
   "html[data-theme=dark] .mbk-page{background:#1f1a12;color:#f5ecdc}",
   ".mbk-page h3{margin:0 0 4px;font-size:1.25rem;font-family:Georgia,serif}.mbk-page .sub{font-size:.82rem;opacity:.75;margin-bottom:8px;font-family:'Nunito',sans-serif}",
   ".mbk-nav{display:flex;justify-content:space-between;gap:8px;margin:8px 0}.mbk-nav .mbk-btn{max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
   ".mbk-row{display:flex;align-items:baseline;gap:8px;padding:5px 6px 5px calc(6px + var(--d,0)*18px);border-bottom:1px dotted rgba(120,100,70,.45);cursor:default}",
   ".mbk-row[data-act=tog]{cursor:pointer}.mbk-row:hover{background:rgba(253,230,138,.35)}.mbk-row.focus{background:#fde68a;outline:2px solid #d97706;color:#26190e}",
   ".mbk-row.hdr .mbk-desc{font-weight:700}.mbk-tw{width:18px;flex:none;text-align:center;font:inherit;background:none;border:0;color:inherit;padding:0;cursor:pointer}",
   ".mbk-code{font-family:Consolas,'Courier New',monospace;font-weight:800;font-size:.95rem;min-width:4.6em;flex:none}",
   ".mbk-desc{flex:1 1 auto;min-width:0;line-height:1.35}",
   ".mbk-tags{display:flex;gap:4px;flex:none;font-family:'Nunito',sans-serif;font-size:.68rem;font-weight:800;align-items:center}",
   ".mbk-bd{padding:1px 6px;border-radius:99px;border:1.5px solid currentColor}.mbk-bd.b{color:#15803d}.mbk-bd.h{color:#b45309}.mbk-bd.s{color:#1d4ed8}.mbk-bd.n{opacity:.7}",
   "html[data-theme=dark] .mbk-bd.b{color:#4ade80}html[data-theme=dark] .mbk-bd.h{color:#fbbf24}html[data-theme=dark] .mbk-bd.s{color:#93c5fd}",
   ".mbk-act{display:flex;gap:4px;flex:none}.mbk-act button{font:inherit;font-family:'Nunito',sans-serif;font-size:.72rem;font-weight:800;padding:2px 7px;border:1.5px solid currentColor;border-radius:7px;background:transparent;color:inherit;cursor:pointer}",
   ".mbk-act button:hover{background:#fde68a;color:#26190e}.mbk-act .star{font-size:.95rem;line-height:1;padding:1px 6px}.mbk-act .star.on{color:#d97706}",
   ".mbk-list{display:flex;flex-direction:column}",
   ".mbk-ch{display:flex;gap:10px;align-items:baseline;padding:8px 6px;border-bottom:1px dotted rgba(120,100,70,.5);cursor:pointer;font-family:Georgia,serif}.mbk-ch:hover{background:rgba(253,230,138,.35)}.mbk-ch b{font-family:Consolas,monospace;min-width:6.5em}.mbk-ch span.n{margin-left:auto;font-size:.75rem;opacity:.7;font-family:'Nunito',sans-serif}",
   ".mbk-sheets summary{cursor:pointer;font-weight:800}.mbk-drop{border:3px dashed var(--ink,#26190e);border-radius:12px;padding:10px;text-align:center;font-size:.85rem;margin:6px 0}",
   ".mbk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin:6px 0}.mbk-grid label{display:flex;flex-direction:column;gap:3px;font-size:.78rem;font-weight:800}",
   ".mbk-chip{display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border:1.5px solid var(--ink,#26190e);border-radius:99px;font-size:.74rem;font-weight:800;margin:0 4px 2px 0;background:transparent;color:inherit;cursor:pointer;font-family:inherit}.mbk-chip.on{background:#fde68a;color:#26190e}",
   ".mbk-item{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;padding:8px 6px;border-bottom:1px dotted rgba(120,100,70,.5)}.mbk-item .top{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.mbk-item .ctl{display:flex;gap:4px;flex-wrap:wrap;align-items:center}",
   ".mbk-item input.nt{width:100%}.mbk-msg{font-size:.85rem;font-weight:700}.mbk-msg.err{color:#b3261e}.mbk-msg.ok{color:#15803d}",
   ".mbk-table{width:100%;border-collapse:collapse;font-size:.85rem}.mbk-table th,.mbk-table td{border-bottom:1px solid rgba(120,100,70,.4);padding:5px 6px;text-align:left;vertical-align:top}",
   ".mbk-pre{white-space:pre-wrap;font-size:.8rem;border:2px solid var(--ink,#26190e);border-radius:9px;padding:6px 8px;background:rgba(255,255,255,.5)}",
   "@media(max-width:640px){.mbk-row{flex-wrap:wrap}.mbk-desc{flex-basis:calc(100% - 7em)}.mbk-act{margin-left:auto}.mbk-page{padding:10px 8px 14px 16px}.mbk-item{grid-template-columns:1fr}}",
   "@media print{.mbk-strip,.mbk-bar,.mbk-act,.mbk-nav{display:none!important}}"
  ].join("\n");
  var st=document.createElement("style");st.id="mbk-css";st.textContent=c;document.head.appendChild(st);
}
function copyText(text){
  try{if(root.navigator&&root.navigator.clipboard&&root.navigator.clipboard.writeText){root.navigator.clipboard.writeText(text).catch(function(){});return true;}}catch(e){}
  try{var t=document.createElement("textarea");t.value=text;t.style.cssText="position:fixed;left:-9999px";document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();return true;}catch(e){return false;}
}
M.copyText=copyText;

/* ------------------------------------------------------------------ shared "my code sheets" panel (CPT, payer, CDM) */
function sheetPanel(host){
  var P=document.createElement("details");P.className="mbk-card mbk-sheets";
  P.innerHTML='<summary>My code sheets: load my own CPT file, payer sheet or CDM <span class="mbk-small" data-r="cnt"></span></summary>'+
   '<p class="mbk-small">CPT descriptions are copyrighted by the AMA, so Stackpile does not include them. Drop your own licensed CPT file (CSV or XLSX with a code column and a description column) and the descriptions will show beside CPT codes in these tools. The same loader takes a payer fee or edit sheet or a charge description master (CDM). Nothing is uploaded. By default the sheet lives in this tab only and is gone when you close it.</p>'+
   '<div class="mbk-drop" data-r="drop">Drop a CSV or XLSX here, or <label style="text-decoration:underline;cursor:pointer">choose a file<input type="file" data-r="file" accept=".csv,.tsv,.txt,.xlsx,.xls" style="display:none"></label></div>'+
   '<div data-r="map" hidden><div class="mbk-grid">'+
   '<label>Sheet type<select data-r="kind"><option value="CPT">My licensed CPT file</option><option value="OTHER">Payer or CDM code sheet</option></select></label>'+
   '<label>Name for this sheet<input type="text" data-r="label" maxlength="40" value="My CPT file"></label>'+
   '<label>Code column<select data-r="cc"></select></label><label>Description column<select data-r="dc"></select></label></div>'+
   '<label class="mbk-small"><input type="checkbox" data-r="hdr" checked> First row is a header</label>'+
   '<div class="mbk-pre" data-r="prev"></div><div class="mbk-bar" style="margin-top:6px"><button type="button" class="mbk-btn pri" data-r="use">Use this sheet</button><button type="button" class="mbk-btn" data-r="cancel">Cancel</button></div></div>'+
   '<div data-r="loaded" class="mbk-small" style="margin:6px 0"></div>'+
   '<label class="mbk-small"><input type="checkbox" data-r="rem"> Remember my sheets on this device (browser storage on my computer only)</label>'+
   '<div class="mbk-small">Only tick this if your licence allows a local copy. It is your licensed copy and stays on your device: it is never uploaded, and you can forget it at any time here.</div>'+
   '<div class="mbk-msg" data-r="msg" role="status"></div>';
  host.appendChild(P);
  function q(k){return P.querySelector('[data-r="'+k+'"]');}
  var probe=null,fname="";
  function msg(t,err){var m=q("msg");m.textContent=t||"";m.className="mbk-msg"+(err?" err":t?" ok":"");}
  function paintLoaded(){
    var s=UC.sheets();q("cnt").textContent=s.length?"("+s.map(function(x){return x.label;}).join(", ")+")":"";
    q("loaded").innerHTML=s.length?s.map(function(x,i){return esc(x.label)+": "+x.count.toLocaleString()+" codes ("+(x.kind==="CPT"?"CPT":"other")+") <button type=\"button\" class=\"mbk-btn\" data-rm=\""+i+"\">Remove</button>";}).join("<br>"):"No sheet loaded.";
    q("rem").checked=UC.isRemembered();
  }
  function paintMap(){
    var cols=probe.cols,opts="";for(var i=0;i<cols;i++)opts+='<option value="'+i+'">'+esc("Column "+(i+1)+(probe.head[i]!=null&&q("hdr").checked?": "+String(probe.head[i]).slice(0,24):""))+'</option>';
    q("cc").innerHTML=opts;q("dc").innerHTML=opts;q("cc").value=String(probe.codeCol);q("dc").value=String(probe.descCol);q("hdr").checked=probe.hasHeader;
    paintPrev();
  }
  function paintPrev(){
    var rows=UC.rows(probe,+q("cc").value,+q("dc").value,q("hdr").checked);
    q("prev").textContent=rows.length?"Found "+rows.length.toLocaleString()+" codes. First rows:\n"+rows.slice(0,4).map(function(r){return r[0]+"  "+r[1].slice(0,70);}).join("\n"):"No usable code rows with these columns. Change the code column.";
  }
  dropzone(q("drop"),q("file"),function(fl){
    var f=fl[0];fname=f.name||"sheet";msg("Reading "+fname+"...");
    readTableFile(f).then(function(text){probe=UC.probe(text);if(!probe.table.length)throw new Error("That file is empty.");q("label").value=/cpt/i.test(fname)?"My CPT file":fname.replace(/\.[^.]+$/,"").slice(0,40);q("kind").value=/cpt/i.test(fname)?"CPT":"OTHER";q("map").hidden=false;paintMap();msg("");}).catch(function(e){msg(e.message||String(e),true);});
  });
  ["cc","dc","hdr"].forEach(function(k){q(k).addEventListener("change",function(){if(probe)paintPrev();});});
  q("kind").addEventListener("change",function(){q("label").value=q("kind").value==="CPT"?"My CPT file":"My code sheet";});
  q("cancel").addEventListener("click",function(){q("map").hidden=true;probe=null;});
  q("use").addEventListener("click",function(){
    if(!probe)return;var rows=UC.rows(probe,+q("cc").value,+q("dc").value,q("hdr").checked);
    if(!rows.length){msg("No usable code rows with these columns.",true);return;}
    var n=UC.add((q("label").value||"My code sheet").trim().slice(0,40),q("kind").value,rows);
    q("map").hidden=true;probe=null;msg("Loaded "+n.toLocaleString()+" codes into this tab's memory.");
    if(q("rem").checked)UC.remember(true).then(function(){msg("Loaded "+n.toLocaleString()+" codes and saved a copy on this device only.");},function(e){msg(e.message,true);});
  });
  q("loaded").addEventListener("click",function(e){var b=e.target.closest("[data-rm]");if(!b)return;var s=UC.sheets()[+b.getAttribute("data-rm")];if(s){UC.remove(s.label);msg("Removed "+s.label+".");}});
  q("rem").addEventListener("change",function(){
    var on=q("rem").checked;
    UC.remember(on).then(function(){msg(on?"Saved on this device only. Untick to forget it.":"Forgotten. The saved copy was deleted from this browser.");},function(e){msg(e.message,true);q("rem").checked=false;});
  });
  var unsub=UC.onchange(function(){if(!P.isConnected){unsub();return;}paintLoaded();});
  UC.loadSaved().then(function(ok){if(ok)paintLoaded();});
  paintLoaded();
  return P;
}
M.sheetPanel=sheetPanel;

/* ================================================================== 1. ICD-10-CM BOOKLET */
function mountBooklet(el){
  css();
  el.className="mbk-root of-root";el.removeAttribute("data-office");
  var S={view:{t:"root",k:""},focus:"",open:Object.create(null),q:"",res:null,lastRes:null,shown:200,copyDot:true,user:[]};
  el.innerHTML='<div class="mbk-warn" role="note">Reference only. Not coding advice for a specific patient. Billable does not mean correct: check the documentation, the Includes and Excludes notes and the Official Guidelines. Codes and search words only, no patient information.</div>'+
   '<div class="mbk-bar"><div class="mbk-search"><input type="search" data-r="q" placeholder="Type a code or words: E11, E11.6, e119, E11 .65, chronic kidney" aria-label="Search the booklet" autocomplete="off"><button type="button" class="mbk-btn" data-act="clearq">Clear</button></div>'+
   '<label class="mbk-small">Copy as <select data-r="fmt"><option value="dot">E11.9 (with dot)</option><option value="nodot">E119 (no dot)</option></select></label>'+
   '<span class="mbk-small" data-r="pins"></span><button type="button" class="mbk-btn" data-act="back" data-r="backbtn" hidden>Back to results</button></div>'+
   '<div class="mbk-small">Keys: / search, Left and Right arrow turn the page, Esc goes up one level.</div>'+
   '<div class="mbk-strip" data-r="strip"></div><div class="mbk-crumbs" data-r="crumbs"></div>'+
   '<div class="mbk-book"><div class="mbk-page" data-r="page" aria-live="polite"><p>Loading the ICD-10-CM tabular...</p></div></div>'+
   '<div data-r="sheets"></div>';
  function r(k){return el.querySelector('[data-r="'+k+'"]');}
  var ready=false,pageEl=r("page"),inp=r("q");
  sheetPanel(r("sheets"));

  function chapOf(n){return cmIdx().chapters.filter(function(c){return c.n===n;})[0];}
  function activeKeys(){
    var v=S.view,I=cmIdx(),L="",R="",C="";
    if(v.t==="letter")L=v.k;else if(v.t==="range"){R=v.k;L=R[0];}else if(v.t==="cat"){C=v.k;L=C[0];R=C.slice(0,2);}
    return {L:L,R:R,C:C};
  }
  function strip(){
    var I=cmIdx(),a=activeKeys(),h='<div class="mbk-ixrow" role="group" aria-label="First letter">';
    h+='<button type="button" class="mbk-ix'+(S.view.t==="root"?" on":"")+'" data-act="go" data-v="root">Contents</button>';
    I.letters.forEach(function(l){h+='<button type="button" class="mbk-ix'+(a.L===l?" on":"")+'" data-act="go" data-v="letter:'+l+'">'+l+'</button>';});
    h+='</div>';
    if(a.L){h+='<div class="mbk-ixrow" aria-label="Two character prefixes">';I.ranges.filter(function(x){return x.k[0]===a.L;}).forEach(function(x){h+='<button type="button" class="mbk-ix'+(a.R===x.k?" on":"")+'" data-act="go" data-v="range:'+x.k+'">'+x.k+'</button>';});h+='</div>';}
    if(a.R&&I.rangeById[a.R]){h+='<div class="mbk-ixrow" aria-label="Three character categories">';I.rangeById[a.R].cats.forEach(function(c){h+='<button type="button" class="mbk-ix'+(a.C===c?" on":"")+'" data-act="go" data-v="cat:'+c+'">'+c+'</button>';});h+='</div>';}
    r("strip").innerHTML=h;
  }
  function crumb(label,v){return v?'<button type="button" data-act="go" data-v="'+v+'">'+esc(label)+'</button>':'<span>'+esc(label)+'</span>';}
  function crumbs(){
    var I=cmIdx(),v=S.view,parts=[crumb("Book","root")];
    if(v.t==="chap"){var c=chapOf(+v.k);parts.push(crumb("Chapter "+v.k+": "+(c?c.title:""),null));}
    else if(v.t==="letter")parts.push(crumb("Letter "+v.k,null));
    else if(v.t==="range"||v.t==="cat"){
      var rk=v.t==="range"?v.k:v.k.slice(0,2),rg=I.rangeById[rk],ch=rg&&rg.ch?chapOf(rg.ch):null;
      if(ch)parts.push(crumb("Chapter "+ch.n,"chap:"+ch.n));
      if(rg)parts.push(v.t==="range"?crumb(rg.lo+" to "+rg.hi,null):crumb(rg.lo+" to "+rg.hi,"range:"+rk));
      if(v.t==="cat"){
        var f=S.focus&&S.focus.indexOf(v.k)===0?S.focus:v.k,pth=pathTo(f);
        pth.forEach(function(c2,ix){parts.push(ix===pth.length-1?crumb(dot(c2),null):'<button type="button" data-act="focus" data-c="'+c2+'">'+dot(c2)+'</button>');});
      }
    }
    r("crumbs").innerHTML=parts.join('<span class="sep">&rsaquo;</span>');
  }
  function badge(e){return e.b?'<span class="mbk-bd b" title="Billable, valid for claims when documented">Billable</span>':'<span class="mbk-bd h" title="Category or subcategory header, not billable by itself">Header</span>';}
  function row(e,depth,o){
    o=o||{};var kids=childrenOf(e.c),pin=CBK.has(e.c),tw=kids.length?'<button type="button" class="mbk-tw" data-act="tog" data-c="'+e.c+'" aria-expanded="'+(S.open[e.c]?"true":"false")+'" aria-label="Show or hide codes under '+dot(e.c)+'">'+(S.open[e.c]?"&#9662;":"&#9656;")+'</button>':'<span class="mbk-tw"></span>';
    var tg=badge(e);if(!e.b&&needs7(e.c))tg+='<span class="mbk-bd s" title="Every billable code under here needs a 7th character">7th</span>';if(kids.length)tg+='<span class="mbk-bd n">'+kids.length+'</span>';
    return '<div class="mbk-row '+(e.b?"bill":"hdr")+(S.focus===e.c?" focus":"")+'" style="--d:'+depth+'" data-c="'+e.c+'"'+(kids.length?' data-act="tog"':'')+'>'+tw+
     '<span class="mbk-code">'+dot(e.c)+'</span><span class="mbk-desc">'+esc(e.d)+'</span><span class="mbk-tags">'+tg+'</span><span class="mbk-act">'+
     '<button type="button" class="star'+(pin?" on":"")+'" data-act="pin" data-c="'+e.c+'" data-sys="CM" aria-pressed="'+(pin?"true":"false")+'" title="Pin to my code book">'+(pin?"&#9733;":"&#9734;")+'</button>'+
     '<button type="button" data-act="copy" data-c="'+e.c+'" data-sys="CM" title="Copy this code">Copy</button>'+
     (o.page?'<button type="button" data-act="go" data-v="cat:'+e.c+'" title="Open this category as a page">Page</button>':'')+'</span></div>';
  }
  function tree(code,depth,out){
    var I=cmIdx(),e=I.map[code];out.push(row(e,depth,{page:false}));
    if(S.open[code])childrenOf(code).forEach(function(k){tree(k,depth+1,out);});
  }
  function seqFor(){
    var I=cmIdx(),t=S.view.t;
    if(t==="chap")return I.chapters.map(function(c){return "chap:"+c.n;});
    if(t==="letter")return I.letters.map(function(l){return "letter:"+l;});
    if(t==="range")return I.ranges.map(function(x){return "range:"+x.k;});
    if(t==="cat")return I.cats.map(function(c){return "cat:"+c;});
    return [];
  }
  function neighbor(d){
    var s=seqFor(),cur=S.view.t+":"+S.view.k,i=s.indexOf(cur);if(i<0)return null;var j=i+d;return j>=0&&j<s.length?s[j]:null;
  }
  function vlabel(v){
    var I=cmIdx(),p=v.split(":"),t=p[0],k=p[1];
    if(t==="cat"){var e=I.map[k];return dot(k)+" "+(e?e.d:"");}
    if(t==="range"){var g=I.rangeById[k];return g?g.lo+" to "+g.hi:k;}
    if(t==="chap"){var c=chapOf(+k);return "Chapter "+k+(c?": "+c.title:"");}
    return "Letter "+k;
  }
  function navBar(){
    var p=neighbor(-1),n=neighbor(1);if(!p&&!n&&S.view.t==="root")return "";
    return '<div class="mbk-nav"><button type="button" class="mbk-btn" data-act="go" data-v="'+(p||"")+'"'+(p?' title="'+esc(vlabel(p))+'"':' disabled')+'>&#9664; '+(p?esc(vlabel(p)):"Start")+'</button>'+
     '<button type="button" class="mbk-btn" data-act="go" data-v="'+(n||"")+'"'+(n?' title="'+esc(vlabel(n))+'"':' disabled')+'>'+(n?esc(vlabel(n)):"End")+' &#9654;</button></div>';
  }
  function rangeRow(g){return '<div class="mbk-ch" data-act="go" data-v="range:'+g.k+'"><b>'+g.lo+(g.hi!==g.lo?" to "+g.hi:"")+'</b><span>'+g.cats.length+' categories, starting with '+esc(cmIdx().map[g.lo].d)+'</span><span class="n">open &#9654;</span></div>';}
  function renderBook(){
    var I=cmIdx(),v=S.view,h="";
    if(v.t==="root"){
      h='<h3>ICD-10-CM contents</h3><div class="sub">'+esc(root.MED_CM_STAMP?String(root.MED_CM_STAMP).replace(/\s[\u2013\u2014]\s/g," to "):"ICD-10-CM FY2027")+'</div><div class="mbk-list">';
      I.chapters.forEach(function(c){if(!c.cats.length)return;h+='<div class="mbk-ch" data-act="go" data-v="chap:'+c.n+'"><b>Ch. '+c.n+'</b><span>'+esc(c.title)+'</span><span class="n">'+c.lo+' to '+c.hi+', '+c.cats.length+' categories</span></div>';});
      h+='</div><p class="mbk-small">The bundled file lists chapters, categories and codes with a billable flag. Official block titles and the Includes, Excludes1, Excludes2, Code first and Use additional code notes are not in it, so they are not shown: check them in your encoder or the official tabular.</p>';
    }else if(v.t==="chap"){
      var c=chapOf(+v.k);h='<h3>Chapter '+v.k+'</h3><div class="sub">'+esc(c.title)+' ('+c.lo+' to '+c.hi+')</div>'+navBar()+'<div class="mbk-list">'+c.ranges.map(rangeRow).join("")+'</div>';
    }else if(v.t==="letter"){
      h='<h3>Letter '+v.k+'</h3><div class="sub">Two character prefixes starting with '+v.k+'</div>'+navBar()+'<div class="mbk-list">'+I.ranges.filter(function(g){return g.k[0]===v.k;}).map(rangeRow).join("")+'</div>';
    }else if(v.t==="range"){
      var g=I.rangeById[v.k];h='<h3>'+g.lo+' to '+g.hi+'</h3><div class="sub">'+g.cats.length+' categories. Click a header to open the codes under it, or Page to turn to it.</div>'+navBar()+'<div class="mbk-list">';
      var out=[];g.cats.forEach(function(cc){var e=I.map[cc];out.push(row(e,0,{page:true}));if(S.open[cc])childrenOf(cc).forEach(function(k){tree(k,1,out);});});
      h+=out.join("")+'</div>'+navBar();
    }else if(v.t==="cat"){
      var e2=I.map[v.k],kids=childrenOf(v.k),total=descendants(v.k).length;
      h='<h3>'+dot(v.k)+'</h3><div class="sub">'+esc(e2.d)+'</div>'+navBar();
      if(kids.length){
        h+='<div class="mbk-bar" style="margin-bottom:6px"><button type="button" class="mbk-btn" data-act="expall">Expand all ('+total+')</button><button type="button" class="mbk-btn" data-act="colall">Collapse all</button></div>';
        var o2=[];tree(v.k,0,o2);h+='<div class="mbk-list">'+o2.join("")+'</div>';
      }else{h+='<div class="mbk-list">'+row(e2,0)+'</div><p class="mbk-small">This category is itself a billable code with nothing more specific under it.</p>';}
      h+=navBar();
    }
    pageEl.innerHTML=h;
  }
  function userRows(list){
    return list.map(function(u){var pin=CBK.has(u.code);return '<div class="mbk-row bill" style="--d:0" data-c="'+u.code+'"><span class="mbk-tw"></span><span class="mbk-code">'+esc(u.code)+'</span><span class="mbk-desc">'+esc(u.desc||"(no description in your sheet)")+'</span><span class="mbk-tags"><span class="mbk-bd s">'+(u.sys==="CPT"?"CPT":"My sheet")+'</span></span><span class="mbk-act"><button type="button" class="star'+(pin?" on":"")+'" data-act="pin" data-c="'+u.code+'" data-sys="'+u.sys+'" aria-pressed="'+(pin?"true":"false")+'">'+(pin?"&#9733;":"&#9734;")+'</button><button type="button" data-act="copy" data-c="'+u.code+'" data-sys="'+u.sys+'">Copy</button></span></div>';}).join("");
  }
  function renderResults(){
    var res=S.res,list=res.list,h='<h3>Search</h3><div class="sub">'+esc(res.label||"")+'</div>';
    if(!list.length&&!S.user.length)h+='<p>No match. Try fewer words, or a code fragment such as E11 or I10.</p>';
    else{
      h+='<div class="mbk-list">'+list.slice(0,S.shown).map(function(e){
        var pin=CBK.has(e.c),par=e.p?'<span class="mbk-bd n" title="Parent code">in '+dot(e.p)+'</span>':'';
        return '<div class="mbk-row '+(e.b?"bill":"hdr")+'" style="--d:0" data-c="'+e.c+'" data-act="open"><span class="mbk-tw"></span><span class="mbk-code">'+dot(e.c)+'</span><span class="mbk-desc">'+esc(e.d)+'</span><span class="mbk-tags">'+badge(e)+par+'</span><span class="mbk-act"><button type="button" class="star'+(pin?" on":"")+'" data-act="pin" data-c="'+e.c+'" data-sys="CM" aria-pressed="'+(pin?"true":"false")+'">'+(pin?"&#9733;":"&#9734;")+'</button><button type="button" data-act="copy" data-c="'+e.c+'" data-sys="CM">Copy</button><button type="button" data-act="open" data-c="'+e.c+'">Open in book</button></span></div>';
      }).join("")+'</div>';
      if(list.length>S.shown)h+='<div class="mbk-bar" style="margin-top:8px"><button type="button" class="mbk-btn" data-act="more">Show 200 more ('+(list.length-S.shown)+' left)</button></div>';
      if(S.user.length)h+='<h3 style="margin-top:14px">From my loaded sheets</h3><div class="mbk-list">'+userRows(S.user)+'</div>';
    }
    pageEl.innerHTML=h;
  }
  function paintPins(){r("pins").textContent=CBK.count()?CBK.count()+" pinned in My code book":"";}
  function render(){
    if(!ready)return;
    strip();crumbs();
    if(S.res)renderResults();else renderBook();
    r("backbtn").hidden=!(S.lastRes&&!S.res);paintPins();
    var f=pageEl.querySelector(".mbk-row.focus");if(f&&f.scrollIntoView)try{f.scrollIntoView({block:"center"});}catch(e){}
  }
  function autoOpen(cat){
    var ds=descendants(cat);S.open[cat]=1;
    if(ds.length<=200)ds.forEach(function(k){if(childrenOf(k).length)S.open[k]=1;});
  }
  function go(v,focus){
    var I=cmIdx(),p=String(v).split(":"),t=p[0],k=p.slice(1).join(":");
    if(t==="root"||v==="root"){S.view={t:"root",k:""};}
    else if(t==="code"){
      k=norm(k);var e=I.map[k];if(!e){note("That code is not in the bundled ICD-10-CM file.");return;}
      var cat=k.slice(0,3);S.view={t:"cat",k:cat};S.open={};autoOpen(cat);pathTo(k).forEach(function(c){S.open[c]=1;});S.open[k]=1;S.focus=k;
      S.lastRes=S.res||S.lastRes;S.res=null;render();return;
    }
    else if(t==="cat"){if(!I.map[k])return;var same=S.view.t==="cat"&&S.view.k===k;S.view={t:"cat",k:k};if(!same){S.open={};autoOpen(k);}}
    else if(t==="range"){if(!I.rangeById[k])return;S.view={t:"range",k:k};}
    else if(t==="chap"){S.view={t:"chap",k:String(k)};}
    else if(t==="letter"){S.view={t:"letter",k:k};}
    else return;
    S.focus=focus||"";S.lastRes=S.res||S.lastRes;S.res=null;
    render();if(root.scrollTo&&!focus)try{root.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+(root.pageYOffset||0)-8));}catch(e){}
  }
  function up(){
    var v=S.view,I=cmIdx();
    if(S.res){S.res=null;render();return;}
    if(v.t==="cat")go("range:"+v.k.slice(0,2));
    else if(v.t==="range"){var g=I.rangeById[v.k];go(g&&g.ch?"chap:"+g.ch:"root");}
    else if(v.t!=="root")go("root");
  }
  function doSearch(){
    var q=inp.value;S.q=q;
    if(!q.trim()){S.res=null;S.user=[];render();return;}
    S.res=searchCM(q);S.shown=200;S.user=UC.count()?UC.search(q,60):[];render();
  }
  var tm=null;inp.addEventListener("input",function(){clearTimeout(tm);tm=setTimeout(doSearch,110);});
  inp.addEventListener("keydown",function(e){if(e.key==="Enter"){clearTimeout(tm);doSearch();}if(e.key==="Escape"){inp.value="";doSearch();inp.blur();}});
  r("fmt").addEventListener("change",function(){S.copyDot=r("fmt").value==="dot";});
  el.addEventListener("click",function(ev){
    var b=ev.target.closest("[data-act]");if(!b||!el.contains(b))return;
    var act=b.getAttribute("data-act"),c=b.getAttribute("data-c")||(b.closest("[data-c]")&&b.closest("[data-c]").getAttribute("data-c"));
    if(act==="go"){var v=b.getAttribute("data-v");if(v)go(v);}
    else if(act==="tog"){S.open[c]=!S.open[c];if(!S.open[c])delete S.open[c];var y=root.pageYOffset;render();if(root.scrollTo)try{root.scrollTo(0,y);}catch(e){}}
    else if(act==="pin"){if(CBK.has(c))CBK.remove(c);else CBK.add(c,{sys:b.getAttribute("data-sys")||"CM"});ev.stopPropagation();}
    else if(act==="copy"){var sys=b.getAttribute("data-sys")||"CM";var t=(S.copyDot&&sys==="CM")?dot(c):c;copyText(t);note("Copied "+t);ev.stopPropagation();}
    else if(act==="open"){go("code:"+c);}
    else if(act==="focus"){S.focus=c;pathTo(c).forEach(function(x){S.open[x]=1;});render();}
    else if(act==="expall"){descendants(S.view.k,600).forEach(function(k){if(childrenOf(k).length)S.open[k]=1;});S.open[S.view.k]=1;render();}
    else if(act==="colall"){S.open={};S.open[S.view.k]=1;render();}
    else if(act==="more"){S.shown+=200;render();}
    else if(act==="clearq"){inp.value="";S.lastRes=null;doSearch();inp.focus();}
    else if(act==="back"){if(S.lastRes){S.res=S.lastRes;render();}}
  });
  function onKey(e){
    if(!el.isConnected){document.removeEventListener("keydown",onKey);return;}
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    var t=e.target,tag=t&&t.tagName,typing=tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||(t&&t.isContentEditable);
    if(typing)return;
    if(e.key==="/"){e.preventDefault();inp.focus();inp.select();}
    else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){if(S.res)return;var n=neighbor(e.key==="ArrowLeft"?-1:1);if(n){e.preventDefault();go(n);}}
    else if(e.key==="Escape"){up();}
  }
  document.addEventListener("keydown",onKey);
  var unsub=CBK.onchange(function(){
    if(!el.isConnected){unsub();return;}
    el.querySelectorAll('[data-act="pin"]').forEach(function(b){var on=CBK.has(b.getAttribute("data-c"));b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");b.innerHTML=on?"&#9733;":"&#9734;";});
    paintPins();
  });
  var unsub2=UC.onchange(function(){if(!el.isConnected){unsub2();return;}if(S.q&&S.res){S.user=UC.count()?UC.search(S.q,60):[];render();}});
  ensureCM().then(function(){cmIdx();ready=true;render();}).catch(function(e){pageEl.innerHTML='<p class="mbk-msg err">'+esc(e.message||String(e))+'</p>';});
  el.__booklet={state:S,go:go,search:doSearch,render:render,up:up,neighbor:neighbor,onKey:onKey};
}

/* ================================================================== 2. MY CODE BOOK */
function looksPHI(t){
  t=String(t||"");
  return /\b\d{3}-\d{2}-\d{4}\b/.test(t)||/\b\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}\b/.test(t)||/\b\d{4}-\d{2}-\d{2}\b/.test(t)||/\b\d{7,}\b/.test(t)||/\b\d{3}[-. )]+\d{3}[-. ]+\d{4}/.test(t)||/@[A-Za-z0-9-]+\./.test(t)||/\b(mrn|ssn|dob)\b/i.test(t);
}
M.looksPHI=looksPHI;
var PRESET_TAGS=["denials","query","favourite"];
function fmtCode(it,desc){return (it.sys==="CM"||(desc&&desc.sys==="CM"))?dot(it.code):it.code;}
function mountCodebook(el){
  css();
  el.className="mbk-root";
  el.innerHTML='<div class="mbk-warn" role="note"><b>Do not put patient identifiers in notes.</b> No names, MRNs, dates of birth, account numbers or anything that identifies a person. Notes are for your own reminders such as "check POA" or "query for specificity". The book is stored only in this browser on this device (nothing is uploaded) and holds only codes, tags and your notes.</div>'+
   '<div class="mbk-card"><h4>Add a code</h4><div class="mbk-bar"><input type="text" data-r="code" placeholder="E11.9, J3490, 99213, 0016070 or a payer code" maxlength="16" aria-label="Code to add" autocomplete="off"><select data-r="sys" aria-label="Code system"><option value="AUTO">Detect automatically</option><option value="CM">ICD-10-CM</option><option value="PCS">ICD-10-PCS</option><option value="HCPCS">HCPCS Level II</option><option value="CPT">CPT</option><option value="OTHER">Other (payer or CDM)</option></select><button type="button" class="mbk-btn pri" data-r="add">Add to my book</button></div><div class="mbk-small" data-r="prev" style="margin-top:4px"></div><div class="mbk-msg" data-r="addmsg"></div></div>'+
   '<div class="mbk-card"><div class="mbk-bar"><input type="search" data-r="filter" placeholder="Search within my book: code, word, tag or note" aria-label="Search my book" style="flex:1 1 220px"><span class="mbk-small" data-r="count"></span></div><div data-r="tagbar" style="margin-top:6px"></div></div>'+
   '<div class="mbk-card"><div data-r="list" class="mbk-list"></div></div>'+
   '<div class="mbk-card"><h4>Backup and restore</h4><div class="mbk-bar"><button type="button" class="mbk-btn" data-r="ej">Export JSON</button><button type="button" class="mbk-btn" data-r="ec">Export CSV</button>'+
   '<label class="mbk-small">Import<select data-r="mode"><option value="merge">merge into my book</option><option value="replace">replace my book</option></select></label><div class="mbk-drop" data-r="drop" style="margin:0;padding:6px 12px">Drop a JSON or CSV backup, or <label style="text-decoration:underline;cursor:pointer">choose<input type="file" data-r="file" accept=".json,.csv,.txt" style="display:none"></label></div>'+
   '<button type="button" class="mbk-btn" data-r="clear">Clear all</button></div><div class="mbk-msg" data-r="msg" role="status"></div></div>'+
   '<div data-r="sheets"></div>';
  function r(k){return el.querySelector('[data-r="'+k+'"]');}
  var F={q:"",tag:""},self=false;
  sheetPanel(r("sheets"));
  function msg(t,err){var m=r("msg");m.textContent=t||"";m.className="mbk-msg"+(err?" err":t?" ok":"");}
  function usedSys(){var s=[];CBK.list().forEach(function(it){if(s.indexOf(it.sys)<0)s.push(it.sys);});return s;}
  function visible(){
    var items=CBK.list(),q=F.q.trim().toLowerCase(),qn=norm(q).toLowerCase();
    return items.filter(function(it){
      if(F.tag&&it.tags.indexOf(F.tag)<0)return false;
      if(!q)return true;
      var d=describe(it.code,it.sys).desc.toLowerCase(),cl=it.code.toLowerCase();
      return cl.indexOf(qn)===0||(qn.length>2&&cl.indexOf(qn)>=0)||d.indexOf(q)>=0||it.note.toLowerCase().indexOf(q)>=0||it.tags.some(function(t){return t.indexOf(q)>=0;});
    });
  }
  function paint(){
    var all=CBK.list(),vis=visible(),tags=PRESET_TAGS.slice();
    var storageErr=CBK.error();if(storageErr)msg(storageErr,true);
    all.forEach(function(it){it.tags.forEach(function(t){if(tags.indexOf(t)<0)tags.push(t);});});
    r("count").textContent=vis.length+" of "+all.length+" codes";
    r("tagbar").innerHTML='<button type="button" class="mbk-chip'+(F.tag?"":" on")+'" data-tf="">all</button>'+tags.map(function(t){return '<button type="button" class="mbk-chip'+(F.tag===t?" on":"")+'" data-tf="'+esc(t)+'">'+esc(t)+'</button>';}).join("");
    if(!all.length){r("list").innerHTML='<p class="mbk-small">Your book is empty. Add a code above, or press the star beside any code in the ICD-10-CM booklet.</p>';return;}
    if(!vis.length){r("list").innerHTML='<p class="mbk-small">Nothing in your book matches that search.</p>';return;}
    r("list").innerHTML=vis.map(function(it){
      var d=describe(it.code,it.sys),desc=d.desc||(it.sys==="CPT"?"CPT descriptor not bundled. Load your own CPT file below to see it here.":it.sys==="OTHER"?"No description (load your payer or CDM sheet below).":"No description found in the bundled file for this code.");
      var tagh=it.tags.map(function(t){return '<button type="button" class="mbk-chip on" data-c="'+it.code+'" data-rt="'+esc(t)+'" title="Remove this tag">'+esc(t)+' &times;</button>';}).join("");
      var presets=PRESET_TAGS.filter(function(t){return it.tags.indexOf(t)<0;}).map(function(t){return '<button type="button" class="mbk-chip" data-c="'+it.code+'" data-at="'+t+'">+ '+t+'</button>';}).join("");
      return '<div class="mbk-item" data-c="'+it.code+'"><div class="ctl"><button type="button" class="mbk-btn" data-act="up" data-c="'+it.code+'" title="Move up">&#9650;</button><button type="button" class="mbk-btn" data-act="down" data-c="'+it.code+'" title="Move down">&#9660;</button></div>'+
       '<div><div class="top"><span class="mbk-code">'+esc(fmtCode(it,d))+'</span><span class="mbk-bd s">'+SYS_LABEL[it.sys]+'</span>'+(d.found&&d.billable===false?'<span class="mbk-bd h">Header</span>':'')+(d.term?'<span class="mbk-bd h">Terminated</span>':'')+'<span class="mbk-desc" style="font-family:Georgia,serif">'+esc(desc)+'</span></div>'+
       '<div style="margin:3px 0">'+tagh+presets+'<input type="text" class="nt-tag" data-c="'+it.code+'" placeholder="+ my tag" maxlength="24" style="width:110px;padding:1px 6px;font-size:.74rem"></div>'+
       '<input type="text" class="nt" data-c="'+it.code+'" value="'+esc(it.note)+'" maxlength="240" placeholder="My note (no patient identifiers)" aria-label="Note for '+esc(it.code)+'">'+
       '<div class="ctl" style="margin-top:4px"><button type="button" class="mbk-btn" data-act="copy" data-c="'+it.code+'">Copy</button><button type="button" class="mbk-btn" data-act="top" data-c="'+it.code+'">Move to top</button><button type="button" class="mbk-btn" data-act="rm" data-c="'+it.code+'">Remove</button></div></div></div>';
    }).join("");
  }
  function preview(){
    var c=norm(r("code").value),p=r("prev");
    if(!c){p.textContent="";return;}
    var s=r("sys").value==="AUTO"?guessSys(c):r("sys").value;
    ensureSys([s]).then(function(){
      s=r("sys").value==="AUTO"?guessSys(c):r("sys").value;var d=describe(c,s),ok=fmtOk(s,c)||d.found;
      p.textContent=(ok?"":"Format check failed for "+SYS_LABEL[s]+". ")+SYS_LABEL[s]+" "+(s==="CM"?dot(c):c)+": "+(d.desc||(s==="CPT"?"CPT descriptor not bundled (load your own CPT file below).":s==="OTHER"?"no description available":"not found in the bundled file (format only is checked)"));
    });
  }
  function add(){
    var raw=r("code").value,c=norm(raw),m=r("addmsg");
    function bad(t){m.textContent=t;m.className="mbk-msg err";}
    if(!c){bad("Type a code first.");return;}
    ensureSys(r("sys").value==="AUTO"?["PCS","HCPCS"]:[r("sys").value]).then(function(){
      var s=r("sys").value==="AUTO"?guessSys(c):r("sys").value;
      if(r("sys").value==="AUTO"&&s==="OTHER"&&!(c in US.map)){bad(raw.trim()+" does not look like an ICD-10-CM, PCS, HCPCS or CPT code. To store a payer or CDM code, choose Other (payer or CDM) in the list.");return;}
      if(!fmtOk(s,c)&&!(c in US.map)){bad(raw.trim()+" does not look like a valid "+SYS_LABEL[s]+" code. This checks the format only.");return;}
      if(CBK.has(c)){bad(c+" is already in your book.");return;}
      if(!CBK.add(c,{sys:s})){bad("Could not add that code.");return;}
      var serr=CBK.error();
      if(serr){bad("Added "+(s==="CM"?dot(c):c)+" for this tab only. "+serr);r("code").value="";r("prev").textContent="";return;}
      m.textContent="Added "+(s==="CM"?dot(c):c)+".";m.className="mbk-msg ok";r("code").value="";r("prev").textContent="";
    });
  }
  r("add").addEventListener("click",add);
  r("code").addEventListener("keydown",function(e){if(e.key==="Enter")add();});
  r("code").addEventListener("input",preview);r("sys").addEventListener("change",preview);
  r("filter").addEventListener("input",function(){F.q=r("filter").value;paint();});
  el.addEventListener("click",function(ev){
    var tf=ev.target.closest("[data-tf]");if(tf){F.tag=tf.getAttribute("data-tf");paint();return;}
    var rt=ev.target.closest("[data-rt]");if(rt){var it=CBK.get(rt.getAttribute("data-c"));if(it){self=true;CBK.update(it.code,{tags:it.tags.filter(function(t){return t!==rt.getAttribute("data-rt");})});self=false;paint();}return;}
    var at=ev.target.closest("[data-at]");if(at){var i2=CBK.get(at.getAttribute("data-c"));if(i2){self=true;CBK.update(i2.code,{tags:i2.tags.concat([at.getAttribute("data-at")])});self=false;paint();}return;}
    var b=ev.target.closest("[data-act]");if(!b)return;var act=b.getAttribute("data-act"),c=b.getAttribute("data-c");
    if(act==="rm"){CBK.remove(c);}
    else if(act==="copy"){var t=(CBK.get(c).sys==="CM")?dot(c):c;copyText(t);note("Copied "+t);}
    else if(act==="top"){CBK.move(c,0);}
    else if(act==="up"||act==="down"){
      var vis=visible().map(function(x){return x.code;}),vi=vis.indexOf(c),nb=vis[vi+(act==="up"?-1:1)];if(nb){var all=CBK.list().map(function(x){return x.code;});CBK.move(c,all.indexOf(nb));}
    }
  });
  el.addEventListener("change",function(ev){
    var t=ev.target;
    if(t.classList&&t.classList.contains("nt")){
      var v=t.value;if(looksPHI(v)){msg("That note was not saved: it looks like it may contain an identifier (a date, long number, email or MRN, SSN or DOB). Keep notes to your own reminders.",true);var cur=CBK.get(t.getAttribute("data-c"));t.value=cur?cur.note:"";return;}
      self=true;CBK.update(t.getAttribute("data-c"),{note:v});self=false;msg("");
    }
  });
  el.addEventListener("keydown",function(ev){
    var t=ev.target;if(ev.key==="Enter"&&t.classList&&t.classList.contains("nt-tag")){
      var it=CBK.get(t.getAttribute("data-c")),v=t.value.trim();if(it&&v){if(looksPHI(v)){msg("Tags must not contain identifiers.",true);return;}self=true;CBK.update(it.code,{tags:it.tags.concat([v])});self=false;paint();}
    }
  });
  r("ej").addEventListener("click",function(){download(CBK.exportJSON(),"my-code-book.json","application/json");msg("Exported "+CBK.count()+" codes as JSON.");});
  r("ec").addEventListener("click",function(){download("﻿"+CBK.exportCSV(),"my-code-book.csv","text/csv;charset=utf-8");msg("Exported "+CBK.count()+" codes as CSV.");});
  r("clear").addEventListener("click",function(){
    if(!CBK.count()){msg("Your book is already empty.");return;}
    var ok=typeof root.confirm==="function"?root.confirm("Delete all "+CBK.count()+" codes, tags and notes from My code book on this device? Export a backup first if you want to keep them. This cannot be undone."):true;
    if(ok){CBK.clear();msg("My code book cleared.");}
  });
  dropzone(r("drop"),r("file"),function(fl){
    readText(fl[0]).then(function(text){
      var mode=r("mode").value,res;
      if(mode==="replace"&&CBK.count()&&typeof root.confirm==="function"&&!root.confirm("Replace your whole book with this file?"))return;
      res=/^\s*[\[{]/.test(text)?CBK.importJSON(text,mode):CBK.importCSV(text,mode);
      msg("Imported: "+res.added+" added, "+res.updated+" already in the book (tags merged)"+(res.phiSkipped?", "+res.phiSkipped+" skipped because a note or tag looked like a patient identifier":"")+(res.skipped?", "+res.skipped+" skipped as unreadable or over the limit":"")+"."+(res.error?" "+res.error:""),!!res.error);
    }).catch(function(e){msg(e.message||String(e),true);});
  });
  var unsub=CBK.onchange(function(){if(!el.isConnected){unsub();return;}if(self)return;paint();});
  var unsub2=UC.onchange(function(){if(!el.isConnected){unsub2();return;}paint();});
  paint();
  ensureSys(usedSys().concat(["PCS","HCPCS"])).then(function(){paint();}).catch(function(){});
  el.__book={filter:function(q,t){F.q=q||"";F.tag=t||"";paint();},paint:paint,add:add};
}

/* ================================================================== 3. DENIAL TO CODE MAP */
var DM_KEY="stackpile_denial_map_v1",DM={rows:null,ls:[],err:"",loadErr:""};
function parseReason(s){
  s=String(s||"").trim().toUpperCase().replace(/\s+/g," ");
  var m=/^(CO|PR|OA|PI|CR)[\s\-_:]*([A-Z]?\d{1,3})$/.exec(s);if(m)return {g:m[1],n:m[2],kind:"carc"};
  m=/^(MA|M|N)\s*(\d{1,3})$/.exec(s);if(m)return {g:"",n:m[1]+m[2],kind:"rarc"};
  m=/^(?:CARC\s*)?([A-Z]?\d{1,3})$/.exec(s);if(m)return {g:"",n:m[1],kind:"carc"};
  return null;
}
function normReason(s){var p=parseReason(s);if(p)return p.kind==="carc"&&p.g?p.g+"-"+p.n:p.n;return String(s||"").replace(/\s+/g," ").trim().slice(0,120);}
function codeList(v,kind){
  if(typeof v==="string")v=v.split(/[\s,;|]+/);if(!Array.isArray(v))return [];
  var out=[];v.forEach(function(x){x=norm(x);if(!x)return;
    if(kind==="mod"?!/^[A-Z0-9]{2}$/.test(x):(x.length<3||x.length>12))return;
    if(out.indexOf(x)<0&&out.length<40)out.push(x);});return out;
}
function cleanRow(x){
  if(!x)return null;var reason=normReason(x.reason);if(!reason)return null;
  return {reason:reason,dx:codeList(x.dx,"dx"),px:codeList(x.px,"px"),mod:codeList(x.mod,"mod"),note:String(x.note==null?"":x.note).replace(/[\r\n\t]+/g," ").trim().slice(0,400)};
}
function dmLoad(){
  if(DM.rows)return;var rows=[],raw=lsGet(DM_KEY);
  if(raw){
    try{
      var o=JSON.parse(raw);
      if(!o||!Array.isArray(o.rows))throw new Error("unexpected shape");
      o.rows.forEach(function(x){var c=cleanRow(x);if(c&&rows.length<2000)rows.push(c);});
    }catch(e){
      DM.loadErr="Your saved denial map could not be read (the stored data is corrupt), so it is shown empty. Nothing was overwritten yet: import a backup if you have one, or add a row to start a fresh map on this device.";
    }
  }
  DM.rows=rows;
}
function dmSave(){
  if(lsSet(DM_KEY,JSON.stringify({v:1,rows:DM.rows}))){DM.err="";DM.loadErr="";return true;}
  DM.err="This browser would not save the denial map (storage full or blocked). Changes are in memory only and will be lost when this tab closes. Export a backup now.";
  return false;
}
function dmSig(c){return [c.reason.toLowerCase(),c.dx.slice().sort().join(" "),c.px.slice().sort().join(" "),c.mod.slice().sort().join(" "),c.note.toLowerCase()].join("|");}
function dmEmit(){DM.ls.slice().forEach(function(f){try{f();}catch(e){}});}
function rcp(x){return {reason:x.reason,dx:x.dx.slice(),px:x.px.slice(),mod:x.mod.slice(),note:x.note};}
function dmLookup(q){
  dmLoad();q=String(q||"").trim();if(!q)return [];
  var pq=parseReason(q),ql=q.toLowerCase(),words=wordsOf(q),out=[];
  DM.rows.forEach(function(row,i){
    var pr=parseReason(row.reason),sc=0;
    if(pq&&pr&&pq.kind===pr.kind&&pq.n===pr.n){sc=(pq.g&&pr.g===pq.g)?100:(!pq.g||!pr.g)?90:60;}
    else if(!pq||!pr){var t=(row.reason+" "+row.note).toLowerCase();if(row.reason.toLowerCase()===ql)sc=100;else if(t.indexOf(ql)>=0)sc=50;else if(words.length&&words.every(function(w){return t.indexOf(w)>=0;}))sc=40;}
    if(sc)out.push({i:i,row:rcp(row),score:sc,exact:sc>=90});
  });
  out.sort(function(a,b){return (b.score-a.score)||(a.i-b.i);});return out;
}
var DMAP=M.denialMap=root.StackpileDenialMap={
  list:function(){dmLoad();return DM.rows.map(rcp);},count:function(){dmLoad();return DM.rows.length;},
  add:function(x){dmLoad();var c=cleanRow(x);if(!c)return false;DM.rows.push(c);dmSave();dmEmit();return true;},
  update:function(i,x){dmLoad();var c=cleanRow(x);if(!c||i<0||i>=DM.rows.length)return false;DM.rows[i]=c;dmSave();dmEmit();return true;},
  remove:function(i){dmLoad();if(i<0||i>=DM.rows.length)return false;DM.rows.splice(i,1);dmSave();dmEmit();return true;},
  move:function(i,to){dmLoad();if(i<0||i>=DM.rows.length)return false;to=Math.max(0,Math.min(DM.rows.length-1,to));var x=DM.rows.splice(i,1)[0];DM.rows.splice(to,0,x);dmSave();dmEmit();return true;},
  clear:function(){DM.rows=[];dmSave();dmEmit();},
  lookup:dmLookup,parseReason:parseReason,normReason:normReason,
  onchange:function(f){DM.ls.push(f);return function(){DM.ls=DM.ls.filter(function(x){return x!==f;});};},
  error:function(){dmLoad();return DM.loadErr||DM.err;},
  merge:function(rows,mode){
    dmLoad();if(mode==="replace")DM.rows=[];
    var n=0,dup=0,phi=0,skipped=0,seen=Object.create(null);
    DM.rows.forEach(function(c){seen[dmSig(c)]=1;});
    (rows||[]).forEach(function(x){
      if(x&&typeof x==="object"&&(looksPHI(x.note)||looksPHI(x.reason))){phi++;return;}
      var c=cleanRow(x);if(!c){skipped++;return;}
      /* Re-importing the same file must not duplicate every row. */
      var sig=dmSig(c);if(seen[sig]){dup++;return;}
      if(DM.rows.length>=2000){skipped++;return;}
      seen[sig]=1;DM.rows.push(c);n++;
    });
    dmSave();dmEmit();return {added:n,duplicates:dup,phiSkipped:phi,skipped:skipped,error:DMAP.error()};
  },
  exportJSON:function(){dmLoad();return JSON.stringify({app:"stackpile-denial-map",v:1,rows:DM.rows},null,1);},
  importJSON:function(text,mode){var o;try{o=JSON.parse(text);}catch(e){throw new Error("That file is not valid JSON.");}var a=Array.isArray(o)?o:(o&&Array.isArray(o.rows)?o.rows:null);if(!a)throw new Error("No rows found in that file.");return DMAP.merge(a,mode);},
  exportCSV:function(){dmLoad();var rows=[["denial reason","diagnosis codes","procedure codes","modifiers","checks and notes"]];DM.rows.forEach(function(x){rows.push([x.reason,x.dx.join(" "),x.px.join(" "),x.mod.join(" "),x.note]);});return toCSV(rows);},
  importCSV:function(text,mode){
    var t=parseCSV(text);if(!t.length)throw new Error("The CSV is empty.");
    var h=t[0].map(function(x){return String(x).trim().toLowerCase();});
    function ix(re,d){for(var i=0;i<h.length;i++)if(re.test(h[i]))return i;return d;}
    var hasH=h.some(function(x){return /reason|denial|diagnos|procedure|modif|note|check/.test(x);});
    var ri=hasH?ix(/reason|denial/,0):0,di=hasH?ix(/diagnos|^dx/,1):1,pi=hasH?ix(/procedure|^px|cpt/,2):2,mi=hasH?ix(/modif|^mod/,3):3,ni=hasH?ix(/note|check/,4):4;
    var body=hasH?t.slice(1):t;
    return DMAP.merge(body.map(function(r){return {reason:unguard(String(r[ri]||"")),dx:String(r[di]||""),px:String(r[pi]||""),mod:String(r[mi]||""),note:unguard(String(r[ni]||""))};}),mode);
  }
};
if(HAS_DOC&&root.addEventListener)root.addEventListener("storage",function(e){if(e&&e.key===DM_KEY){DM.rows=null;dmEmit();}});

/* Denial Decoder knowledge, used through its own run() */
function decoderRun(q){try{var t=typeof toolById==="function"?toolById("med-denial-decoder"):null;var o=t&&typeof t.run==="function"?t.run(q):"";return typeof o==="string"?o:"";}catch(e){return "";}}
var DL=null;
function decoderList(){
  if(DL&&DL.length)return DL;DL=[];var n,o,m;
  for(n=1;n<=300;n++){o=decoderRun("CO-"+n);m=/(?:^|\n)Reason: ([^\n]+)/.exec(o);if(m)DL.push({k:String(n),text:plainTitle(m[1])});}
  ["A","B"].forEach(function(l){for(n=0;n<=30;n++){o=decoderRun(l+n);m=/(?:^|\n)([A-Z]\d{1,3}) \u2014 ([^\n]+)/.exec(o);if(m&&m[1]===l+n)DL.push({k:l+n,text:plainTitle(m[2])});}});
  return DL;
}
function decoderText(q){
  var p=parseReason(q);if(!p||p.kind!=="carc")return "";
  var o=decoderRun((p.g||"CO")+"-"+p.n);
  var lines=o.split("\n").slice(2).filter(function(l){return l.trim();});
  return plainTitle(lines.join("\n"));
}
M.decoderList=decoderList;M.decoderText=decoderText;

function mountDenial(el){
  css();el.className="mbk-root";
  el.innerHTML='<div class="mbk-warn" role="note"><b>Codes and your own words only.</b> This worksheet starts empty and holds only what you type. Never enter patient names, MRNs, dates of birth or claim numbers. It is saved in this browser on this device.</div>'+
   '<div class="mbk-card"><h4>When I see this denial, show my list</h4><div class="mbk-bar"><input type="text" data-r="see" placeholder="CO-50, PR-1, N30, or words like medical necessity" style="flex:1 1 240px" aria-label="Denial to look up"></div><div data-r="seeout" style="margin-top:8px"></div></div>'+
   '<div class="mbk-card"><h4 data-r="ftitle">Add a row</h4><div class="mbk-grid">'+
   '<label>Denial reason (CARC, RARC or your own words)<input type="text" data-r="reason" maxlength="120" placeholder="CO-50"></label>'+
   '<label>Diagnosis codes I review<input type="text" data-r="dx" placeholder="E11.9 I10 (spaces or commas)"></label>'+
   '<label>Procedure codes I review (CPT, HCPCS, PCS)<input type="text" data-r="px" placeholder="99213 J3490"></label>'+
   '<label>Modifiers<input type="text" data-r="mod" placeholder="25 59 GA"></label></div>'+
   '<label class="mbk-small" style="display:block">My checks and notes (no patient information)<textarea data-r="note" rows="2" maxlength="400" style="width:100%" placeholder="e.g. check LCD, query for specificity, confirm documentation supports the diagnosis"></textarea></label>'+
   '<div class="mbk-bar" style="margin-top:6px"><button type="button" class="mbk-btn pri" data-r="save">Add row</button><button type="button" class="mbk-btn" data-r="cancel" hidden>Cancel edit</button><button type="button" class="mbk-btn" data-r="pick">Add from booklet</button></div>'+
   '<div data-r="picker" hidden class="mbk-card" style="margin-top:8px"><div class="mbk-bar"><input type="search" data-r="pq" placeholder="Search the booklet: E11, e119, chronic kidney" style="flex:1 1 220px"><label class="mbk-small"><input type="checkbox" data-r="pinonly"> only my code book</label></div><div data-r="pres" class="mbk-list" style="max-height:260px;overflow:auto"></div></div>'+
   '<div class="mbk-msg" data-r="fmsg" role="status"></div></div>'+
   '<div class="mbk-card"><div class="mbk-bar"><input type="search" data-r="filter" placeholder="Filter my map: reason, code or word" style="flex:1 1 220px"><span class="mbk-small" data-r="cnt"></span></div><div data-r="table" style="overflow:auto;margin-top:6px"></div></div>'+
   '<details class="mbk-card" data-r="starterbox"><summary>Optional starter: reasons the Denial Decoder knows</summary><p class="mbk-small">This lists the CARC numbers the Denial Decoder tool already explains, with its own wording. Adding one only creates an empty row with the reason; you attach your own codes and notes. The decoder text is not copied into your map.</p><div class="mbk-bar"><input type="search" data-r="sf" placeholder="Filter, e.g. 50 or duplicate" style="flex:1 1 200px"><label class="mbk-small">Group<select data-r="sg"><option>CO</option><option>PR</option><option>OA</option><option>PI</option><option>CR</option></select></label></div><div data-r="starter" style="max-height:300px;overflow:auto;margin-top:6px"></div></details>'+
   '<div class="mbk-card"><h4>Backup and restore</h4><div class="mbk-bar"><button type="button" class="mbk-btn" data-r="ej">Export JSON</button><button type="button" class="mbk-btn" data-r="ec">Export CSV</button>'+
   '<label class="mbk-small">Import<select data-r="mode"><option value="merge">add to my map</option><option value="replace">replace my map</option></select></label><div class="mbk-drop" data-r="drop" style="margin:0;padding:6px 12px">Drop a JSON or CSV file, or <label style="text-decoration:underline;cursor:pointer">choose<input type="file" data-r="file" accept=".json,.csv,.txt" style="display:none"></label></div><button type="button" class="mbk-btn" data-r="clear">Clear all</button></div><div class="mbk-msg" data-r="msg" role="status"></div></div>';
  function r(k){return el.querySelector('[data-r="'+k+'"]');}
  var editing=-1,F="";
  function msg(t,err,id){var m=r(id||"msg");m.textContent=t||"";m.className="mbk-msg"+(err?" err":t?" ok":"");}
  function chips(list,sys){return list.map(function(c){var d=describe(c,sys==="dx"?"CM":guessSys(c)),t=d.desc||(sys==="px"&&/^[0-9]/.test(c)&&c.length===5?"CPT descriptor not bundled":"");return '<span class="mbk-bd s" title="'+esc(t)+'" style="margin-right:3px;display:inline-block;margin-bottom:2px">'+esc(sys==="dx"?dot(c):c)+'</span>';}).join(" ");}
  function paintSee(){
    var q=r("see").value.trim(),out=r("seeout");if(!q){out.innerHTML="";return;}
    var res=dmLookup(q),h="",dec=decoderText(q);
    if(res.length){
      h=res.map(function(x){var row=x.row;
        return '<div class="mbk-item" style="grid-template-columns:1fr"><div><b>'+esc(row.reason)+'</b>'+(x.exact?'':' <span class="mbk-small">(same reason, other group)</span>')+
         (row.dx.length?'<div class="mbk-small">Diagnosis codes</div><div>'+row.dx.map(function(c){var d=describe(c,"CM");return '<div><span class="mbk-code">'+dot(c)+'</span> '+esc(d.desc||"")+' <button type="button" class="mbk-btn" data-cp="'+c+'" data-s="CM">Copy</button></div>';}).join("")+'</div>':'')+
         (row.px.length?'<div class="mbk-small">Procedure codes</div><div>'+row.px.map(function(c){var s=guessSys(c),d=describe(c,s);return '<div><span class="mbk-code">'+esc(c)+'</span> '+esc(d.desc||"")+' <button type="button" class="mbk-btn" data-cp="'+c+'">Copy</button></div>';}).join("")+'</div>':'')+
         (row.mod.length?'<div class="mbk-small">Modifiers</div><div>'+row.mod.map(esc).join(" ")+'</div>':'')+
         (row.note?'<div class="mbk-small">My checks and notes</div><div>'+esc(row.note)+'</div>':'')+'</div></div>';}).join("");
    }else h='<p class="mbk-small">Nothing in your map for "'+esc(q)+'" yet. <button type="button" class="mbk-btn" data-newfor="'+esc(q)+'">Start a row for it</button></p>';
    if(dec)h+='<details style="margin-top:6px"><summary class="mbk-small">What the Denial Decoder says (curated subset)</summary><div class="mbk-pre">'+esc(dec)+'</div></details>';
    out.innerHTML=h;
  }
  function paintTable(){
    var rows=DMAP.list(),q=F.trim().toLowerCase(),qn=norm(q).toLowerCase();
    r("cnt").textContent=rows.length+" rows";
    var h='<table class="mbk-table"><thead><tr><th>Denial reason</th><th>Diagnosis</th><th>Procedure</th><th>Mod</th><th>My checks and notes</th><th></th></tr></thead><tbody>',n=0;
    rows.forEach(function(x,i){
      if(q){var t=(x.reason+" "+x.note+" "+x.dx.join(" ")+" "+x.px.join(" ")+" "+x.mod.join(" ")).toLowerCase();if(t.indexOf(q)<0&&!(qn&&x.dx.concat(x.px).some(function(c){return c.toLowerCase().indexOf(qn)===0;})))return;}
      n++;h+='<tr><td><b>'+esc(x.reason)+'</b></td><td>'+chips(x.dx,"dx")+'</td><td>'+chips(x.px,"px")+'</td><td>'+esc(x.mod.join(" "))+'</td><td>'+esc(x.note)+'</td><td style="white-space:nowrap"><button type="button" class="mbk-btn" data-e="'+i+'">Edit</button> <button type="button" class="mbk-btn" data-u="'+i+'" title="Move up">&#9650;</button> <button type="button" class="mbk-btn" data-d="'+i+'" title="Move down">&#9660;</button> <button type="button" class="mbk-btn" data-x="'+i+'">Delete</button></td></tr>';
    });
    h+='</tbody></table>';
    r("table").innerHTML=n?h:'<p class="mbk-small">'+(rows.length?"No row matches that filter.":"Your map is empty. Add a row above. Nothing is pre-filled.")+'</p>';
  }
  function paintStarter(){
    var q=r("sf").value.trim().toLowerCase(),list=decoderList().filter(function(d){return !q||(d.k.toLowerCase()===q||d.text.toLowerCase().indexOf(q)>=0||d.k.toLowerCase().indexOf(q)===0);});
    r("starter").innerHTML=list.length?'<table class="mbk-table"><tbody>'+list.slice(0,80).map(function(d){return '<tr><td><b>'+d.k+'</b></td><td>'+esc(d.text)+'</td><td><button type="button" class="mbk-btn" data-sa="'+d.k+'">Add</button></td></tr>';}).join("")+'</tbody></table>'+(list.length>80?'<p class="mbk-small">Showing 80 of '+list.length+'. Filter to narrow.</p>':''):'<p class="mbk-small">No decoder reasons match.</p>';
  }
  function paintAll(){paintTable();paintSee();var e=DMAP.error();if(e)msg(e,true);}
  function readForm(){return {reason:r("reason").value,dx:r("dx").value,px:r("px").value,mod:r("mod").value,note:r("note").value};}
  function fillForm(x){r("reason").value=x?x.reason:"";r("dx").value=x?x.dx.map(dot).join(" "):"";r("px").value=x?x.px.join(" "):"";r("mod").value=x?x.mod.join(" "):"";r("note").value=x?x.note:"";}
  function setEditing(i){editing=i;r("ftitle").textContent=i>=0?"Edit row":"Add a row";r("save").textContent=i>=0?"Save changes":"Add row";r("cancel").hidden=i<0;}
  r("save").addEventListener("click",function(){
    var f=readForm();
    if(looksPHI(f.note)||looksPHI(f.reason)){msg("Not saved: that text looks like it may contain an identifier. Keep to codes and your own reminders.",true,"fmsg");return;}
    var ok=editing>=0?DMAP.update(editing,f):DMAP.add(f);
    if(!ok){msg("Type a denial reason first.",true,"fmsg");return;}
    var derr=DMAP.error();
    msg(derr?(editing>=0?"Row saved for this tab only. ":"Row added for this tab only. ")+derr:(editing>=0?"Row saved.":"Row added."),!!derr,"fmsg");fillForm(null);setEditing(-1);
  });
  r("cancel").addEventListener("click",function(){fillForm(null);setEditing(-1);msg("",false,"fmsg");});
  r("pick").addEventListener("click",function(){r("picker").hidden=!r("picker").hidden;if(!r("picker").hidden){r("pq").focus();paintPick();}});
  function paintPick(){
    var q=r("pq").value.trim(),items=[];
    function pushOne(c,sys,desc){items.push('<div class="mbk-row bill" style="--d:0"><span class="mbk-code">'+esc(sys==="CM"?dot(c):c)+'</span><span class="mbk-desc">'+esc(desc||"")+'</span><span class="mbk-act"><button type="button" data-pk="'+c+'" data-s="'+sys+'">Add</button></span></div>');}
    if(r("pinonly").checked||!q){
      CBK.list().filter(function(it){return !q||it.code.indexOf(norm(q))===0||describe(it.code,it.sys).desc.toLowerCase().indexOf(q.toLowerCase())>=0;}).slice(0,40).forEach(function(it){pushOne(it.code,it.sys,describe(it.code,it.sys).desc);});
      r("pres").innerHTML=items.join("")||'<p class="mbk-small">'+(q?"No pinned code matches.":"Your code book is empty. Type to search the booklet.")+'</p>';
      return;
    }
    ensureCM().then(function(){
      searchCM(q).list.slice(0,30).forEach(function(e){pushOne(e.c,"CM",e.d);});
      UC.search(q,10).forEach(function(u){pushOne(u.code,u.sys,u.desc);});
      r("pres").innerHTML=items.join("")||'<p class="mbk-small">No match.</p>';
    });
  }
  var pt=null;r("pq").addEventListener("input",function(){clearTimeout(pt);pt=setTimeout(paintPick,110);});r("pinonly").addEventListener("change",paintPick);
  r("pres").addEventListener("click",function(ev){
    var b=ev.target.closest("[data-pk]");if(!b)return;var c=b.getAttribute("data-pk"),s=b.getAttribute("data-s"),fld=s==="CM"?"dx":"px";
    var cur=codeList(r(fld).value,fld);if(cur.indexOf(c)<0)cur.push(c);r(fld).value=cur.map(function(x){return fld==="dx"?dot(x):x;}).join(" ");
    msg("Added "+(s==="CM"?dot(c):c)+" to the form. Press Add row or Save changes.",false,"fmsg");
  });
  r("see").addEventListener("input",paintSee);r("filter").addEventListener("input",function(){F=r("filter").value;paintTable();});
  r("sf").addEventListener("input",paintStarter);
  el.addEventListener("click",function(ev){
    var t=ev.target,b;
    if((b=t.closest("[data-e]"))){var i=+b.getAttribute("data-e"),x=DMAP.list()[i];fillForm(x);setEditing(i);r("reason").focus();return;}
    if((b=t.closest("[data-u]"))){var u=+b.getAttribute("data-u");DMAP.move(u,u-1);return;}
    if((b=t.closest("[data-d]"))){var d=+b.getAttribute("data-d");DMAP.move(d,d+1);return;}
    if((b=t.closest("[data-x]"))){var xi=+b.getAttribute("data-x");var ok=typeof root.confirm==="function"?root.confirm("Delete this row from your map?"):true;if(ok){DMAP.remove(xi);setEditing(-1);}return;}
    if((b=t.closest("[data-cp]"))){var c=b.getAttribute("data-cp"),tx=b.getAttribute("data-s")==="CM"?dot(c):c;copyText(tx);note("Copied "+tx);return;}
    if((b=t.closest("[data-newfor]"))){fillForm({reason:normReason(b.getAttribute("data-newfor")),dx:[],px:[],mod:[],note:""});setEditing(-1);r("dx").focus();return;}
    if((b=t.closest("[data-sa]"))){var k=b.getAttribute("data-sa"),reason=/^\d/.test(k)?r("sg").value+"-"+k:k;
      if(DMAP.list().some(function(x){return x.reason===reason;})){msg(reason+" is already in your map.",false,"fmsg");return;}
      DMAP.add({reason:reason,dx:[],px:[],mod:[],note:""});msg("Added "+reason+". Press Edit on its row to attach your codes.",false,"fmsg");return;}
  });
  r("ej").addEventListener("click",function(){download(DMAP.exportJSON(),"my-denial-map.json","application/json");msg("Exported "+DMAP.count()+" rows as JSON.");});
  r("ec").addEventListener("click",function(){download("﻿"+DMAP.exportCSV(),"my-denial-map.csv","text/csv;charset=utf-8");msg("Exported "+DMAP.count()+" rows as CSV.");});
  r("clear").addEventListener("click",function(){
    if(!DMAP.count()){msg("Your map is already empty.");return;}
    var ok=typeof root.confirm==="function"?root.confirm("Delete all "+DMAP.count()+" rows from your denial map on this device? Export a backup first if you want to keep them."):true;
    if(ok){DMAP.clear();setEditing(-1);msg("Denial map cleared.");}
  });
  dropzone(r("drop"),r("file"),function(fl){
    readText(fl[0]).then(function(text){
      var mode=r("mode").value;
      if(mode==="replace"&&DMAP.count()&&typeof root.confirm==="function"&&!root.confirm("Replace your whole map with this file?"))return;
      var res=/^\s*[\[{]/.test(text)?DMAP.importJSON(text,mode):DMAP.importCSV(text,mode);
      msg("Imported "+res.added+" rows"+(res.duplicates?", "+res.duplicates+" duplicate row(s) skipped":"")+(res.phiSkipped?", "+res.phiSkipped+" skipped because text looked like a patient identifier":"")+(res.skipped?", "+res.skipped+" skipped as unreadable or over the limit":"")+"."+(res.error?" "+res.error:""),!!res.error);
    }).catch(function(e){msg(e.message||String(e),true);});
  });
  var unsub=DMAP.onchange(function(){if(!el.isConnected){unsub();return;}paintAll();});
  paintAll();
  /* Probe the decoder only when the starter is opened, and never cache an empty result. */
  r("starterbox").addEventListener("toggle",function(){if(r("starterbox").open)paintStarter();});
  ensureAll().then(function(){paintAll();}).catch(function(){});
  el.__denial={paint:paintAll,form:{fill:fillForm,read:readForm}};
}

/* ================================================================== 4. PRINTABLE BOOKLET BUILDER */
var PAGES={A5:[419.53,595.28],A4:[595.28,841.89],Letter:[612,792]};
var PAGE_LABEL={A5:"A5 booklet pages",A4:"A4",Letter:"US Letter"};
var MAX_ENTRIES=20000;
function downloadBlob(b,name){
  if(OUI&&OUI.download){OUI.download(b,name);return;}
  if(typeof dlBlob==="function"){dlBlob(b,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);
}
/* spec: {src:"chapter"|"range"|"pinned"|"search", chapter, from, to, q, billableOnly, size, cols, font, desc, notes, title, cover} */
function selectEntries(spec){
  var I=cmIdx(),out=[],label="",src=spec.src,i;
  function fromCM(e,level){return {code:e.c,disp:dot(e.c),desc:e.d,billable:e.b,level:level,sys:"CM"};}
  if(src==="chapter"){
    var ch=I.chapters.filter(function(c){return c.n===+spec.chapter;})[0];if(!ch)throw new Error("Choose a chapter.");
    label="Chapter "+ch.n+": "+ch.title;
    ch.cats.forEach(function(cat){out.push(fromCM(I.map[cat],0));descendants(cat).forEach(function(k){out.push(fromCM(I.map[k],pathTo(k).length-1));});});
  }else if(src==="range"){
    var F=norm(spec.from),T=norm(spec.to||spec.from);if(!F)throw new Error("Type the first code of the range.");
    var a=-1,b=-1;for(i=0;i<I.list.length;i++){if(a<0&&I.list[i].c.indexOf(F)===0)a=i;if(I.list[i].c.indexOf(T)===0)b=i;}
    if(a<0)throw new Error(dot(F)+" is not in the bundled ICD-10-CM file.");if(b<0)throw new Error(dot(T)+" is not in the bundled ICD-10-CM file.");
    if(b<a)throw new Error("The range ends before it starts. Swap the two codes.");
    label="Codes "+dot(F)+" to "+dot(T);
    for(i=a;i<=b;i++){var e=I.list[i];out.push(fromCM(e,pathTo(e.c).length-1));}
  }else if(src==="pinned"){
    label="My pinned codes";
    CBK.list().forEach(function(it){var d=describe(it.code,it.sys);out.push({code:it.code,disp:it.sys==="CM"?dot(it.code):it.code,desc:d.desc||(it.sys==="CPT"?"(CPT descriptor not included)":""),billable:d.billable===true?true:(d.billable===false?false:undefined),level:0,sys:it.sys});});
  }else if(src==="search"){
    var q=String(spec.q||"").trim();if(!q)throw new Error("Type a search first.");
    var res=searchCM(q);label="Search: "+q;res.list.forEach(function(e){out.push(fromCM(e,0));});
    UC.search(q,300).forEach(function(u){out.push({code:u.code,disp:u.code,desc:u.desc,billable:undefined,level:0,sys:u.sys});});
  }else throw new Error("Choose what to print.");
  var excludedUnknown=0;
  if(spec.billableOnly)out=out.filter(function(x){if(x.billable===undefined)excludedUnknown++;return x.billable===true;});
  var trunc=false;if(out.length>MAX_ENTRIES){out=out.slice(0,MAX_ENTRIES);trunc=true;}
  out.forEach(function(x){var it=CBK.get(x.code);x.note=it?it.note:"";x.tags=it?it.tags:[];});
  return {entries:out,label:label,truncated:trunc,excludedUnknown:excludedUnknown};
}
function geom(o){
  var p=PAGES[o.size]||PAGES.A4,m=o.size==="A5"?34:o.size==="A4"?48:46,gut=14,cols=+o.cols===2?2:1;
  return {W:p[0],H:p[1],m:m,gut:gut,cols:cols,cw:(p[0]-2*m-(cols-1)*gut)/cols,bodyH:p[1]-2*m-12};
}
function approx(t,s,b){return String(t).length*s*(b?0.56:0.5);}
function wrapText(text,w,size,measure,bold){
  var words=String(text).split(/\s+/).filter(Boolean),lines=[],cur="";
  words.forEach(function(wd){
    var t=cur?cur+" "+wd:wd;
    if(measure(t,size,bold)<=w||!cur)cur=t;else{lines.push(cur);cur=wd;}
  });
  if(cur)lines.push(cur);return lines.length?lines:[""];
}
function layout(entries,o,measure){
  var g=geom(o),fs=+o.font||8,lh=fs*1.28,codeW=0,pages=[],col=0,y=0,cur={items:[]};
  entries.forEach(function(e){var w=measure(e.disp,fs,true);if(w>codeW)codeW=w;});codeW+=6;
  pages.push(cur);
  entries.forEach(function(e){
    var ind=Math.min(e.level||0,4)*fs*0.9,dw=Math.max(20,g.cw-ind-codeW);
    var lines=o.desc&&e.desc?wrapText(e.desc,dw,fs,measure,e.billable===false):[""];
    var nl=[];
    if(o.notes&&(e.note||(e.tags&&e.tags.length))){nl=wrapText("Note: "+(e.note||"")+(e.tags&&e.tags.length?" ["+e.tags.join(", ")+"]":""),g.cw-ind-4,fs*0.9,measure,false);}
    var h=lines.length*lh+nl.length*lh*0.92+fs*0.35;
    if(y+h>g.bodyH&&y>0){col++;y=0;if(col>=g.cols){col=0;cur={items:[]};pages.push(cur);}}
    cur.items.push({e:e,lines:lines,nl:nl,col:col,y:y,h:h,ind:ind});
    y+=h;
  });
  return {pages:pages,g:g,fs:fs,lh:lh,codeW:codeW};
}
function estimate(entries,o){
  var L=layout(entries,o,approx);return {bodyPages:entries.length?L.pages.length:0,total:(o.cover!==false?1:0)+(entries.length?L.pages.length:0)};
}
function printHtml(spec,sel){
  var o=spec,size=o.size==="A5"?"A5":o.size==="Letter"?"letter":"A4",cols=+o.cols===2?2:1,fs=+o.font||8,title=(o.title||"My ICD booklet").slice(0,80);
  var rows=sel.entries.map(function(e){
    return '<div class="e '+(e.billable===false?"h":"b")+'" style="--l:'+Math.min(e.level||0,4)+'"><span class="c">'+esc(e.disp)+'</span>'+(o.desc?'<span class="d">'+esc(e.desc)+'</span>':'')+
     ((o.notes&&(e.note||(e.tags&&e.tags.length)))?'<span class="n">Note: '+esc(e.note||"")+(e.tags&&e.tags.length?' ['+esc(e.tags.join(", "))+']':'')+'</span>':'')+'</div>';
  }).join("");
  var cover=o.cover===false?"":'<section class="cover"><h1>'+esc(title)+'</h1><p>'+esc(sel.label)+'</p><p>'+sel.entries.length.toLocaleString()+' entries</p><p class="s">'+esc(o.stamp||"")+'</p><p class="s">Bold entries are headers (not billable by themselves). Reference only, not coding advice for a specific patient. Check your encoder, the official tabular and payer policy.</p></section>';
  /* The cover title goes into a CSS string: strip everything that could break out of
     the string or the <style> element (</style>, quotes, braces, semicolons). */
  var cssTitle=title.replace(/[<>"\\{};\n\r]/g,"");
  var css="@page{size:"+size+";margin:12mm 11mm 14mm;@bottom-center{content:\""+cssTitle+" | page \" counter(page);font-size:7pt;color:#555}}"+
   "html,body{margin:0;padding:0}body{font-family:Arial,Helvetica,sans-serif;font-size:"+fs+"pt;line-height:1.28;color:#111}"+
   ".cover{page-break-after:always;text-align:center;padding-top:28%}.cover h1{font-size:26pt;margin:0 0 10pt}.cover p{margin:4pt 0}.cover .s{font-size:8pt;color:#444;max-width:80%;margin:10pt auto 0}"+
   ".body{column-count:"+cols+";column-gap:8mm}.e{break-inside:avoid;padding:.5pt 0 .5pt calc(var(--l)*2.6mm);display:block}"+
   ".e .c{font-family:Consolas,'Courier New',monospace;font-weight:700;margin-right:5pt}.e.h .c,.e.h .d{font-weight:700}.e .n{display:block;font-style:italic;color:#444;font-size:"+(fs*0.9).toFixed(1)+"pt;padding-left:1.5em}";
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>'+css+'</style></head><body>'+cover+'<main class="body">'+rows+'</main></body></html>';
}
function pdfText(s){
  var map={"\u2013":"-","\u2014":"-","\u2018":"'","\u2019":"'","\u201C":'"',"\u201D":'"',"\u2022":"*","\u00A0":" ","\u2265":">=","\u2264":"<="};
  return String(s==null?"":s).replace(/[\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u00A0\u2265\u2264]/g,function(m){return map[m];}).replace(/[^\x20-\x7E\xA1-\xFF]/g,"?");
}
/* Load pdf-lib the way the PDF tools do (vendor-lazy __ensureVendor), with a direct
   same-origin script fallback. Failure is loud and points at Print > Save as PDF. */
function ensurePDFLib(){
  if(root.PDFLib)return Promise.resolve(root.PDFLib);
  function check(){return root.PDFLib||null;}
  function loud(){throw new Error("The PDF library could not be loaded. Use Print, then choose Save as PDF in the print window.");}
  if(typeof root.__ensureVendor==="function"){
    return Promise.resolve(root.__ensureVendor("PDFLib")).then(function(){return check()||loud();},loud);
  }
  if(typeof document==="undefined"||!document.createElement)return Promise.reject(new Error("The PDF library is not loaded. Use Print, then choose Save as PDF in the print window."));
  return new Promise(function(res,rej){
    var sc=document.createElement("script");
    sc.src="/assets/vendor/pdf-lib.min.js"+(root.__SPV?"?v="+root.__SPV:"");sc.async=true;
    sc.onload=function(){check()?res(root.PDFLib):rej(new Error("The PDF library loaded but did not initialise. Use Print, then choose Save as PDF."));};
    sc.onerror=function(){rej(new Error("The PDF library could not be loaded. Use Print, then choose Save as PDF in the print window."));};
    document.head.appendChild(sc);
  });
}
M.ensurePDFLib=ensurePDFLib;
function buildPdf(spec,sel){
  return ensurePDFLib().then(function(){return buildPdfNow(spec,sel);});
}
function buildPdfNow(spec,sel){
  var PL=root.PDFLib,doc,fr,fb,fi,title=(spec.title||"My ICD booklet").slice(0,80);
  return PL.PDFDocument.create().then(function(d){doc=d;return Promise.all([doc.embedFont(PL.StandardFonts.Helvetica),doc.embedFont(PL.StandardFonts.HelveticaBold),doc.embedFont(PL.StandardFonts.HelveticaOblique)]);}).then(function(f){
    fr=f[0];fb=f[1];fi=f[2];
    var measure=function(t,s,b){return (b?fb:fr).widthOfTextAtSize(pdfText(t),s);};
    var L=layout(sel.entries,spec,measure),g=L.g,black=PL.rgb(0.07,0.07,0.07),grey=PL.rgb(0.35,0.35,0.35);
    doc.setTitle(pdfText(title));doc.setCreator("Stackpile");doc.setProducer("Stackpile (pdf-lib)");
    var total=(spec.cover!==false?1:0)+L.pages.length,pageNo=0;
    function footer(pg,n){var ft=pdfText(title.slice(0,60));pg.drawText(ft,{x:g.m,y:g.m*0.55,size:7,font:fr,color:grey});var ps="Page "+n+" of "+total,w=fr.widthOfTextAtSize(ps,7);pg.drawText(ps,{x:g.W-g.m-w,y:g.m*0.55,size:7,font:fr,color:grey});}
    if(spec.cover!==false){
      var cp=doc.addPage([g.W,g.H]);pageNo++;var y=g.H*0.62;
      wrapText(title,g.W-2*g.m,26,measure,true).forEach(function(ln){var w=fb.widthOfTextAtSize(pdfText(ln),26);cp.drawText(pdfText(ln),{x:(g.W-w)/2,y:y,size:26,font:fb,color:black});y-=32;});
      y-=8;
      [sel.label,sel.entries.length.toLocaleString("en-US")+" entries",spec.stamp||""].forEach(function(t){wrapText(t,g.W-2*g.m,11,measure,false).forEach(function(ln){var w=fr.widthOfTextAtSize(pdfText(ln),11);cp.drawText(pdfText(ln),{x:(g.W-w)/2,y:y,size:11,font:fr,color:black});y-=15;});});
      y-=10;
      wrapText("Bold entries are headers (not billable by themselves). Reference only, not coding advice for a specific patient. Check your encoder, the official tabular and payer policy.",g.W-2*g.m-40,8.5,measure,false).forEach(function(ln){var w=fr.widthOfTextAtSize(pdfText(ln),8.5);cp.drawText(pdfText(ln),{x:(g.W-w)/2,y:y,size:8.5,font:fr,color:grey});y-=11;});
      footer(cp,pageNo);
    }
    L.pages.forEach(function(pgd){
      var pg=doc.addPage([g.W,g.H]);pageNo++;
      pgd.items.forEach(function(it){
        var x0=g.m+it.col*(g.cw+g.gut)+it.ind,ytop=g.H-g.m-it.y-L.fs*0.95,e=it.e;
        pg.drawText(pdfText(e.disp),{x:x0,y:ytop,size:L.fs,font:fb,color:black});
        var yy=ytop;
        it.lines.forEach(function(ln,i){if(ln)pg.drawText(pdfText(ln),{x:x0+L.codeW,y:yy,size:L.fs,font:e.billable===false?fb:fr,color:black});yy-=L.lh;});
        it.nl.forEach(function(ln){pg.drawText(pdfText(ln),{x:x0+4,y:yy,size:L.fs*0.9,font:fi,color:grey});yy-=L.lh*0.92;});
      });
      footer(pg,pageNo);
    });
    return doc.save();
  });
}
M.selectEntries=selectEntries;M.printHtml=printHtml;M.estimate=estimate;M.buildPdf=buildPdf;M.layout=layout;
M.hooks={print:function(html){
  var f=document.createElement("iframe");f.setAttribute("aria-hidden","true");f.setAttribute("title","Print preview");
  f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";document.body.appendChild(f);
  var d=f.contentWindow.document;d.open();d.write(html);d.close();
  setTimeout(function(){try{f.contentWindow.focus();f.contentWindow.print();}catch(e){note("Printing was blocked by the browser. Try the Download PDF button instead.");}},350);
  setTimeout(function(){try{f.remove();}catch(e){}},180000);
}};
function stampText(){
  var base=root.MED_CM_STAMP?String(root.MED_CM_STAMP)
    :"ICD-10-CM FY2027, effective 1 Oct 2026 to 30 Sep 2027. Source: CDC NCHS and CMS public files, bundled 9 Dec 2026.";
  if(!/addendum/i.test(base))base+=" The April 2027 addendum (2 codes) is not included.";
  var today="";try{today=new Date().toISOString().slice(0,10);}catch(e){}
  return base+" Printed "+today+".";
}
M.stampText=stampText;

function mountPrint(el){
  css();el.className="mbk-root";
  el.innerHTML='<div class="mbk-warn" role="note">Reference only. Not coding advice for a specific patient. If your printout includes your own notes, keep patient identifiers out of them and treat the printout as your own working paper.</div>'+
   '<div class="mbk-card"><h4>1. What goes in the booklet</h4><div class="mbk-grid">'+
   '<label>Source<select data-r="src"><option value="chapter">An ICD-10-CM chapter</option><option value="range">A code range</option><option value="pinned">My pinned codes (My code book)</option><option value="search">A search result</option></select></label>'+
   '<label data-r="w-chapter">Chapter<select data-r="chapter"></select></label>'+
   '<label data-r="w-from" hidden>From code<input type="text" data-r="from" placeholder="E10" maxlength="8"></label><label data-r="w-to" hidden>To code<input type="text" data-r="to" placeholder="E13" maxlength="8"></label>'+
   '<label data-r="w-q" hidden>Search words or code<input type="text" data-r="q" placeholder="E11 or chronic kidney"></label></div>'+
   '<label class="mbk-small"><input type="checkbox" data-r="bill"> Billable codes only (leave out headers)</label></div>'+
   '<div class="mbk-card"><h4>2. Page layout</h4><div class="mbk-grid">'+
   '<label>Page size<select data-r="size"><option value="A5">A5 booklet</option><option value="A4">A4</option><option value="Letter">US Letter</option></select></label>'+
   '<label>Columns<select data-r="cols"><option value="1">One</option><option value="2" selected>Two</option></select></label>'+
   '<label>Font size (pt)<input type="number" data-r="font" min="6" max="14" step="0.5" value="8.5"></label>'+
   '<label>Cover title<input type="text" data-r="title" maxlength="80" value="My ICD-10-CM booklet"></label></div>'+
   '<div class="mbk-bar"><label class="mbk-small"><input type="checkbox" data-r="desc" checked> Descriptions</label><label class="mbk-small"><input type="checkbox" data-r="notes" checked> My notes and tags</label><label class="mbk-small"><input type="checkbox" data-r="cover" checked> Cover page</label></div>'+
   '<p class="mbk-small">For a folded booklet, choose A5 and use your printer\'s booklet or two-pages-per-sheet option. In the print window pick Save as PDF to make a file.</p></div>'+
   '<div class="mbk-card"><h4>3. Print</h4><div class="mbk-ok" data-r="sum" role="status">Choose a source.</div>'+
   '<div class="mbk-bar" style="margin-top:8px"><button type="button" class="mbk-btn pri" data-r="print">Print or Save as PDF</button><button type="button" class="mbk-btn" data-r="pdf">Download PDF</button></div><div class="mbk-msg" data-r="msg" role="status"></div>'+
   '<div class="mbk-small" style="margin-top:6px">Preview of the first entries</div><div data-r="prev" class="mbk-pre" style="max-height:220px;overflow:auto"></div></div>';
  function r(k){return el.querySelector('[data-r="'+k+'"]');}
  function msg(t,err){var m=r("msg");m.textContent=t||"";m.className="mbk-msg"+(err?" err":t?" ok":"");}
  function spec(){return {src:r("src").value,chapter:r("chapter").value,from:r("from").value,to:r("to").value,q:r("q").value,billableOnly:r("bill").checked,size:r("size").value,cols:r("cols").value,font:Math.max(6,Math.min(14,parseFloat(r("font").value)||8.5)),desc:r("desc").checked,notes:r("notes").checked,cover:r("cover").checked,title:r("title").value||"My ICD-10-CM booklet",stamp:stampText()};}
  function toggle(){var s=r("src").value;r("w-chapter").hidden=s!=="chapter";r("w-from").hidden=r("w-to").hidden=s!=="range";r("w-q").hidden=s!=="search";}
  var token=0;
  function compute(){
    var my=++token,sp=spec();toggle();
    var need=sp.src==="pinned"?CBK.list().map(function(i){return i.sys;}):["CM"];
    return ensureSys(need).then(function(){
      if(my!==token)return null;
      var sel;
      try{sel=selectEntries(sp);}catch(e){r("sum").textContent=e.message;r("sum").className="mbk-warn";r("prev").textContent="";el.__sel=null;return null;}
      var est=estimate(sel.entries,sp);
      r("sum").className="mbk-ok";
      r("sum").textContent=sel.label+": "+sel.entries.length.toLocaleString()+" entries, about "+est.total+" page"+(est.total===1?"":"s")+" on "+PAGE_LABEL[sp.size]+(sp.cover?" (cover included)":"")+". This is an estimate; your printer may differ by a page or two." +(sel.truncated?" Limited to the first "+MAX_ENTRIES.toLocaleString()+" entries. Narrow the source for the rest.":"")+(sel.excludedUnknown?" Billable-only left out "+sel.excludedUnknown+" pinned or sheet code(s) whose billable status is not known here (only codes known billable are kept).":"");
      r("prev").textContent=sel.entries.slice(0,14).map(function(e){return e.disp+"  "+(sp.desc?e.desc:"");}).join("\n")||"Nothing selected.";
      el.__sel={sp:sp,sel:sel,est:est};return el.__sel;
    }).catch(function(e){r("sum").textContent=e.message||String(e);r("sum").className="mbk-warn";return null;});
  }
  var tm=null;function sched(){clearTimeout(tm);tm=setTimeout(compute,150);}
  el.addEventListener("input",sched);el.addEventListener("change",sched);
  r("print").addEventListener("click",function(){compute().then(function(x){if(!x||!x.sel.entries.length){msg("Nothing to print yet. Check the source above.",true);return;}M.hooks.print(printHtml(x.sp,x.sel));msg("Opening the print window. Choose Save as PDF there to keep a file.");});});
  r("pdf").addEventListener("click",function(){
    compute().then(function(x){
      if(!x||!x.sel.entries.length){msg("Nothing to print yet. Check the source above.",true);return null;}
      msg("Building the PDF...");return buildPdf(x.sp,x.sel).then(function(bytes){downloadBlob(new Blob([bytes],{type:"application/pdf"}),(x.sp.title.replace(/[^\w\- ]+/g,"_").trim()||"booklet")+".pdf");msg("PDF downloaded ("+x.est.total+" pages estimated).");});
    }).catch(function(e){msg(e.message||String(e),true);});
  });
  ensureCM().then(function(){
    var I=cmIdx();r("chapter").innerHTML=I.chapters.filter(function(c){return c.cats.length;}).map(function(c){return '<option value="'+c.n+'">Chapter '+c.n+': '+esc(c.title)+' ('+c.cats.length+' categories)</option>';}).join("");
    var u=CBK.onchange(function(){if(!el.isConnected){u();return;}if(r("src").value==="pinned")sched();});
    compute();
  }).catch(function(e){r("sum").textContent=e.message||String(e);r("sum").className="mbk-warn";});
  el.__print={compute:compute,spec:spec};
}

/* ------------------------------------------------------------------ registration */
if(typeof TOOLS!=="undefined"&&OUI&&OUI.register&&HAS_DOC){
  var CAT="Medical Coding";
  OUI.register({id:"med-icd-booklet",cat:CAT,widget:"medicdbooklet",name:"ICD-10-CM Booklet (flip, search, pin, print)",
   desc:"A page-style browser of the bundled FY2027 ICD-10-CM tabular. Drill from chapter to range to category to code with breadcrumbs, turn pages with the arrow keys, jump with an A to Z index strip, and type a code fragment (E11, e119, E11 .65) or words to get a ranked list. Star any code to pin it to My code book. Runs fully in your browser.",
   mount:mountBooklet});
  OUI.register({id:"med-my-codebook",cat:CAT,widget:"medmycodebook",name:"My Code Book (pinned codes and notes)",
   desc:"Your personal, on-device code book: pin ICD-10-CM, PCS, HCPCS and CPT codes, add your own short note and tags such as denials or query, reorder, search, and back up as JSON or CSV. Stores only codes, tags and your notes in this browser. Optionally load your own licensed CPT file to see descriptions.",
   mount:mountCodebook});
  OUI.register({id:"med-denial-code-map",cat:CAT,widget:"meddenialmap",name:"Denial to Code Worksheet (my own map)",
   desc:"Build your own map from denial reasons (CARC, RARC or free text) to the diagnosis codes, procedure codes, modifiers and checks you review. Starts empty, saved on this device, with a quick filter, an add-from-booklet picker, a 'when I see CO-50, show my list' view and JSON or CSV export and import.",
   mount:mountDenial});
  OUI.register({id:"med-booklet-print",cat:CAT,widget:"medbookletprint",name:"Printable Code Booklet Builder",
   desc:"Make a printable booklet from an ICD-10-CM chapter, a code range, your pinned codes or a search result. Choose A5, A4 or Letter, one or two columns, font size, whether to include descriptions and your notes, and a cover title. See an estimated page count, then print, save as PDF or download a PDF.",
   mount:mountPrint});
}
M.ready=function(){return ensureAll();};
M.searchUser=UC.search;
})(typeof window!=="undefined"?window:globalThis);

/* Medical Coding: ICD-10-CM tools first, because they are the most used. Runs once, after every Medical Coding tool has registered. */
(function(){
  try{
    var first=["med-cm-lookup","med-validator","med-icd-booklet","med-my-codebook","med-code-compare","med-7th-char","med-note-reader","med-multisheet-lookup","med-denial-decoder","med-835-reader"];
    var slots=[],list=[];
    TOOLS.forEach(function(t,i){if(t.cat==="Medical Coding"){slots.push(i);list.push(t);}});
    var rank=function(t){var k=first.indexOf(t.id);return k<0?first.length:k;};
    var sorted=list.map(function(t,i){return {t:t,i:i};}).sort(function(a,b){return rank(a.t)-rank(b.t)||a.i-b.i;}).map(function(x){return x.t;});
    slots.forEach(function(idx,j){TOOLS[idx]=sorted[j];});
  }catch(e){}
})();

//# sourceMappingURL=med-ri-d.js.map
