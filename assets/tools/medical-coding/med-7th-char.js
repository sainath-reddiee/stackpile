/* Stackpile tool: med-7th-char (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-7th-char",{id:"med-7th-char",cat:"Medical Coding",name:"7th Character Explainer",desc:"Paste a diagnosis code (or type 'fracture') and get what its 7th character means — checked against the FY2027 ICD-10-CM file, with the valid 7th-character set derived from the code's own siblings in that file: the general A/D/S set, the full 16-character fracture set (A/B/C/D/E/F/G/H/J/K/M/N/P/Q/R/S, incl. M80/M84), placeholder x, and the fetus digits on O codes. A complete billable code is told no 7th character applies; an invalid code fails loudly instead of being guessed at.",
 sample:"S52.502A",
 run:function(inp){
  var q=(inp||"").trim().toUpperCase();if(!q)throw new Error("Paste a code (S52.502A) or type “fracture”.");
  var GENERAL={A:"Initial encounter — the patient is receiving ACTIVE treatment (surgical treatment, ER encounter, evaluation and continuing treatment by the same or a different provider). Not simply 'the first visit'.",D:"Subsequent encounter — the healing/recovery phase after active treatment is finished (cast checks, medication adjustments, routine follow-up).",S:"Sequela — a late effect: the code is for the residual condition, sequenced AFTER the residual condition's own code (except where the code itself is the sequela combination)."};
  var FRAC={A:"Initial encounter, closed fracture.",B:"Initial encounter, open fracture type I or II (Gustilo).",C:"Initial encounter, open fracture type IIIA, IIIB or IIIC (Gustilo).",D:"Subsequent encounter, routine healing.",E:"Subsequent encounter, open fracture type I or II, routine healing.",F:"Subsequent encounter, open fracture type I or II, delayed healing.",G:"Subsequent encounter, delayed healing.",H:"Subsequent encounter, open fracture type I or II, nonunion.",J:"Subsequent encounter, open fracture type IIIA/B/C, routine healing.",K:"Subsequent encounter, nonunion.",M:"Subsequent encounter, open fracture type IIIA/B/C, delayed healing.",N:"Subsequent encounter, open fracture type IIIA/B/C, nonunion.",P:"Subsequent encounter, malunion.",Q:"Subsequent encounter, open fracture type I or II, malunion.",R:"Subsequent encounter, open fracture type IIIA/B/C, malunion.",S:"Sequela."};
  function meaning(ch,isFrac,isO){
   if(isO&&/\d/.test(ch))return "Fetus identification on Chapter 15 (O) codes: 0 = not applicable / single fetus, 1–5 = fetus 1–5, 9 = other fetus — it is not an encounter character.";
   if(isFrac&&FRAC[ch])return FRAC[ch];
   if(GENERAL[ch])return GENERAL[ch];
   if(FRAC[ch])return FRAC[ch];
   return "Category-specific 7th character — its meaning is defined by the tabular note at this category (e.g. a stage or trimester digit); it is not part of the general A/D/S or fracture sets, so check the tabular rather than guessing.";
  }
  function tables(showFrac){
   var t=[];
   if(showFrac){
    t.push("── Fracture 7th characters (full set — traumatic fractures; M80/M84 use the A/D/G/K/P/S subset) ──");
    Object.keys(FRAC).forEach(function(k){t.push(k+" — "+FRAC[k]);});
    t.push("An unstated fracture defaults to displaced, and to closed — both defaults should be confirmed against the note before billing.","");
   }
   t.push("── General 7th characters (injuries, poisonings, most other categories that use one) ──");
   Object.keys(GENERAL).forEach(function(k){t.push(k+" — "+GENERAL[k]);});
   t.push("","Placeholder x: when a code has fewer than 6 characters but requires a 7th, fill the empty positions with “x” so the 7th character lands in the 7th position (e.g. S06.0x0A).");
   t.push("Where they apply: chiefly Chapter 19 (S and T codes) and the pathological/stress fracture codes M80/M84 in Chapter 13; Chapter 15 uses 7th characters for fetus identification instead.");
   return t;
  }
  var head=["7th characters — ICD-10-CM Official Guidelines, Section I.C.19 (injury) and the chapter-specific rules · "+MED_CM_STAMP,"The 7th character is part of the code: a code that requires one is invalid without it.",""];
  if(/^FRACTURE$/.test(q.replace(/[^A-Z]/g,""))&&!/^[A-Z][0-9]/.test(q)){
   return head.concat(tables(true),"",MED_DISCLAIMER).join("\n");
  }
  var code=q.replace(/[^A-Z0-9]/g,"");
  if(!/^[A-Z][0-9][A-Z0-9]*$/.test(code)||code.length<3||code.length>7)
   throw new Error("“"+q+"” is not an ICD-10-CM code shape (letter, digit, then up to 5 more characters — e.g. S52.502A), so no 7th character can be explained for it. Paste one diagnosis code, or type “fracture” for the fracture table.");
  return medLoad(__MEDDATA_1,"MED_CM27").then(function(){
   var idx=medCmIndex(),e=idx.map[code],out=head.slice();
   /* Valid 7th set derived from the dataset: billable 7-char siblings sharing
      the first 6 characters (for a header, its 7-char billable children). */
   function seventhSet(prefix){
    var set={};
    idx.list.forEach(function(k){if(k.b&&k.c.length===7&&k.c.indexOf(prefix)===0)set[k.c[6]]=1;});
    return Object.keys(set).sort();
   }
   function classify(set,first,prefix){
    var isO=first==="O"&&set.some(function(c){return /\d/.test(c);});
    var isFrac=/^(M80|M84)/.test(prefix||"")||set.some(function(c){return "BCEFHJMNQR".indexOf(c)>=0;});
    return {isO:isO,isFrac:isFrac};
   }
   if(!e){
    /* Loud fail — but still show the valid set under the 6-char stem if there is one. */
    out.push("⚠ "+medDot(code)+" is NOT a valid FY2027 ICD-10-CM code — it is not in the FY2027 file, so no meaning is assigned to its last character. Check the characters and the fiscal year.");
    var stem=code.length===7?code.slice(0,6):code;
    var set0=seventhSet(stem);
    if(idx.map[stem]&&set0.length){
     var cl0=classify(set0,code[0],stem);
     out.push("","Under "+medDot(stem)+" ("+idx.map[stem].d+") the valid 7th characters in FY2027 are: "+set0.join(", ")+".");
     set0.forEach(function(c){out.push("  "+c+" — "+meaning(c,cl0.isFrac,cl0.isO));});
    }
    out.push("");return out.concat(tables(!!(idx.map[stem]&&set0.length&&cl0.isFrac)),"",MED_DISCLAIMER).join("\n");
   }
   out.push("Your code: "+medDot(e.c)+" — "+e.d);
   if(e.b&&e.c.length<7){
    out.push("Status: complete, billable FY2027 code. No 7th character applies to this code — do not add a placeholder x or a 7th character; report it exactly as "+medDot(e.c)+".");
    out.push("");return out.concat(tables(false),"",MED_DISCLAIMER).join("\n");
   }
   if(e.b&&e.c.length===7){
    var set=seventhSet(e.c.slice(0,6)),cl=classify(set,e.c[0],e.c),last=e.c[6];
    out.push("Status: billable FY2027 code, 7 characters.");
    out.push("7th character “"+last+"”: "+meaning(last,cl.isFrac,cl.isO));
    if(cl.isFrac)out.push("This is a fracture category — the fracture table below applies (not the general A/D/S table).");
    else if(cl.isO)out.push("This is a Chapter 15 code — the 7th character identifies the fetus, not the encounter.");
    else if(set.every(function(c){return "ADS".indexOf(c)>=0;}))out.push("This category uses the general A/D/S set only — it is not a fracture category, whatever chapter it sits in.");
    out.push("Valid 7th characters under "+medDot(e.c.slice(0,6))+" in the FY2027 file (derived from its billable siblings): "+set.join(", ")+".");
    out.push("");return out.concat(tables(cl.isFrac),"",MED_DISCLAIMER).join("\n");
   }
   /* Header: does it require a 7th? */
   var kids=idx.list.filter(function(k){return k.c.length>e.c.length&&k.c.indexOf(e.c)===0;});
   var billKids=kids.filter(function(k){return k.b;});
   var lens={};billKids.forEach(function(k){lens[k.c.length]=1;});
   var setH=seventhSet(e.c.length===6?e.c:e.c),clH=classify(setH,e.c[0],e.c);
   /* seventhSet(prefix) with a shorter prefix collects every 7-char descendant's 7th — only
      meaningful as "the set" when all billable descendants are 7 chars. */
   out.push("Status: NOT billable — a category header. Code to the highest specificity under it.");
   if(billKids.length&&Object.keys(lens).length===1&&lens[7]){
    out.push("7th character: REQUIRED — every billable code under "+medDot(e.c)+" runs to 7 characters; the shorter form is never reported.");
    if(e.c.length===6){
     out.push("Valid 7th characters here in the FY2027 file: "+setH.join(", ")+".");
     setH.forEach(function(c){out.push("  "+c+" — "+meaning(c,clH.isFrac,clH.isO));});
    }else{
     out.push("Build the code to 6 characters first (placeholder x in any empty position), then add the 7th character from the set at that stem — paste the 6-character stem here to see its exact valid set.");
    }
    if(clH.isFrac)out.push("This is a fracture category — the fracture table below applies.");
   }else if(lens[7]){
    out.push("Some branches under "+medDot(e.c)+" require a 7th character and some are complete shorter — the branch you code to decides. Paste the 6-character stem of your branch here to see its exact valid 7th-character set.");
   }else{
    out.push("No 7th character is required under "+medDot(e.c)+" — its billable codes are complete at "+Object.keys(lens).sort().join("/")+" characters. Do not add a placeholder x or a 7th character.");
   }
   out.push("");return out.concat(tables(clH.isFrac),"",MED_DISCLAIMER).join("\n");
  });
 }});
