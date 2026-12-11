/* Stackpile tool: home-loan-eligibility (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("home-loan-eligibility",{id:"home-loan-eligibility",cat:"Money",name:"Home Loan Eligibility Calculator",desc:"How much home loan you can get from your income: the FOIR rule, your existing EMIs, the rate and tenure you enter — and the loan that EMI supports.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="hlI">Monthly income (₹)</label><input type="number" id="hlI" value="100000" step="1000"></div><div><label class="f" for="hlE">Existing EMIs a month (₹)</label><input type="number" id="hlE" value="0" step="100"></div><div><label class="f" for="hlR">Interest rate (% a year)</label><input type="number" id="hlR" value="8.5" step="0.1"></div><div><label class="f" for="hlT">Tenure (years)</label><input type="number" id="hlT" value="20" step="1"></div><div><label class="f" for="hlF">FOIR — max EMI as % of income</label><input type="number" id="hlF" value="50" step="1"></div></div>',
 noInput:true,
 run:function(){
   var I=parseFloat($("hlI").value),E=parseFloat($("hlE").value),R=parseFloat($("hlR").value),T=parseFloat($("hlT").value),F=parseFloat($("hlF").value);
   if(!(I>0))throw new Error("Enter a monthly income above ₹0.");
   if(isNaN(E)||E<0)throw new Error("Existing EMIs cannot be negative.");
   if(!(R>0))throw new Error("Enter an interest rate above 0%.");
   if(!(T>0))throw new Error("Enter a tenure above 0 years.");
   if(isNaN(F)||F<=0||F>90)throw new Error("FOIR must be between 1% and 90%.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var foirAmt=I*F/100,maxEmi=foirAmt-E;
   if(maxEmi<=0)throw new Error("Existing EMIs of "+fmt(E)+" already use up the whole FOIR share ("+fmt(foirAmt)+" at "+F+"% of income). No room for a new EMI until an old loan closes.");
   var r=R/1200,n=Math.round(T*12),loan=maxEmi*(Math.pow(1+r,n)-1)/(r*Math.pow(1+r,n)),totalInt=maxEmi*n-loan;
   return ["Formula: max EMI = income x FOIR% - existing EMIs; loan = EMI x ((1+r)^n - 1) / (r x (1+r)^n), r = rate/1200, n = years x 12.",
   "Monthly income: "+fmt(I),
   "FOIR share ("+F+"% of income): "+fmt(foirAmt),
   "Less existing EMIs: "+fmt(E),
   "Maximum EMI you can take: "+fmt(maxEmi),
   "Eligible home loan at "+R+"% for "+T+" years: "+fmt(loan),
   "Total interest over the tenure: "+fmt(totalInt),
   "Assumptions: rate "+R+"% is indicative — check your lender's actual rate. FOIR "+F+"% is a common bank ceiling, not a rule: banks also check credit score, age and the property value (they lend 75-90% of it). This is an estimate, not a sanction."].join("\n");
 }});
