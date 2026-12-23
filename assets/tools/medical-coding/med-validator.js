/* Stackpile tool: med-validator (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-validator",{id:"med-validator",cat:"Medical Coding",name:"Code Validator (ICD-10-CM)",desc:"Paste a list of diagnosis codes — each is checked against FY2027: exists? billable or just a header? 7th character required (on all branches, or only some)? POA-exempt? An optional date of service is checked against the FY2027 window. Diagnoses only — CPT/HCPCS-style codes in the list are called out as procedures, not misreported as invalid diagnoses. Duplicates are de-duplicated and very long lists are capped, both loudly.",
 sample:"E11.9\nI10\nS52.502A\nA00",
 extras:'<label class="f" for="medDos">Date of service (optional — checked against the FY2027 window only; never stored)</label><input type="date" id="medDos">',
 run:function(inp){
  return Promise.all([medLoad(__MEDDATA_2,"MED_CM27"),medLoad(__MEDDATA_5,"MED_POA27")]).then(function(){
   var idx=medCmIndex(),poa=new Set(window.MED_POA27.split(","));
   /* Children index built ONCE (prefix → count + billable lengths), cached on
      window: header checks are O(1) lookups, not a 98k scan per header. */
   if(!window._medCmKids){
    var kids={};
    idx.list.forEach(function(k){
     for(var len=3;len<k.c.length;len++){
      var p=k.c.slice(0,len),rec=kids[p]||(kids[p]={n:0,lens:{}});
      rec.n++;if(k.b)rec.lens[k.c.length]=1;
     }
    });
    window._medCmKids=kids;
   }
   var notes=[],rawAll=[];
   (inp||"").split(/\r?\n/).forEach(function(line,i){
    var t=line.trim();if(!t)return;
    if(i===0&&!/^[A-Za-z][0-9]/.test(t)&&/\b(code|desc|description|diagnosis|dx|icd)\b/i.test(t)&&t.split(/[\s,;\t]+/).filter(Boolean).every(function(w){return !/^[A-Za-z][0-9]/.test(w);})){
     notes.push("Header row skipped: “"+t+"”.");return;
    }
    t.split(/[\s,;]+/).filter(Boolean).forEach(function(tok){rawAll.push(tok);});
   });
   if(!rawAll.length)throw new Error("Paste at least one diagnosis code.");
   var seen={},raw=[],dupes=0;
   rawAll.forEach(function(r){
    var key=r.toUpperCase().replace(/[^A-Z0-9]/g,"");
    if(seen[key]){dupes++;return;}
    seen[key]=1;raw.push(r);
   });
   var CAP=500,notChecked=0;
   if(raw.length>CAP){notChecked=raw.length-CAP;raw=raw.slice(0,CAP);}
   var out=[MED_CM_STAMP,""];
   notes.forEach(function(n){out.push(n);});
   if(dupes)out.push("De-duplicated: "+dupes+" duplicate entr"+(dupes===1?"y":"ies")+" removed — each distinct code is checked once below.");
   if(notChecked)out.push("⚠ List capped at "+CAP+" distinct codes: "+notChecked+" further code(s) were NOT checked. Split the list and Run again for the rest.");
   if(notes.length||dupes||notChecked)out.push("");
   var dos=($("medDos")&&$("medDos").value)||"";
   if(dos&&(dos<"2026-10-01"||dos>"2027-09-30"))out.push("⚠ Date of service "+dos+" falls OUTSIDE FY2027 (1 Oct 2026 – 30 Sep 2027). The checks below are against FY2027 only — validate this list against the fiscal year that covers the DOS.","");
   var ok=0,bad=0;
   raw.forEach(function(r){
    var code=r.toUpperCase().replace(/[^A-Z0-9]/g,"");
    if(/^\d{4,5}[A-Z]?$/.test(code)){out.push(r+" — looks like a procedure code (CPT style), not an ICD-10-CM diagnosis. This validator checks diagnoses only.");bad++;return;}
    var e=idx.map[code];
    if(/^[A-Z]\d{4}$/.test(code)&&r.indexOf(".")<0){
     /* Letter + 4 digits with no decimal is format-ambiguous: J1100 is a
        HCPCS Level II shape AND dots to ICD-10-CM J11.00; E1165 dots to
        E11.65. Never silently pick the diagnosis reading. */
     var icd=e?(medDot(e.c)+" ("+e.d+(e.b?", billable":", category header — not billable")+")"):"no ICD-10-CM code "+medDot(code)+" in FY2027";
     out.push(code+" — ⚠ AMBIGUOUS, not checked as either: as HCPCS Level II it is a procedure code (check it in the HCPCS Lookup in this category); dotted as ICD-10-CM it reads "+icd+". Re-run with the dot ("+medDot(code)+") if you mean the diagnosis, or check "+code+" in HCPCS Lookup if you mean the procedure.");bad++;return;
    }
    if(!e&&!/^[A-Z][0-9]/.test(code)){out.push("“"+r+"” — not an ICD-10-CM code shape (letter, digit, then up to 5 more characters). Check for a stray word or a header row in the paste.");bad++;return;}
    if(!e){out.push(medDot(code)+" — NOT FOUND in ICD-10-CM FY2027. Check the characters, or it may belong to another fiscal year or code set.");bad++;return;}
    if(e.b){
     out.push(medDot(e.c)+" — "+e.d+"\n  ✓ Exists · ✓ Billable · POA: "+(poa.has(e.c)?"exempt":"indicator required")+" · "+medChapter(e.c));ok++;
    }else{
     var rec=window._medCmKids[e.c]||{n:0,lens:{}};
     var lens=Object.keys(rec.lens);
     var msg="  ✗ NOT billable — category header with "+rec.n+" codes under it.";
     if(rec.lens[7]&&lens.length===1)msg+=" A 7th character is required — every billable code under here is 7 characters.";
     else if(rec.lens[7])msg+=" Code to the highest specificity under it — note some branches under here require a 7th character and some are complete shorter, so the branch decides.";
     else msg+=" Code to the highest specificity under it.";
     out.push(medDot(e.c)+" — "+e.d+"\n"+msg);bad++;
    }
   });
   out.push("","Checked "+raw.length+" distinct codes: "+ok+" billable, "+bad+" needing attention."+(notChecked?" ("+notChecked+" more not checked — see cap note above.)":""));
   out.push("Not checked here: CC/MCC status (the MS-DRG tables are not bundled in this build) and Includes/Excludes1 conflicts between code pairs.");
   out.push("",MED_DISCLAIMER);return out.join("\n");
  });
 }});
