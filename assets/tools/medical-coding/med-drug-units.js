/* Stackpile tool: med-drug-units (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-drug-units",{id:"med-drug-units",cat:"Medical Coding",name:"HCPCS Drug Units Calculator",desc:"J-code billing units from the dose given: type the dose administered and the code's descriptor dose per unit (both in the same unit — mg, units, IU) and get the exact units, the whole units to bill, and the discarded amount for a single-dose vial, with the JW / JZ reminder.",
 sample:"25",
 extras:'<div class="row"><div><label class="f" for="medDuDesc">Descriptor dose per 1 billing unit (e.g. 10 for “injection, 10 mg”)</label><input type="number" id="medDuDesc" value="10" min="0" step="any"></div><div><label class="f" for="medDuVial">Single-dose vial size (optional — for the discarded amount)</label><input type="number" id="medDuVial" min="0" step="any" placeholder="e.g. 100"></div></div>',
 run:function(inp){
  var dose=parseFloat((inp||"").replace(/[^0-9.]/g,""));
  var desc=parseFloat(($("medDuDesc")&&$("medDuDesc").value)||"");
  var vial=parseFloat(($("medDuVial")&&$("medDuVial").value)||"");
  if(!(dose>0))throw new Error("Type the dose administered (a number, in the same unit as the descriptor).");
  if(!(desc>0))throw new Error("Set the descriptor dose per billing unit — it is in the HCPCS descriptor (e.g. “injection, 10 mg” means 10).");
  var exact=dose/desc,bill=Math.ceil(exact-1e-9);
  var out=["Dose administered: "+dose,"Descriptor: "+desc+" per billing unit","Exact units: "+(Math.round(exact*100)/100),"Units to bill: "+bill+" (units are reported as whole numbers — a fraction rounds up to the next whole unit)"];
  if(vial>0){
    if(vial<dose)out.push("","⚠ The vial size ("+vial+") is smaller than the dose ("+dose+") — more than one vial was used; enter the total vial content drawn from, or compute the discarded amount across all vials opened.");
    else{var waste=vial-dose;out.push("","Single-dose vial: "+vial,"Discarded: "+waste+(waste>0?" — report the discarded amount with modifier JW on its own line.":" — nothing was discarded: modifier JZ attests that no drug was discarded (required on the claim since July 2023)."));
    }
  }else out.push("","Add the single-dose vial size above to get the discarded amount and the JW / JZ line.");
  out.push("","Units describe the drug only — administration is billed separately with its own CPT. Verify the descriptor against the current HCPCS file (the HCPCS Lookup in this category) before billing: descriptors change, and a 1 mg vs 10 mg descriptor is a 10× billing error.");
  out.push("",MED_DISCLAIMER);
  return out.join("\n");
 }});
