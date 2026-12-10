/* Stackpile tool: loan-payoff (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("loan-payoff",{id:"loan-payoff",cat:"Business & Finance",name:"Loan Payoff with Extra Payments",desc:"What an extra monthly payment really does to a loan: months saved, interest saved, and the balance year by year — simulated month by month at the loan's actual rate.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="lpPrincipal">Loan amount</label><input type="number" id="lpPrincipal" value="500000" min="1"></div><div><label class="f" for="lpRate">Interest rate (% / yr)</label><input type="number" id="lpRate" value="9" step="0.05" min="0"></div><div><label class="f" for="lpYears">Term (years)</label><input type="number" id="lpYears" value="5" min="1" max="40"></div></div><div class="row"><div><label class="f" for="lpExtra">Extra payment per month</label><input type="number" id="lpExtra" value="2000" min="0"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var P=gv("lpPrincipal"),rate=gv("lpRate"),years=gv("lpYears"),extra=gv("lpExtra");
  if(!(P>0)||!(years>=1))throw new Error("Enter a positive loan amount and a term of at least a year.");
  var r=rate/1200,n=Math.round(years*12);
  var emi=r>0?P*r/(1-Math.pow(1+r,-n)):P/n;
  function simulate(ex){
    var bal=P,totalInt=0,months=0,yearly=[];
    while(bal>0.005&&months<1200){
      var interest=bal*r;var pay=Math.min(emi+ex,bal+interest);var prin=pay-interest;
      if(prin<=0)throw new Error("The payment does not cover the monthly interest — check the rate and term.");
      bal-=prin;totalInt+=interest;months++;
      if(months%12===0||bal<=0.005)yearly.push([months,Math.max(0,bal)]);
    }
    return {months:months,totalInt:totalInt,yearly:yearly};
  }
  var base=simulate(0),withX=simulate(extra);
  function money(x){return "₹"+x.toLocaleString("en-IN",{maximumFractionDigits:2});}
  var out=["Loan: "+money(P)+" at "+rate+"% for "+years+" years · EMI "+money(emi)+(extra>0?" + extra "+money(extra):" (no extra payment)"),"",
  "On the plain schedule: "+base.months+" months, interest "+money(base.totalInt)+"."];
  if(extra>0)out.push("With the extra payment: "+withX.months+" months — "+(base.months-withX.months)+" months earlier — interest "+money(withX.totalInt)+".","Interest saved: "+money(base.totalInt-withX.totalInt)+".");
  out.push("","Balance with the plan above:");
  withX.yearly.forEach(function(y){out.push("  After month "+y[0]+": "+money(y[1]));});
  out.push("","Simulated monthly: interest on the opening balance, then the payment (EMI + extra) reduces the principal; the final payment is trimmed to the exact balance. Assumes the extra goes to principal every month and the rate never changes.");
  return out.join("\n");
 }});
