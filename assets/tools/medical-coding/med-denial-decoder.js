/* Stackpile tool: med-denial-decoder (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-denial-decoder",{id:"med-denial-decoder",cat:"Medical Coding",name:"Denial Decoder (CARC / RARC)",desc:"Type the adjustment code from a remittance — CO-97, PR-1, OA-23 — and get what it means in plain words, the usual cause, and the next step. A curated, dated subset of the X12 lists (40 CARCs, 5 group codes, and the companion RARCs N30/N39 this tool references), not the full lists — the full current lists live with X12 and your payer.",
 sample:"CO-97",
 run:function(inp){
  var GROUPS={CO:["Contractual Obligation","The payer's contract with the provider absorbs this amount. It is NOT billed to the patient.","Write it off per contract — if the amount looks wrong, compare it against the contracted rate for the code, not against your charge."],
   PR:["Patient Responsibility","The amount is owed by the patient (deductible, coinsurance, copay, or a non-covered service the patient agreed to).","Bill the patient / secondary payer. Check for an ABN or signed waiver before writing anything off."],
   OA:["Other Adjustments","A bucket for adjustments that are not contractual and not patient responsibility — coordination of benefits and similar.","Read the RARC that travels with it; OA alone rarely tells the whole story."],
   PI:["Payer Initiated Reductions","The payer reduced payment on its own initiative (policy, bundling or review outcome).","Appeal with documentation if the reduction contradicts the policy or the record."],
   CR:["Correction and Reversal","A prior payment is being corrected or reversed.","Match it to the original claim it reverses before touching the balance."]};
  var CARC={1:"Deductible amount — the patient's deductible was applied.",2:"Coinsurance amount — the patient's share after the deductible.",3:"Co-payment amount — the fixed copay for the service.",4:"The procedure code is inconsistent with the modifier used, or a required modifier is missing.",5:"The procedure code is inconsistent with the place of service.",6:"The procedure code is inconsistent with the provider type or specialty.",11:"The diagnosis is inconsistent with the procedure.",12:"The diagnosis is inconsistent with the patient's age.",13:"The diagnosis is inconsistent with the patient's gender.",16:"Claim/service lacks information, or has a submission/billing error.",18:"Exact duplicate claim or service.",22:"This care may be covered by another payer — coordination of benefits.",23:"The impact of prior payer adjudication — the primary payer's payment and adjustments were applied.",24:"Charges are covered under a capitation agreement or managed care plan.",26:"Expenses incurred prior to coverage.",27:"Expenses incurred after coverage terminated.",29:"The time limit for filing has expired.",31:"Patient cannot be identified as our insured.",35:"Lifetime benefit maximum has been reached.",39:"Services denied at the time authorization / pre-certification was requested.",45:"Charge exceeds the fee schedule / maximum allowable or the contracted fee arrangement.",49:"Non-covered service: routine or preventive care where no exceptional conditions apply.",50:"Non-covered service: not deemed a medical necessity by the payer.",96:"Non-covered charge(s).",97:"The benefit for this service is included in the payment for another service or procedure that has already been adjudicated (bundling).",109:"Claim/service not covered by this payer or contractor — bill the appropriate payer.",119:"Benefit maximum for this time period or occurrence has been reached.",140:"Patient/insured health identification number and name do not match.",151:"The payer deems the information submitted does not support this many services (units).",167:"This diagnosis is not covered (not on the allowed list for this service).",170:"Payment is denied when the service is performed or billed by this type of provider.",177:"Patient has not met the eligibility requirements.",181:"Procedure code was invalid on the date of service.",182:"Procedure modifier was invalid on the date of service.",197:"Precertification / authorization / notification absent.",198:"Precertification / authorization exceeded.",204:"This service, equipment or drug is not covered under the patient's current benefit plan.",236:"This procedure code is not compatible with another procedure code on the same claim (an NCCI-style edit).",252:"An attachment or other documentation is required to adjudicate this claim/service.",B15:"This service requires a qualifying service or procedure to be received and covered; the qualifying service has not been received or adjudicated."};
  var NEXT={4:"Check the modifier pairing for the code (laterality, 25/59/XS, bilateral) and rebill corrected — do not just resubmit.",5:"Verify the POS code on the claim against where the service actually happened, then rebill corrected.",11:"Check the diagnosis pointers and medical necessity pairing; if the record supports a different diagnosis, query the provider rather than swapping codes.",16:"Find the companion RARC (N-codes) on the remit — it names the exact missing element. Fix and rebill; an appeal without the missing item goes nowhere.",18:"Pull the original claim's status before doing anything — if the original is still processing, wait; never rebill a third copy.",22:"Bill the other payer first, then resubmit with the primary EOB attached.",29:"Check the payer's timely-filing limit and your proof of original submission; appeal only with that proof.",45:"Expected on most contracted claims — confirm the allowed amount matches your contract, then write off the difference under CO.",49:"Check for an ABN / waiver on file; without one, the write-off is usually yours, not the patient's.",50:"Appeal with the clinical documentation that establishes necessity, or accept the write-off — rebilling the same claim unchanged changes nothing.",97:"Bundled into the primary procedure's payment. Bill separately only when a modifier the payer accepts (59/XS, 25 on an E/M) is genuinely supported by the record.",109:"Identify the correct payer (often Medicare vs Medicare Advantage, or the wrong clearinghouse route) and bill them; watch timely filing on the new claim.",151:"Compare units billed against the MUE for the code and the documented time/quantity; correct the units or document the excess.",181:"Re-check the code against the code set in force on the date of service — a code valid today may not have existed then.",197:"Check for a retro-authorization window with the payer; otherwise the write-off follows your contract and any patient waiver.",204:"Verify benefits for the specific code before the next visit; for this claim, check for an exception or a waiver.",252:"Send the requested documentation (operative note, invoice, records) through the payer's attachment route and reference the claim number.",B15:"Find or bill the qualifying primary service first — this code does not pay alone."};
  var RARC={N30:"Patient ineligible for this service (companion detail: eligibility for this specific service was not met).",N39:"Procedure code is not compatible with the place of service reported (companion detail to a POS mismatch — see CARC 5)."};
  var q=(inp||"").trim().toUpperCase();if(!q)throw new Error("Type a code from the remit — e.g. CO-97, PR-1, OA-23, N30 — a list like CO-97, PR-1, or a word like “duplicate”.");
  var stamp="Denial Decoder — curated subset of the X12 CARC/RARC lists (40 CARCs · 5 group codes · RARCs N30/N39), paraphrased · bundled 9 Dec 2026. X12 updates these lists about three times a year and this subset is not the full list — the current X12 lists and your payer's remit advice are the final word on a specific claim.";
  function decodeOne(tok){
   var lines=[];
   if(RARC[tok]){
    lines.push(tok+" — RARC (remittance advice remark code, paraphrased): "+RARC[tok]);
    lines.push("RARCs travel with a CARC + group code and add the detail the CARC leaves out — decode the whole trio from the remit line, not the RARC alone.");
    return lines;
   }
   var mB=tok.match(/^([A-Z])(\d{1,3})$/);
   if(mB&&CARC[mB[1]+mB[2]]){
    lines.push(mB[1]+mB[2]+" — "+CARC[mB[1]+mB[2]]);
    lines.push("This reason travels with a group code (usually CO or PR) that decides who absorbs it — decode the pair together.");
    if(NEXT[mB[1]+mB[2]])lines.push("Next step: "+NEXT[mB[1]+mB[2]]);
    return lines;
   }
   var m=tok.match(/^([A-Z]{2})[-\s]?([A-Z]?\d{1,3})$/);
   if(m&&GROUPS[m[1]]&&(CARC[m[2]]||CARC[m[1]+m[2]])){
    var g=GROUPS[m[1]],meaning=CARC[m[2]]||CARC[m[1]+m[2]];
    lines.push(m[1]+"-"+m[2]);
    lines.push("Group — "+g[0]+": "+g[1]);
    lines.push("Reason: "+meaning);
    lines.push("Next step: "+(NEXT[m[2]]||NEXT[m[1]+m[2]]||g[2]));
    lines.push("Common companion RARCs: N30 (patient ineligible for this service), N39 (procedure code is not compatible with the place of service) — type either here to decode it.");
    return lines;
   }
   if(m&&GROUPS[m[1]]){
    lines.push("⚠ The reason code "+m[2]+" is NOT in this curated subset — its meaning is not guessed at here. Check the current X12 CARC list or your payer's remit guide for "+m[1]+"-"+m[2]+" before acting on it.");
    lines.push("What IS known — group "+m[1]+" ("+GROUPS[m[1]][0]+"): "+GROUPS[m[1]][1]);
    lines.push("Group-level handling only (confirm once you have the reason's meaning): "+GROUPS[m[1]][2]);
    return lines;
   }
   if(/^[A-Z]\d{1,3}$/.test(tok)||/^[A-Z]{2}[-\s]?[A-Z]?\d{1,3}$/.test(tok)){
    lines.push("⚠ “"+tok+"” is not in this curated subset (40 CARCs · RARCs N30/N39) — no meaning is guessed at. Check the current X12 CARC/RARC lists or your payer's remit guide.");
    return lines;
   }
   return null;
  }
  var toks=q.split(/[,;]+/).map(function(t){return t.trim();}).filter(Boolean);
  var isCodeList=toks.length>0&&toks.every(function(t){return /^[A-Z]{1,2}[-\s]?[A-Z]?\d{1,3}$/.test(t);});
  var out=[stamp,""];
  if(isCodeList){
   toks.forEach(function(tok,i){
    if(i>0)out.push("","────────","");
    var lines=decodeOne(tok.replace(/\s+/g,""));
    if(lines)lines.forEach(function(l){out.push(l);});
    else out.push("⚠ “"+tok+"” could not be decoded — check it against the remit line.");
   });
   out.push("",MED_DISCLAIMER);return out.join("\n");
  }
  var words=q.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>2;});
  var hits=Object.keys(CARC).filter(function(k){var t=CARC[k].toLowerCase();return words.length&&words.every(function(w){return t.indexOf(w)>=0;});});
  if(hits.length){out.push("Matches in the subset (all words must match):");hits.slice(0,10).forEach(function(k){out.push(k+" — "+CARC[k]);});}
  else out.push("⚠ No match for “"+q+"” in the curated subset. Type the full group+reason as it appears on the remit (e.g. CO-97), a companion RARC (N30, N39), or check the current X12 list for codes outside the subset — nothing outside the subset is guessed at.");
  out.push("",MED_DISCLAIMER);return out.join("\n");
 }});
