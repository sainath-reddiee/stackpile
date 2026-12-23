/* Stackpile tool: med-code-compare (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-code-compare",{id:"med-code-compare",cat:"Medical Coding",name:"Code Compare (ICD-10-CM)",desc:"Two diagnosis codes side by side — descriptions, billable status, chapter, parent, POA, 7th-character requirement and what sits under each — so 'which of these two?' is answered from the FY2027 tabular, not from memory. Paste two codes, one per line; extra codes are named as not compared, never silently dropped.",
 sample:"E11.65\nE11.22",
 run:function(inp){
  return Promise.all([medLoad(__MEDDATA_4,"MED_CM27"),medLoad(__MEDDATA_5,"MED_POA27")]).then(function(){
   var idx=medCmIndex(),poa=new Set(window.MED_POA27.split(","));
   var notes=[],codes=[];
   var lines=(inp||"").split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean);
   lines.forEach(function(line,i){
    var fields=line.split(/[\t;|]+/).map(function(f){return f.trim();}).filter(Boolean);
    var first=fields[0]||"";
    if(i===0&&!/^[A-Za-z][0-9]/.test(first)&&/\b(code|desc|description|diagnosis|dx|icd)\b/i.test(line)){
     notes.push("Header row skipped: “"+line+"”.");return;
    }
    if(fields.length>1){
     /* Spreadsheet row: first field is the code when it looks like one. */
     if(/^[A-Za-z][0-9]/.test(first)){codes.push(first);notes.push("Row “"+line+"”: compared the code in the first column ("+first+"); the rest of the row was not used.");}
     else line.split(/[\s,]+/).filter(Boolean).forEach(function(t){codes.push(t);});
    }else line.split(/[\s,]+/).filter(Boolean).forEach(function(t){codes.push(t);});
   });
   if(codes.length<2)throw new Error("Paste two diagnosis codes to compare (one per line)."+(notes.length?" "+notes.join(" "):""));
   var out=[MED_CM_STAMP,""];
   notes.forEach(function(n){out.push(n);});
   if(notes.length)out.push("");
   if(codes.length>2)out.push("⚠ You pasted "+codes.length+" codes. Only the first two ("+codes[0]+", "+codes[1]+") are compared below — NOT compared: "+codes.slice(2).join(", ")+". Run again with each pair, or use the Code Validator for a whole list.","");
   var raw=codes.slice(0,2);
   function seventhNote(e){
    if(e.b)return e.c.length===7?"7th character: present ("+e.c[6]+") — part of this billable code":"7th character: none — complete at "+e.c.length+" characters";
    var kids=idx.list.filter(function(k){return k.c.length>e.c.length&&k.c.indexOf(e.c)===0&&k.b;});
    var lens={};kids.forEach(function(k){lens[k.c.length]=1;});
    if(lens[7]&&Object.keys(lens).length===1)return "7th character: REQUIRED under this header";
    if(lens[7])return "7th character: required on some branches under this header";
    return "7th character: none required under this header";
   }
   function poaNote(e){return e.b?(poa.has(e.c)?"POA: exempt":"POA: indicator required"):"POA: n/a (header)";}
   var entries=raw.map(function(r){
     var code=r.toUpperCase().replace(/[^A-Z0-9]/g,""),e=idx.map[code];
     out.push("════════ "+(e?medDot(e.c):medDot(code))+" ════════");
     if(!e){out.push("NOT FOUND in ICD-10-CM FY2027 — check the characters, or it belongs to another fiscal year or code set.","");return null;}
     var d=medCmDetail(idx,poa,e);
     if(!e.b)d=d.replace(/^POA:.*$/m,"POA: not applicable to a header — POA indicators attach to billable codes only.");
     out.push(d);out.push("");
     return e;
   });
   var a=entries[0],b=entries[1];
   if(a&&b){
     out.push("── Side by side ──");
     out.push("Billable: "+(a.b?"yes":"no — header")+" vs "+(b.b?"yes":"no — header"));
     out.push(poaNote(a)+"  vs  "+poaNote(b));
     out.push(seventhNote(a)+"  vs  "+seventhNote(b));
     out.push("Specificity: "+a.c.length+" characters vs "+b.c.length+" characters");
     var ca=medChapter(a.c),cb=medChapter(b.c);
     if(ca&&cb)out.push(ca===cb?"Same chapter — the difference is specificity or a note, so read both Includes/Excludes in the tabular.":"Different chapters — these describe different conditions; the documentation decides which one the encounter supports.");
     if(a.c.indexOf(b.c)===0||b.c.indexOf(a.c)===0)out.push("One code sits directly under the other — never report both for the same condition; report the more specific one.");
   }
   out.push("",MED_DISCLAIMER);return out.join("\n");
  });
 }});
