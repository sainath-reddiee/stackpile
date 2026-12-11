/* Stackpile tool: swp-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("swp-calc",{id:"swp-calc",cat:"Money",name:"SWP Calculator",desc:"How long a corpus lasts when you withdraw a fixed amount every month (Systematic Withdrawal Plan) — total withdrawn, what is left, and the month it runs out, if it does.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="swC">Corpus (₹)</label><input type="number" id="swC" value="5000000" step="10000"></div><div><label class="f" for="swW">Monthly withdrawal (₹)</label><input type="number" id="swW" value="40000" step="1000"></div><div><label class="f" for="swR">Expected return per year (%)</label><input type="number" id="swR" value="8" step="0.5"></div><div><label class="f" for="swY">Years of withdrawal</label><input type="number" id="swY" value="10" step="1"></div></div>',
 noInput:true,
 run:function(){
   var C=parseFloat($("swC").value),W=parseFloat($("swW").value),R=parseFloat($("swR").value),Y=parseFloat($("swY").value);
   if(!(C>0))throw new Error("Enter a corpus above ₹0.");
   if(!(W>0))throw new Error("Enter a monthly withdrawal above ₹0.");
   if(isNaN(R)||R<0)throw new Error("Expected return cannot be negative.");
   if(!(Y>0))throw new Error("Enter a period above 0 years.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var bal=C,mr=R/1200,months=Math.round(Y*12),tot=0,exhausted=0,i;
   for(i=0;i<months;i++){bal=bal*(1+mr)-W;tot+=W;if(bal<=0){exhausted=i+1;bal=0;break;}}
   var lines=["Formula, each month: balance = balance x (1 + return/1200) - withdrawal.",
   "Corpus: "+fmt(C)+"; withdrawal: "+fmt(W)+" a month; expected return: "+R+"% a year."];
   if(exhausted){
     var yrs=Math.floor(exhausted/12),mo=exhausted%12;
     lines.push("The corpus runs out in month "+exhausted+(yrs>0?" (about "+yrs+" year"+(yrs>1?"s":"")+(mo>0?" "+mo+" month"+(mo>1?"s":""):"")+")":"")+" — before the "+Y+" years you planned.");
     lines.push("Total withdrawn before it runs out: "+fmt(tot)+".");
     lines.push("To last the full "+Y+" years, lower the monthly withdrawal or raise the return assumption — check both before relying on this plan.");
   }else{
     lines.push("Total withdrawn over "+Y+" years: "+fmt(tot));
     lines.push("Corpus left after "+Y+" years: "+fmt(bal));
     lines.push("Monthly income of "+fmt(W)+" for "+Y+" years, and "+fmt(bal)+" still in hand.");
   }
   lines.push("Assumption: a steady "+R+"% every year, no tax, no fees. Real returns vary: a bad first few years shortens the corpus faster than this average suggests.");
   return lines.join("\n");
 }});
