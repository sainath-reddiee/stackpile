/* Stackpile tool: rd-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("rd-calc",{id:"rd-calc",cat:"Money",name:"RD Calculator",desc:"Post Office 5-year Recurring Deposit maturity: monthly deposits compounding quarterly at the notified rate.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rdM">Monthly deposit (Rs)</label><input type="number" id="rdM" value="5000"></div><div><label class="f" for="rdY">Years</label><input type="number" id="rdY" value="5"></div><div><label class="f" for="rdR">Rate (% p.a.)</label><input type="number" id="rdR" value="6.7" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var M=parseFloat($("rdM").value),y=parseFloat($("rdY").value),r=(parseFloat($("rdR").value)||0)/100;
   if(!M||M<=0)throw new Error("Enter a monthly deposit above zero.");
   if(!y||y<=0||y>10)throw new Error("Enter a term between 1 and 10 years (post office RD is 5 years).");
   if(r<=0)throw new Error("Enter an interest rate above zero.");
   var i=r/4,n=4*y,mat=M*((Math.pow(1+i,n)-1)/(1-Math.pow(1+i,-1/3))),inv=M*12*y;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: maturity = monthly deposit x ((1 + r/4)^(4 x years) - 1) / (1 - (1 + r/4)^(-1/3)), quarterly compounding.",
   "  Monthly deposit: "+inr(M),
   "  Term:            "+y+" years ("+Math.round(12*y)+" deposits)",
   "  Rate:            "+(r*100).toFixed(1)+"% p.a., compounded quarterly",
   "  Total invested:  "+inr(inv),
   "  Interest earned: "+inr(mat-inv),
   "  MATURITY VALUE:  "+inr(mat),
   "",
   "Rate used: "+(r*100).toFixed(1)+"% - the 5-year Post Office RD rate notified for 1 Apr to 30 Jun 2026 (Finance Ministry OM dated 30 Mar 2026). The post office RD term is 5 years; it can be extended.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
