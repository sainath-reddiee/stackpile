/* Stackpile tool: loan-compare (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("loan-compare",{id:"loan-compare",cat:"Money",name:"Loan Comparison",desc:"Two loan offers side by side on the number that matters: total interest. Same amount, different rate or tenure — see which one really costs less.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="lcpPA">Loan A: amount (₹)</label><input type="number" id="lcpPA" value="1000000" step="10000"></div><div><label class="f" for="lcpRA">Loan A: rate (% a year)</label><input type="number" id="lcpRA" value="9" step="0.1"></div><div><label class="f" for="lcpTA">Loan A: tenure (years)</label><input type="number" id="lcpTA" value="5" step="1"></div></div><div class="row"><div><label class="f" for="lcpPB">Loan B: amount (₹)</label><input type="number" id="lcpPB" value="1000000" step="10000"></div><div><label class="f" for="lcpRB">Loan B: rate (% a year)</label><input type="number" id="lcpRB" value="8.5" step="0.1"></div><div><label class="f" for="lcpTB">Loan B: tenure (years)</label><input type="number" id="lcpTB" value="5" step="1"></div></div>',
 noInput:true,
 run:function(){
   function loan(p,r,y){
     var n=Math.round(y*12),mr=r/1200,emi=mr>0?p*mr*Math.pow(1+mr,n)/(Math.pow(1+mr,n)-1):p/n;
     return {emi:emi,total:emi*n,interest:emi*n-p,n:n};
   }
   var PA=parseFloat($("lcpPA").value),RA=parseFloat($("lcpRA").value),TA=parseFloat($("lcpTA").value);
   var PB=parseFloat($("lcpPB").value),RB=parseFloat($("lcpRB").value),TB=parseFloat($("lcpTB").value);
   if(!(PA>0)||!(PB>0))throw new Error("Enter a loan amount above ₹0 for both loans.");
   if(!(RA>0)||!(RB>0))throw new Error("Enter a rate above 0% for both loans.");
   if(!(TA>0)||!(TB>0))throw new Error("Enter a tenure above 0 years for both loans.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var A=loan(PA,RA,TA),B=loan(PB,RB,TB),diff=A.interest-B.interest;
   var lines=["EMI = P x r x (1+r)^n / ((1+r)^n - 1), r = rate/1200, n = years x 12. Compare on total interest, not EMI alone.",
   "Loan A: "+fmt(PA)+" at "+RA+"% for "+TA+" years ("+A.n+" months)",
   "  EMI: "+fmt(A.emi)+" a month; total interest: "+fmt(A.interest)+"; total payable: "+fmt(A.total),
   "Loan B: "+fmt(PB)+" at "+RB+"% for "+TB+" years ("+B.n+" months)",
   "  EMI: "+fmt(B.emi)+" a month; total interest: "+fmt(B.interest)+"; total payable: "+fmt(B.total)];
   if(Math.abs(diff)<1)lines.push("Verdict: the two loans cost the same in interest.");
   else if(diff>0)lines.push("Verdict: Loan B costs "+fmt(diff)+" less in interest than Loan A.");
   else lines.push("Verdict: Loan A costs "+fmt(-diff)+" less in interest than Loan B.");
   lines.push("Note: processing fees, insurance bundling and foreclosure charges are not included. Add them to the total before you sign: a 'cheaper' rate with a big fee can still lose.");
   return lines.join("\n");
 }});
