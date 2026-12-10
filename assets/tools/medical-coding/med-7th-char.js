/* Stackpile tool: med-7th-char (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-7th-char",{id:"med-7th-char",cat:"Medical Coding",name:"7th Character Explainer",desc:"Paste a diagnosis code (or type 'fracture') and get what its 7th character means and which rules apply — the general A/D/S set, the fracture A/B/C/D/G/K/P/S set, placeholder x, and the fetus digits on O codes. The single most-missed character in ICD-10-CM, explained from the code you paste.",
 sample:"S52.502A",
 run:function(inp){
  var q=(inp||"").trim().toUpperCase();if(!q)throw new Error("Paste a code (S52.502A) or type “fracture”.");
  var GENERAL={A:"Initial encounter — the patient is receiving ACTIVE treatment (surgical treatment, ER encounter, evaluation and continuing treatment by the same or a different provider). Not simply 'the first visit'.",D:"Subsequent encounter — the healing/recovery phase after active treatment is finished (cast checks, medication adjustments, routine follow-up).",S:"Sequela — a late effect: the code is for the residual condition, sequenced AFTER the residual condition's own code (except where the code itself is the sequela combination)."};
  var FRAC={A:"Initial encounter, closed fracture.",B:"Initial encounter, open fracture type I or II (Gustilo).",C:"Initial encounter, open fracture type IIIA, IIIB or IIIC (Gustilo).",D:"Subsequent encounter, routine healing.",G:"Subsequent encounter, delayed healing.",K:"Subsequent encounter, nonunion.",P:"Subsequent encounter, malunion.",S:"Sequela."};
  var out=["7th characters — ICD-10-CM Official Guidelines, Section I.C.19 (injury) and the chapter-specific rules. The 7th character is part of the code: a code that requires one is invalid without it.",""];
  var code=q.replace(/[^A-Z0-9]/g,"");
  if(/^[A-Z][0-9]/.test(code)){
    var last=code.slice(-1),first=code[0];
    out.push("Your code: "+medDot(code));
    if(code.length===7){
      if((first==="S"||first==="T")&&FRAC[last]){out.push("7th character “"+last+"”: "+FRAC[last]);out.push("Note: whether the fracture table or the general table applies depends on the category — fracture categories (most S/T fracture codes, M80/M84) use the fracture set; other injury codes use A/D/S only. Check the tabular note at the category.");}
      else if(first==="O"&&/\d/.test(last)){out.push("7th character “"+last+"”: on Chapter 15 (O) codes the 7th character identifies the FETUS (0 = not applicable / single fetus, 1–5 = fetus 1–5, 9 = other fetus) — it is not an encounter character.");}
      else if(GENERAL[last]){out.push("7th character “"+last+"”: "+GENERAL[last]);}
      else out.push("7th character “"+last+"” — see the tables below; the category note in the tabular governs which set applies.");
    }else{
      out.push("This code is "+code.length+" characters. If its category requires a 7th character, the code is incomplete as pasted: add placeholder “x” in any empty position before the 7th (e.g. S06.0x0A) — a code must be exactly 7 characters when a 7th character applies.");
    }
    out.push("");
  }
  if(/fracture/i.test(q)||/^[ST]/.test(code)){
    out.push("── Fracture 7th characters (most fracture categories) ──");
    Object.keys(FRAC).forEach(function(k){out.push(k+" — "+FRAC[k]);});
    out.push("An unstated fracture defaults to displaced, and to closed — both defaults should be confirmed against the note before billing.","");
  }
  out.push("── General 7th characters (injuries, poisonings, most other categories that use one) ──");
  Object.keys(GENERAL).forEach(function(k){out.push(k+" — "+GENERAL[k]);});
  out.push("","Placeholder x: when a code has fewer than 6 characters but requires a 7th, fill the empty positions with “x” so the 7th character lands in the 7th position.");
  out.push("Where they apply: chiefly Chapter 19 (S and T codes) and the pathological/stress fracture codes in Chapter 13; Chapter 15 uses 7th characters for fetus identification instead.");
  out.push("",MED_DISCLAIMER);
  return out.join("\n");
 }});
