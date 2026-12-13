/* Stackpile tool: offer-ctc-inhand-comparator (IT & Workplace, Career). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("offer-ctc-inhand-comparator",{id:"offer-ctc-inhand-comparator",cat:"IT & Workplace",name:"Offer / CTC In-Hand Comparator",desc:"Career: compare two offers by guaranteed monthly in-hand first — fixed, variable at risk, benefits that never reach your bank, joining bonus and deductions, component by component.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ocCurrency">Currency</label><select id="ocCurrency"><option value="INR">₹ Indian rupee (lakh-style grouping)</option><option value="USD">$ US dollar</option><option value="EUR">€ Euro</option><option value="GBP">£ Pound</option></select></div><div><label class="f" for="ocCurrent">Your current monthly in-hand (optional, 0 to skip)</label><input type="number" id="ocCurrent" value="0" min="0"></div></div><div class="row"><div><label class="f" for="oaName">Offer A — name</label><input type="text" id="oaName" value="Offer A"></div><div><label class="f" for="obName">Offer B — name</label><input type="text" id="obName" value="Offer B"></div></div><div class="row"><div><label class="f" for="oaFixed">A: fixed pay per year</label><input type="number" id="oaFixed" value="1800000" min="0"></div><div><label class="f" for="obFixed">B: fixed pay per year</label><input type="number" id="obFixed" value="2000000" min="0"></div></div><div class="row"><div><label class="f" for="oaVar">A: variable / bonus per year (at risk)</label><input type="number" id="oaVar" value="300000" min="0"></div><div><label class="f" for="obVar">B: variable / bonus per year (at risk)</label><input type="number" id="obVar" value="0" min="0"></div></div><div class="row"><div><label class="f" for="oaProb">A: expected variable payout %</label><input type="number" id="oaProb" value="70" min="0" max="100"></div><div><label class="f" for="obProb">B: expected variable payout %</label><input type="number" id="obProb" value="100" min="0" max="100"></div></div><div class="row"><div><label class="f" for="oaBen">A: benefits in CTC per year (employer PF, gratuity, insurance)</label><input type="number" id="oaBen" value="200000" min="0"></div><div><label class="f" for="obBen">B: benefits in CTC per year</label><input type="number" id="obBen" value="100000" min="0"></div></div><div class="row"><div><label class="f" for="oaJoin">A: one-time joining bonus (year 1 only)</label><input type="number" id="oaJoin" value="100000" min="0"></div><div><label class="f" for="obJoin">B: one-time joining bonus (year 1 only)</label><input type="number" id="obJoin" value="0" min="0"></div></div><div class="row"><div><label class="f" for="oaPf">A: your PF / retirement deduction per year</label><input type="number" id="oaPf" value="21600" min="0"></div><div><label class="f" for="obPf">B: your PF / retirement deduction per year</label><input type="number" id="obPf" value="21600" min="0"></div></div><div class="row"><div><label class="f" for="oaTax">A: your estimated income tax per year</label><input type="number" id="oaTax" value="150000" min="0"></div><div><label class="f" for="obTax">B: your estimated income tax per year</label><input type="number" id="obTax" value="210000" min="0"></div></div><div class="row"><div><label class="f" for="oaOther">A: other monthly deductions (professional tax, etc.)</label><input type="number" id="oaOther" value="200" min="0"></div><div><label class="f" for="obOther">B: other monthly deductions</label><input type="number" id="obOther" value="200" min="0"></div></div><p class="mono">On-device only — offer numbers never leave the browser. Tax is YOUR estimate: this tool does arithmetic, not tax advice, and tax slabs change. Benefits inside CTC (employer PF, gratuity, insurance premiums) are real value but they are not monthly in-hand, so they are shown separately, never blended in.</p>',
 noInput:true,
 run:function(){
  var cur=($("ocCurrency")&&$("ocCurrency").value)||"INR";
  var SYM={INR:"₹",USD:"$",EUR:"€",GBP:"£"};var sym=SYM[cur]||"";
  function money(x){var r=Math.round(x);var s=Math.abs(r).toLocaleString(cur==="INR"?"en-IN":"en-US");
    return (r<0?"-":"")+sym+s;}
  function num(id,label,max){var v=parseFloat($(id).value);if(!isFinite(v))throw new Error(label+" must be a number (enter 0 if it does not apply).");
    if(v<0)throw new Error(label+" cannot be negative.");if(max!==undefined&&v>max)throw new Error(label+" must be at most "+max+".");return v;}
  function offer(p,label){
    var o={name:($(p+"Name").value||"").trim()||label,
      fixed:num(p+"Fixed",label+" fixed pay"),variable:num(p+"Var",label+" variable pay"),
      prob:num(p+"Prob",label+" expected variable payout %",100),benefits:num(p+"Ben",label+" benefits"),
      joining:num(p+"Join",label+" joining bonus"),pf:num(p+"Pf",label+" PF deduction"),
      tax:num(p+"Tax",label+" estimated tax"),otherMonthly:num(p+"Other",label+" other monthly deductions")};
    if(o.fixed<=0)throw new Error(label+": fixed pay must be above 0 — an offer with no fixed component is not comparable this way.");
    o.ctc=o.fixed+o.variable+o.benefits;
    o.deductions=o.pf+o.tax+o.otherMonthly*12;
    o.guaranteedAnnual=o.fixed-o.deductions;
    o.inHand=o.guaranteedAnnual/12;
    o.expectedVariable=o.variable*o.prob/100;
    o.expectedMonthly=(o.guaranteedAnnual+o.expectedVariable)/12;
    o.maxMonthly=(o.guaranteedAnnual+o.variable)/12;
    o.year1Cash=o.guaranteedAnnual+o.expectedVariable+o.joining;
    o.steadyCash=o.guaranteedAnnual+o.expectedVariable;
    return o;}
  var A=offer("oa","Offer A"),B=offer("ob","Offer B");
  var current=num("ocCurrent","Current monthly in-hand");
  function block(o){
    return ["=== "+o.name+" ===",
    "CTC = fixed "+money(o.fixed)+" + variable "+money(o.variable)+" + benefits "+money(o.benefits)+" = "+money(o.ctc),
    "Guaranteed cash (fixed only) = "+money(o.fixed)+" per year; variable "+money(o.variable)+" is at risk and usually paid once a year, not monthly",
    "Monthly gross on fixed = "+money(o.fixed)+" / 12 = "+money(o.fixed/12),
    "Deductions per year = PF "+money(o.pf)+" + estimated tax "+money(o.tax)+" + other "+money(o.otherMonthly)+" x 12 ("+money(o.otherMonthly*12)+") = "+money(o.deductions),
    "Guaranteed annual in-hand = "+money(o.fixed)+" - "+money(o.deductions)+" = "+money(o.guaranteedAnnual),
    ">> GUARANTEED MONTHLY IN-HAND = "+money(o.guaranteedAnnual)+" / 12 = "+money(o.inHand),
    "Expected variable at "+o.prob+"% payout = "+money(o.variable)+" x "+o.prob+"% = "+money(o.expectedVariable)+" (spread monthly equivalent "+money(o.expectedMonthly)+", but expect it as a lump sum)",
    "If variable pays 100%: monthly equivalent = "+money(o.maxMonthly)+"; if it pays 0%: "+money(o.inHand)+" — plan rent and EMIs on the 0% number",
    "Year-1 cash (guaranteed + expected variable + joining "+money(o.joining)+") = "+money(o.year1Cash),
    "Steady-state yearly cash (no joining bonus) = "+money(o.steadyCash),
    o.benefits>0?"Benefits "+money(o.benefits)+" sit inside CTC but never reach your bank monthly — value them, do not spend them.":"No benefits component entered.",
    o.deductions>o.fixed?"WARNING: deductions exceed fixed pay — check the tax/PF figures, in-hand would be negative.":""].filter(Boolean).join("\n");}
  var winner=A.inHand===B.inHand?null:(A.inHand>B.inHand?A:B);
  var loser=winner===A?B:A;
  var diff=Math.abs(A.inHand-B.inHand);
  var out=["Offer comparison — monthly in-hand first, CTC last",""];
  if(winner)out.push("VERDICT: "+winner.name+" pays "+money(diff)+" more guaranteed in-hand every month ("+money(winner.inHand)+" vs "+money(loser.inHand)+"), which is "+money(diff*12)+" a year you can actually plan on."+
    (winner.ctc<loser.ctc?" Note the trap: "+loser.name+" has the higher CTC ("+money(loser.ctc)+" vs "+money(winner.ctc)+") but less of it reaches your bank — variable and benefits inflate CTC without raising monthly in-hand.":""));
  else out.push("VERDICT: guaranteed monthly in-hand is identical ("+money(A.inHand)+"). Decide on variable upside, benefits, role and growth — not CTC.");
  if(current>0){out.push("Against your current "+money(current)+"/month: "+A.name+" is "+money(A.inHand-current)+"/month ("+Math.round((A.inHand/current-1)*100)+"%); "+B.name+" is "+money(B.inHand-current)+"/month ("+Math.round((B.inHand/current-1)*100)+"%).");}
  out.push("",block(A),"",block(B),"",
    "=== Side by side ===",
    "Measure                       "+A.name+"        "+B.name,
    "Guaranteed monthly in-hand    "+money(A.inHand)+"        "+money(B.inHand),
    "Expected monthly equivalent   "+money(A.expectedMonthly)+"        "+money(B.expectedMonthly),
    "Max monthly equivalent        "+money(A.maxMonthly)+"        "+money(B.maxMonthly),
    "Year-1 cash                   "+money(A.year1Cash)+"        "+money(B.year1Cash),
    "Steady yearly cash            "+money(A.steadyCash)+"        "+money(B.steadyCash),
    "CTC (headline, least useful)  "+money(A.ctc)+"        "+money(B.ctc),
    "","=== Variable sensitivity (monthly equivalent) ===",
    A.name+": 0% payout "+money(A.inHand)+" · 50% "+money((A.guaranteedAnnual+A.variable*0.5)/12)+" · 100% "+money(A.maxMonthly),
    B.name+": 0% payout "+money(B.inHand)+" · 50% "+money((B.guaranteedAnnual+B.variable*0.5)/12)+" · 100% "+money(B.maxMonthly),
    "","Before deciding, confirm in writing: variable payout timing and eligibility (joining mid-cycle often prorates or excludes), joining-bonus clawback period, notice period, and whether benefits like gratuity are inside the CTC you were quoted.",
    "Limits: tax and PF are your inputs, not computed slabs; HRA exemption, regime choice, stock/ESOP value and shift allowances are not modelled — add stock as variable with an honest payout % if you must compare it, and remember unvested stock is worth zero until it vests.");
  return out.join("\n");
 }});
