/* Stackpile tool: med-cpt (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-cpt",{id:"med-cpt",cat:"Medical Coding",name:"CPT — Link-out & Your Licensed File",desc:"CPT codes and descriptions are the AMA's copyright and are never bundled here. Two lawful routes: look a code up on a licensed site (buttons below), or import YOUR OWN licensed CPT file — it is parsed on this device, kept in memory for this session only, never uploaded and never stored.",
 sample:"99213",
 extras:'<div class="row" style="margin-bottom:6px"><a class="act2" style="text-decoration:none;display:inline-block" href="https://www.findacode.com" target="_blank" rel="noopener">Find-A-Code ↗</a><a class="act2" style="text-decoration:none;display:inline-block" href="https://www.icd10data.com" target="_blank" rel="noopener">ICD10Data ↗</a><a class="act2" style="text-decoration:none;display:inline-block" href="https://www.aapc.com/codes/codify-shopping/" target="_blank" rel="noopener">Codify by AAPC ↗</a></div><label class="f" for="medCptFile">Your licensed CPT file (CSV or text: code, description — one code per line)</label><input type="file" id="medCptFile" accept=".csv,.txt,.tsv">',
 run:function(inp){
  var notice="CPT® is a registered trademark of the American Medical Association. This hub ships no CPT codes or descriptions, and claims no AMA endorsement.";
  var fileEl=$("medCptFile");
  var q=(inp||"").trim();
  function searchLoaded(query){
   var data=window._medCptByo,out=["Source: your licensed file “"+data.name+"” — imported this session, held in memory on this device only, never uploaded",""];
   if(!query){out.push("Type a code (99213) or search words in the Input box and press Run to search your file — no code is assumed for you.");return out.join("\n");}
   var code=query.toUpperCase().replace(/[^A-Z0-9]/g,"");
   if(data.map[code]){out.push(code+" — "+data.map[code]);return out.join("\n");}
   var words=query.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>1;});
   var hits=data.list.filter(function(e){var d=e.d.toLowerCase();return words.length&&words.every(function(w){return d.indexOf(w)>=0;});});
   if(!hits.length)out.push("No match in your file for “"+query+"”.");
   else{hits.slice(0,20).forEach(function(e){out.push(e.c+" — "+e.d);});if(hits.length>20)out.push("…and "+(hits.length-20)+" more — add more words to narrow it down.");}
   return out.join("\n");
  }
  function parseRow(line){
   /* Quote-aware split on the first separator that appears outside quotes. */
   var seps="\t;|,",sep=null,i,ch,inQ=false;
   for(i=0;i<line.length;i++){ch=line[i];
    if(ch==='"'){if(inQ&&line[i+1]==='"'){i++;continue;}inQ=!inQ;continue;}
    if(!inQ&&seps.indexOf(ch)>=0){sep=ch;break;}
   }
   if(!sep)return [line.trim()];
   var parts=[],cur="";inQ=false;
   for(i=0;i<line.length;i++){ch=line[i];
    if(ch==='"'){if(inQ&&line[i+1]==='"'){cur+='"';i++;continue;}inQ=!inQ;continue;}
    if(ch===sep&&!inQ){parts.push(cur);cur="";continue;}
    cur+=ch;
   }
   parts.push(cur);
   return parts.map(function(x){return x.trim();});
  }
  var f=fileEl&&fileEl.files&&fileEl.files[0];
  var fileKey=f?(f.name+"|"+f.size+"|"+(f.lastModified||"")):null;
  if(f&&window._medCptByo&&window._medCptByo.fileKey===fileKey){
   /* Same file still selected after import: Run means SEARCH, not re-import. */
   return searchLoaded(q);
  }
  if(f){
   return f.text().then(function(text){
    var map={},list=[],skipped=0,dupes=0,hcpcsLike=0,headerSkipped=false;
    text.split(/\r?\n/).forEach(function(line,li){
     if(!line.trim())return;
     var parts=parseRow(line);
     var code=(parts[0]||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
     var desc=parts.slice(1).join(", ").trim();
     if(li===0&&!/^\d/.test(code)&&/code|desc/i.test(line)){headerSkipped=true;return;}
     if(/^[A-Z]\d{4}$/.test(code)){hcpcsLike++;skipped++;return;}
     if(!(/^(\d{5}|\d{4}[A-Z])$/.test(code)&&desc)){skipped++;return;}
     if(map[code]){dupes++;return;}
     map[code]=desc;list.push({c:code,d:desc});
    });
    if(!list.length)throw new Error("No CPT rows could be read from that file — expected one code per line: code, description (5-digit code, or 4 digits + letter for Category II/III; comma, tab, semicolon or pipe separated). "+skipped+" row(s) did not match that shape.");
    var replaced=window._medCptByo?window._medCptByo.name:null;
    window._medCptByo={name:f.name,map:map,list:list,fileKey:fileKey};
    var lines=[notice,"","Imported "+list.length.toLocaleString()+" codes from “"+f.name+"”"+(replaced?" (replacing the previously imported “"+replaced+"”)":"")+". They stay in this tab's memory only — closing the tab removes them, and nothing was uploaded."];
    if(headerSkipped)lines.push("Header row skipped.");
    if(dupes)lines.push(dupes+" duplicate code row(s) ignored — the first description for each code was kept.");
    if(skipped)lines.push(skipped+" row(s) skipped as not CPT-shaped"+(hcpcsLike?" ("+hcpcsLike+" of them looked like HCPCS Level II codes — letter + 4 digits — which belong in the HCPCS Lookup, not here)":"")+". The imported count above is CPT rows only.");
    lines.push("Now type a code (99213) or search words in the Input box and press Run to search your file — pressing Run again searches; it does not re-import the same file.");
    return lines.join("\n");
   });
  }
  if(window._medCptByo)return searchLoaded(q);
  return [notice,"","No CPT data is loaded"+(q?", so “"+q+"” cannot be looked up here yet":", and no code was typed — nothing is assumed for you")+". Your two routes:","1) Link out — use the Find-A-Code / ICD10Data / Codify buttons above this panel (they hold the AMA licence).","2) Bring your own file — if your practice holds a CPT licence, choose the file above (CSV: code, description) and press Run. It is parsed on this device and kept in memory for this session only.","Either way, this hub never ships, stores or transmits CPT descriptions."].join("\n");
 }});
