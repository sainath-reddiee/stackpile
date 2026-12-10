/* Stackpile tool: med-checklists (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-checklists",{id:"med-checklists",cat:"Medical Coding",name:"Documentation Checklists",desc:"Per-condition checklists for the diagnoses coders query most — what the note must actually say before the specific code is defensible: diabetes, sepsis, MI, heart failure, CKD, fractures (7th character), neoplasm, pregnancy and COVID-19. Written from the FY2027 Official Guidelines. No patient data — pick a condition, get the checklist.",
 sample:"",noInput:true,
 extras:'<label class="f" for="medCheck">Condition</label><select id="medCheck"><option value="diabetes">Diabetes mellitus</option><option value="sepsis">Sepsis &amp; severe sepsis</option><option value="mi">Myocardial infarction</option><option value="hf">Heart failure</option><option value="ckd">Chronic kidney disease</option><option value="fracture">Fractures — 7th character</option><option value="neoplasm">Neoplasm</option><option value="pregnancy">Pregnancy</option><option value="covid">COVID-19</option></select>',
 run:function(){
  var key=($("medCheck")&&$("medCheck").value)||"diabetes";
  var c=MED_CHECKLISTS[key];if(!c)throw new Error("Pick a condition.");
  var out=["Documentation checklist — "+c.title,"Written from the ICD-10-CM Official Guidelines for Coding and Reporting, FY2027 · bundled 9 Dec 2026",""];
  out.push("The note must support:");
  c.lines.forEach(function(l){out.push("  ☐ "+l);});
  out.push("","Codes this supports: "+c.codes);
  out.push("","If an item is missing, that is a provider query — do not infer it from labs, vitals or the medication list alone.");
  out.push("",MED_DISCLAIMER);return out.join("\n");
 }});
