/* Stackpile tool: nps-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("nps-calc",{id:"nps-calc",cat:"Money",name:"NPS Calculator",desc:"NPS corpus projection with the lump-sum and annuity split at exit, and the monthly pension it buys.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="npM">Monthly contribution (Rs)</label><input type="number" id="npM" value="10000"></div><div><label class="f" for="npY">Years to age 60</label><input type="number" id="npY" value="25"></div><div><label class="f" for="npR">Expected return (% p.a.)</label><input type="number" id="npR" value="10" step="0.5"></div><div><label class="f" for="npL">Lump sum at exit (%)</label><select id="npL"><option value="60">60% lump sum, 40% annuity</option><option value="80">80% lump sum, 20% annuity</option></select></div><div><label class="f" for="npA">Annuity rate (% p.a.)</label><input type="number" id="npA" value="6" step="0.5"></div></div>',
 noInput:true,
 run:function(){
   var M=parseFloat($("npM").value),y=parseFloat($("npY").value),ret=(parseFloat($("npR").value)||0)/100,lump=parseInt($("npL").value,10),ann=(parseFloat($("npA").value)||0)/100;
   if(!M||M<=0)throw new Error("Enter a monthly contribution above zero.");
   if(!y||y<=0||y>45)throw new Error("Enter years to age 60 between 1 and 45.");
   if(ret<=0)throw new Error("Enter an expected return above zero.");
   if(ann<=0)throw new Error("Enter an annuity rate above zero.");
   var i=ret/12,n=Math.round(y*12),corpus=M*((Math.pow(1+i,n)-1)/i)*(1+i),inv=M*n,lumpAmt=corpus*lump/100,annAmt=corpus-lumpAmt,taxFree=Math.min(lumpAmt,corpus*0.6),pension=annAmt*ann/12;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: corpus = monthly contribution x (((1 + r/12)^n - 1) / (r/12)) x (1 + r/12), compounded monthly. At exit the corpus splits into a lump sum and an annuity that pays a monthly pension.",
   "  Monthly contribution: "+inr(M),
   "  Years:                "+y+" ("+n+" months)",
   "  Expected return:      "+(ret*100).toFixed(1)+"% p.a. (an assumption, not a promise - NPS is market-linked)",
   "  Total contributed:    "+inr(inv),
   "  Growth:               "+inr(corpus-inv),
   "  CORPUS AT 60:         "+inr(corpus),
   "  Lump sum ("+lump+"%):        "+inr(lumpAmt)+" (tax-free up to 60% of the corpus: "+inr(taxFree)+")",
   "  Annuity amount ("+(100-lump)+"%):  "+inr(annAmt),
   "  Monthly pension at "+(ann*100).toFixed(1)+"% annuity rate: "+inr(pension)+" (taxed as income when received)",
   "",
   "Exit rules: under the PFRDA rules amended in Dec 2025, non-government subscribers may take up to 80% as a lump sum with at least 20% in an annuity; government subscribers stay at up to 60% lump sum and at least 40% annuity. Only the first 60% of the corpus is tax-free as a lump sum. Annuity rates are set by the insurer at retirement, so the pension is an estimate.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
