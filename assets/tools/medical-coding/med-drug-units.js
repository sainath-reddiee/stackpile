/* Stackpile tool: med-drug-units (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-drug-units",{id:"med-drug-units",cat:"Medical Coding",name:"HCPCS Drug Units Calculator",desc:"J-code billing units from the dose given: type the dose administered and the code's descriptor dose per unit (both in the same unit — mg, units, IU) and get the exact units, the whole units to bill, the discarded amount AND the JW units for a single-dose vial, with the JW / JZ reminder. Numbers are parsed strictly — a sign, an exponent or a typo stops the calculation instead of being silently reinterpreted as a different dose.",
 sample:"25",
 extras:'<div class="row"><div><label class="f" for="medDuDesc">Descriptor dose per 1 billing unit (e.g. 10 for “injection, 10 mg”)</label><input type="number" id="medDuDesc" value="10" min="0" step="any"></div><div><label class="f" for="medDuVial">Single-dose vial size (optional — total content of vial(s) opened, for the discarded amount)</label><input type="number" id="medDuVial" min="0" step="any" placeholder="e.g. 100"></div></div><label class="f" for="medDuMulti"><input type="checkbox" id="medDuMulti"> This is a multi-dose vial (JW / JZ do not apply)</label>',
 run:function(inp){
  function strictNum(raw,label,required){
   var s=String(raw==null?"":raw).trim();
   if(!s){if(required)throw new Error("Type "+label+" (a plain number, in the same unit as the descriptor).");return null;}
   if(!/^\d+(\.\d+)?$/.test(s))throw new Error("“"+s+"” is not a plain positive number for "+label+" — signs, exponents (1e3), commas and letters are not accepted, because silently reinterpreting them would change the dose. Retype it as digits only (e.g. 25 or 2.5).");
   var n=parseFloat(s);
   if(!(n>0))throw new Error(label+" must be greater than zero — got “"+s+"”.");
   return n;
  }
  function fmt(n){return String(Math.round(n*10000)/10000);}
  var dose=strictNum(inp,"the dose administered",true);
  var desc=strictNum($("medDuDesc")&&$("medDuDesc").value,"the descriptor dose per billing unit",true);
  var vial=strictNum($("medDuVial")&&$("medDuVial").value,"the vial size",false);
  var multi=!!($("medDuMulti")&&$("medDuMulti").checked);
  var exact=dose/desc,bill=Math.ceil(exact-1e-9);
  var out=["Dose administered (as parsed — confirm this is what you meant): "+fmt(dose),
   "Descriptor: "+fmt(desc)+" per billing unit",
   "Exact units: "+fmt(exact),
   "Units to bill (administered): "+bill+" (units are reported as whole numbers — a fraction rounds up to the next whole unit)"];
  if(multi){
   out.push("","Multi-dose vial: modifier JW (discarded drug) and JZ (no discard) apply to single-dose vials only — do not report either for a multi-dose vial, and do not bill for drug that was not administered from it.");
  }else if(vial!==null){
   if(vial<dose)throw new Error("The vial content ("+fmt(vial)+") is smaller than the dose administered ("+fmt(dose)+") — that cannot come out of those vial(s). Enter the TOTAL content of all single-dose vials opened (e.g. two 100 mg vials = 200), then Run again.");
   var waste=vial-dose;
   var vialUnits=vial/desc;
   out.push("","Single-dose vial content opened: "+fmt(vial)+" (= "+fmt(vialUnits)+" billing units of drug in total)");
   if(waste>0){
    var jwExact=waste/desc,jwUnits=Math.ceil(jwExact-1e-9);
    out.push("Discarded amount: "+fmt(waste)+" (same unit as the dose)");
    out.push("JW units to bill: "+jwUnits+" — report modifier JW with "+jwUnits+" UNITS on its own line. Do NOT enter the discarded amount ("+fmt(waste)+") as units; that overbills by the descriptor size.");
    out.push("Reconciliation: "+bill+" administered units + "+jwUnits+" JW units = "+(bill+jwUnits)+" units, against "+fmt(vialUnits)+" units of vial content. Rounding each line up can make the total exceed the vial content by less than one unit per line — if a payer caps total units at vial content, follow that payer's JW rounding rule.");
   }else{
    out.push("Discarded: 0 — nothing was discarded: modifier JZ attests that no drug was discarded (required on the claim since July 2023). No JW line.");
   }
  }else out.push("","Add the single-dose vial size above to get the discarded amount and the JW units (or tick multi-dose vial — JW/JZ do not apply there).");
  out.push("","Units describe the drug only — administration is billed separately with its own CPT. Verify the descriptor against the current HCPCS file (the HCPCS Lookup in this category) before billing: descriptors change, and a 1 mg vs 10 mg descriptor is a 10× billing error. Dose, descriptor and vial must all be in the SAME unit (mg vs mcg is another 1,000× trap) — this tool cannot check that for you.");
  out.push("","Drug-unit rules: CMS JW/JZ policy for single-dose vials · bundled 9 Dec 2026 — payer JW rounding and wastage policies vary; check the payer's current policy.",MED_DISCLAIMER);
  return out.join("\n");
 }});
