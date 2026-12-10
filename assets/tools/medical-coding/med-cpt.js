/* Stackpile tool: med-cpt (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-cpt",{id:"med-cpt",cat:"Medical Coding",name:"CPT — Link-out & Your Licensed File",desc:"CPT codes and descriptions are the AMA's copyright and are never bundled here. Two lawful routes: look a code up on a licensed site (buttons below), or import YOUR OWN licensed CPT file — it is parsed on this device, kept in memory for this session only, never uploaded and never stored.",
 sample:"99213",
 extras:'<div class="row" style="margin-bottom:6px"><a class="act2" style="text-decoration:none;display:inline-block" href="https://www.findacode.com" target="_blank" rel="noopener">Find-A-Code ↗</a><a class="act2" style="text-decoration:none;display:inline-block" href="https://www.icd10data.com" target="_blank" rel="noopener">ICD10Data ↗</a><a class="act2" style="text-decoration:none;display:inline-block" href="https://www.aapc.com/codes/codify-shopping/" target="_blank" rel="noopener">Codify by AAPC ↗</a></div><label class="f" for="medCptFile">Your licensed CPT file (CSV or text: code, description — one code per line)</label><input type="file" id="medCptFile" accept=".csv,.txt,.tsv">',
 run:function(inp){
  var notice="CPT® is a registered trademark of the American Medical Association. This hub ships no CPT codes or descriptions, and claims no AMA endorsement.";
  var fileEl=$("medCptFile");
  function searchLoaded(q){
   var data=window._medCptByo,out=["Source: your licensed file “"+data.name+"” — imported this session, held in memory on this device only, never uploaded",""];
   var code=q.toUpperCase().replace(/[^A-Z0-9]/g,"");
   if(data.map[code]){out.push(code+" — "+data.map[code]);return out.join("\n");}
   var words=q.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>1;});
   var hits=data.list.filter(function(e){var d=e.d.toLowerCase();return words.every(function(w){return d.indexOf(w)>=0;});});
   if(!hits.length)out.push("No match in your file for “"+q+"”.");
   else{hits.slice(0,20).forEach(function(e){out.push(e.c+" — "+e.d);});if(hits.length>20)out.push("…and "+(hits.length-20)+" more — add more words to narrow it down.");}
   return out.join("\n");
  }
  if(fileEl&&fileEl.files&&fileEl.files[0]){
   var f=fileEl.files[0];
   return f.text().then(function(text){
    var map={},list=[];
    text.split(/\r?\n/).forEach(function(line){
     if(!line.trim())return;
     var parts=line.split(/\t|,|;|\|/);
     var code=(parts[0]||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
     var desc=parts.slice(1).join(", ").replace(/^"|"$/g,"").trim();
     if(/^\d{4,5}[A-Z]?$/.test(code)&&desc&&!map[code]){map[code]=desc;list.push({c:code,d:desc});}
    });
    if(!list.length)throw new Error("No CPT rows could be read from that file — expected one code per line: code, description (comma, tab, semicolon or pipe separated).");
    window._medCptByo={name:f.name,map:map,list:list};
    return [notice,"","Imported "+list.length.toLocaleString()+" codes from “"+f.name+"”. They stay in this tab's memory only — closing the tab removes them, and nothing was uploaded.","Now type a code (99213) or search words in the Input box and press Run to search your file."].join("\n");
   });
  }
  if(window._medCptByo)return searchLoaded((inp||"").trim()||"99213");
  return [notice,"","No CPT data is loaded, so “"+((inp||"").trim()||"99213")+"” cannot be looked up here yet. Your two routes:","1) Link out — use the Find-A-Code / ICD10Data / Codify buttons above this panel (they hold the AMA licence).","2) Bring your own file — if your practice holds a CPT licence, choose the file above (CSV: code, description) and press Run. It is parsed on this device and kept in memory for this session only.","Either way, this hub never ships, stores or transmits CPT descriptions."].join("\n");
 }});
