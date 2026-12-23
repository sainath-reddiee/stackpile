/* Stackpile tool: med-cm-lookup (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-cm-lookup",{id:"med-cm-lookup",cat:"Medical Coding",name:"ICD-10-CM Lookup (FY2027)",desc:"Search all 74,879 billable FY2027 diagnosis codes (plus 23,524 category headers) by code or by the words you would use in the Alphabetic Index — billable status, chapter, parent, 7th-character and POA flags on every result, version-stamped. Word search keeps numbers (type 2 ≠ type 1), expands common abbreviations (CKD, DM, HTN, MI…), requires every word to match, and ranks exact-phrase matches first.",
 sample:"E11.9",
 run:function(inp){
  return Promise.all([medLoad(__MEDDATA_1,"MED_CM27"),medLoad(__MEDDATA_5,"MED_POA27")]).then(function(){
   var idx=medCmIndex(),poa=new Set(window.MED_POA27.split(","));
   var q=(inp||"").trim();if(!q)throw new Error("Type a code (E11.9) or lookup words (type 2 diabetes with CKD).");
   var toks=q.split(/[\s,;]+/).filter(Boolean);
   var codeToks=toks.filter(function(t){return /^[A-Za-z][0-9]/.test(t);});
   if(toks.length>1&&codeToks.length===toks.length)
    throw new Error("That is "+toks.length+" codes (“"+toks.join("”, “")+"”) — this lookup takes ONE code or search words. To check a list use the Code Validator; to compare two use Code Compare (both in this category). Nothing was silently dropped.");
   var code=q.toUpperCase().replace(/[^A-Z0-9]/g,""),out=[MED_CM_STAMP,""];
   function detail(e){
    var d=medCmDetail(idx,poa,e);
    if(!e.b)d=d.replace(/^POA:.*$/m,"POA: not applicable to a header — POA indicators attach to billable codes only.");
    return d;
   }
   var SYN={ckd:["chronic","kidney"],dm:["diabetes"],htn:["hypertension"],mi:["myocardial","infarction"],copd:["chronic","obstructive","pulmonary"],chf:["heart","failure"],uti:["urinary","tract","infection"],gerd:["gastro","esophageal","reflux"],dvt:["deep","vein","thrombosis"],pe:["pulmonary","embolism"]};
   var STOP={with:1,and:1,of:1,the:1,a:1,an:1,in:1,on:1};
   function termSearch(query){
    var raw=query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    var words=[],expanded=[];
    raw.forEach(function(w){
     if(STOP[w])return;
     if(SYN[w]){expanded.push(w.toUpperCase()+" → "+SYN[w].join(" "));SYN[w].forEach(function(x){words.push(x);});}
     else words.push(w);
    });
    if(!words.length)return {hits:[],expanded:expanded,words:words};
    var phrase=raw.filter(function(w){return !STOP[w];}).join(" ");
    var hits=[];
    idx.list.forEach(function(e){
     var d=e.d.toLowerCase(),dtoks=d.split(/[^a-z0-9]+/).filter(Boolean);
     var ok=words.every(function(w){
      return dtoks.some(function(t){return t===w||(w.length>=4&&t.indexOf(w)===0);});
     });
     if(!ok)return;
     var score=0;
     if(phrase&&d.indexOf(phrase)>=0)score+=100;
     if(d.indexOf(phrase)===0)score+=50;
     hits.push({e:e,score:score});
    });
    hits.sort(function(a,b){
     return (b.score-a.score)||(a.e.d.length-b.e.d.length)||(a.e.c.length-b.e.c.length)||(a.e.c<b.e.c?-1:1);
    });
    return {hits:hits.map(function(h){return h.e;}),expanded:expanded,words:words};
   }
   function showHits(res){
    if(res.expanded.length)out.push("Abbreviation expanded: "+res.expanded.join(" · ")+" (descriptions spell these out).","");
    if(!res.hits.length){out.push("No FY2027 code description contains all those words ("+res.words.join(" + ")+"). Try fewer words, or the Alphabetic Index term for the condition.");return;}
    out.push(res.hits.length+" matches — every word required, exact-phrase matches first (first 25):");out.push("");
    res.hits.slice(0,25).forEach(function(e){out.push(medDot(e.c)+" — "+e.d+(e.b?"":"  [header — not billable]"));});
   }
   if(toks.length===1&&code.length>=3&&(/^[A-Z][0-9]/.test(code)||(toks[0]===toks[0].toUpperCase()&&/^[A-Z][A-Z0-9]*[0-9][A-Z0-9]*$/.test(code)))){
    if(idx.map[code])out.push(detail(idx.map[code]));
    else{
     var pref=idx.list.filter(function(e){return e.c.indexOf(code)===0;});
     if(pref.length){out.push(medDot(code)+" is not itself a code — "+pref.length+" FY2027 entries begin with it (first 25):");out.push("");pref.slice(0,25).forEach(function(e){out.push(medDot(e.c)+" — "+e.d+(e.b?"":"  [header — not billable]"));});}
     else out.push("⚠ "+medDot(code)+" is NOT an ICD-10-CM FY2027 code — no code in the file begins with it, so this is not a spelling variant to search by words. Check the characters and fiscal year; if you meant search words, type them as words (e.g. type 2 diabetes).");
    }
   }else showHits(termSearch(q));
   out.push("",MED_DISCLAIMER);return out.join("\n");
  });
 }});
