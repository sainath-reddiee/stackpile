/* Stackpile tool: med-modifier-guide (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-modifier-guide",{id:"med-modifier-guide",cat:"Medical Coding",name:"Modifier Guide",desc:"Type a modifier (25, 59, XE, LT, A1…) or a comma list (25, 59): a paraphrased subset of CPT modifiers is explained in this hub's own words — what the modifier asserts and where audits bite (AMA descriptors are never reproduced, and the subset size is stated, not implied complete) — and all 389 HCPCS Level II modifiers show their official CMS descriptor from the January 2027 file. The X-modifiers (XE/XP/XS/XU) are HCPCS Level II and are labelled as such.",
 sample:"25",
 run:function(inp){
  return medLoad(__MEDDATA_6,"MED_HCPCS27").then(function(){
   var EXTRA={
   "32":["A service the payer or a regulation mandated (e.g. a required second opinion / mandated consult).","The mandate must be real and documented — who required it and why; it is not a synonym for 'referred'."],
   "33":["A preventive service — the visit's purpose was prevention, not treatment of a problem.","Payer preventive lists decide payment; a problem-oriented E/M on the same day needs its own separately identifiable documentation."],
   "47":["Anaesthesia provided by the surgeon who performed the procedure.","Rarely payable and heavily payer-dependent; local anaesthesia is normally bundled into the procedure already."],
   "62":["Two surgeons, each performing a distinct part of the same procedure as co-surgeons.","Both op notes must show distinct, necessary parts; each surgeon reports the same code with 62 — not the assistant-surgeon modifiers."],
   "66":["A surgical team — several physicians of different specialties working together on a complex procedure.","Needs a payer-approved team situation and documentation of each member's role; not for routine multi-surgeon cases (that is 62)."],
   "73":["An outpatient procedure discontinued before anaesthesia was given (facility reporting).","Facility-side modifier; the reason for discontinuation must be documented and beyond the patient's control in the relevant sense."],
   "74":["An outpatient procedure discontinued after anaesthesia was given / the procedure had started (facility reporting).","Facility-side modifier; expect payment based on the work actually done, with the stopping reason in the record."],
   "80":["An assistant surgeon was medically necessary for the procedure.","Payer assistant-at-surgery indicators decide payability code by code; 'was present' is not 'was necessary'."],
   "93":["Synchronous audio-only telemedicine — real-time audio interaction, no video.","Payer telehealth lists and POS pairing (02/10) decide payability; document why audio-only and that consent rules were met."],
   "95":["Synchronous audio-and-video telemedicine — real-time interactive audio and video.","The workhorse telehealth modifier; pair with the correct POS (02/10) per payer rules and document the modality."]};
   var XMODS={XE:1,XP:1,XS:1,XU:1};
   var CPT={};Object.keys(MED_CPT_MODS).forEach(function(k){CPT[k]=MED_CPT_MODS[k];});
   Object.keys(EXTRA).forEach(function(k){CPT[k]=EXTRA[k];});
   var mods=window.MED_HCPCS27.mods.map(function(r){var p=r.split("|");return {c:p[0],l:p[1]};});
   var modMap={};mods.forEach(function(m){modMap[m.c]=m;});
   var qRaw=(inp||"").trim().toUpperCase();if(!qRaw)throw new Error("Type a modifier — e.g. 25, 59, XE, LT, RT, A1 — or a list like 25, 59.");
   var toks=qRaw.split(/[\s,;]+/).filter(Boolean);
   var isList=toks.length>1&&toks.every(function(t){return /^[A-Z0-9]{2}$/.test(t);});
   var queries=isList?toks:[qRaw];
   var out=["Modifier data: "+Object.keys(CPT).length+" modifiers paraphrased in this hub's own words (a subset — AMA wording is copyrighted and is not reproduced) · all 389 HCPCS Level II modifiers verbatim from CMS, January 2027 file",""];
   if(isList)out.push("Decoding "+toks.length+" modifiers: "+toks.join(", "),"");
   queries.forEach(function(q,qi){
    if(qi>0)out.push("","────────","");
    var found=false;
    if(XMODS[q]){
     out.push(q+" — HCPCS Level II modifier (the X-modifiers are Level II, not CPT)");
     if(CPT[q]){out.push("What it asserts (paraphrased): "+CPT[q][0]);out.push("Audit watch: "+CPT[q][1]);}
     if(modMap[q])out.push("Official CMS descriptor: "+modMap[q].l);
     found=true;
    }else{
     if(CPT[q]){out.push(q+" — CPT modifier (paraphrased)");out.push("What it asserts: "+CPT[q][0]);out.push("Audit watch: "+CPT[q][1]);found=true;}
     if(modMap[q]){out.push("",q+" — HCPCS Level II modifier (official CMS descriptor)");out.push(modMap[q].l);found=true;}
    }
    if(!found&&/[A-Z]{3,}/.test(q)){
     var words=q.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>1;});
     var hits=mods.filter(function(m){var d=m.l.toLowerCase();return words.every(function(w){return d.indexOf(w)>=0;});});
     if(hits.length){out.push("Level II modifiers matching your words (first 10):");out.push("");hits.slice(0,10).forEach(function(m){out.push(m.c+" — "+m.l);});found=true;}
    }
    if(!found)out.push("⚠ No entry for “"+q+"” in the paraphrased CPT subset ("+Object.keys(CPT).length+" modifiers: "+Object.keys(CPT).sort().join(", ")+") or the CMS Level II modifier list. A two-character code is never word-searched against descriptors, so this is a genuine miss, not a substring accident. All 389 Level II modifiers are searchable by word (try 'left', 'dressing', 'oxygen').");
    if(q==="59")out.push("","Reminder: when an X-modifier (XE / XP / XS / XU) describes the situation, it is the more precise choice and the one auditors prefer.");
   });
   out.push("","NCCI note: whether a modifier may bypass a PTP edit depends on the edit's modifier indicator (0 = never, 1 = allowed when documented, 9 = edit deleted) in the current quarter's NCCI file — a pair checker is not bundled in this hub.");
   out.push("",MED_DISCLAIMER);return out.join("\n");
  });
 }});
