/* Stackpile tool: med-checklists (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-checklists",{id:"med-checklists",cat:"Medical Coding",name:"Documentation Checklists",desc:"Per-condition checklists for the diagnoses coders query most — what the note must actually say before the specific code is defensible: diabetes, sepsis, MI, heart failure, CKD, fractures (7th character), neoplasm, pregnancy and COVID-19 (9 conditions — a curated set, not every diagnosis). Written from the FY2027 Official Guidelines. Pick a condition, or search across all nine checklists. No patient data.",
 sample:"",noInput:true,
 extras:'<label class="f" for="medCheck">Condition</label><select id="medCheck"><option value="diabetes">Diabetes mellitus</option><option value="sepsis">Sepsis &amp; severe sepsis</option><option value="mi">Myocardial infarction</option><option value="hf">Heart failure</option><option value="ckd">Chronic kidney disease</option><option value="fracture">Fractures — 7th character</option><option value="neoplasm">Neoplasm</option><option value="pregnancy">Pregnancy</option><option value="covid">COVID-19</option></select><label class="f" for="medCheckQ">…or search all 9 checklists (optional — e.g. insulin, dialysis, trimester; clear it to go back to the picker)</label><input type="text" id="medCheckQ" placeholder="search words">',
 run:function(){
  var query=(($("medCheckQ")&&$("medCheckQ").value)||"").trim().toLowerCase();
  var head=["Documentation checklists — written from the ICD-10-CM Official Guidelines for Coding and Reporting, FY2027 · bundled 9 Dec 2026 · 9 curated conditions (diabetes, sepsis, MI, heart failure, CKD, fracture, neoplasm, pregnancy, COVID-19) — not an exhaustive diagnosis list",""];
  if(query){
   var words=query.split(/[^a-z0-9]+/).filter(function(w){return w.length>1;});
   var out=head.slice(),found=0;
   Object.keys(MED_CHECKLISTS).forEach(function(key){
    var c=MED_CHECKLISTS[key];
    var hay=(c.title+" "+c.codes+" "+c.lines.join(" ")).toLowerCase();
    if(!words.every(function(w){return hay.indexOf(w)>=0;}))return;
    var lines=c.lines.filter(function(l){var t=l.toLowerCase();return words.some(function(w){return t.indexOf(w)>=0;});});
    found++;
    out.push("── "+c.title+" ──");
    if(lines.length)lines.forEach(function(l){out.push("  ☐ "+l);});
    else out.push("  (match is in the title/codes line) Codes this supports: "+c.codes);
    out.push("");
   });
   if(!found)out.push("⚠ No checklist matches all of “"+query+"” across the 9 bundled conditions. Try fewer words, or pick a condition above — conditions outside the nine are not covered here and are not guessed at.");
   else out.push("Codes named in a checklist (E11.65, R65.21…) can be verified in the ICD-10-CM Lookup in this category — billable status, POA and 7th-character flags live there, against the FY2027 file.");
   out.push("",MED_DISCLAIMER);return out.join("\n");
  }
  var key=($("medCheck")&&$("medCheck").value)||"diabetes";
  var c=MED_CHECKLISTS[key];if(!c)throw new Error("Pick a condition.");
  var out=head.concat(["Documentation checklist — "+c.title,"","The note must support:"]);
  c.lines.forEach(function(l){out.push("  ☐ "+l);});
  out.push("","Codes this supports: "+c.codes);
  if(key==="fracture")out.push("Full fracture 7th-character set (the line above is the short form): A/B/C initial (closed / open I-II / open III), D routine healing, E/F/H open I-II subsequent (routine / delayed / nonunion), G delayed, J/M/N open III subsequent (routine / delayed / nonunion), K nonunion, P malunion, Q/R open malunion (I-II / III), S sequela. M80/M84 use A/D/G/K/P/S. The 7th Character Explainer in this category derives the exact valid set from the FY2027 file for the code you paste.");
  out.push("","Verify any code named above in the ICD-10-CM Lookup in this category before billing it.");
  out.push("","If an item is missing, that is a provider query — do not infer it from labs, vitals or the medication list alone.");
  out.push("",MED_DISCLAIMER);return out.join("\n");
 }});
