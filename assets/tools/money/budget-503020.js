/* Stackpile tool: budget-503020 (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("budget-503020",{id:"budget-503020",cat:"Money",name:"50/30/20 Budget Planner",desc:"Split your monthly take-home pay the 50/30/20 way: 50% needs, 30% wants, 20% savings and debt repayment — with monthly and daily figures.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="b5I">Monthly take-home pay (₹)</label><input type="number" id="b5I" value="100000" step="1000"></div></div>',
 noInput:true,
 run:function(){
   var I=parseFloat($("b5I").value);
   if(!(I>0))throw new Error("Enter a monthly take-home pay above ₹0.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var needs=I*0.5,wants=I*0.3,save=I*0.2;
   return ["Rule: 50% needs + 30% wants + 20% savings and debt repayment = 100% of take-home pay.",
   "Monthly take-home pay: "+fmt(I),
   "Needs (50%): "+fmt(needs)+" a month, about "+fmt(needs/30)+" a day — rent, groceries, bills, transport, EMIs for essentials.",
   "Wants (30%): "+fmt(wants)+" a month, about "+fmt(wants/30)+" a day — eating out, streaming, travel, upgrades.",
   "Savings and debt repayment (20%): "+fmt(save)+" a month, about "+fmt(save/30)+" a day — emergency fund, investments, extra EMI payments.",
   "Check: "+fmt(needs)+" + "+fmt(wants)+" + "+fmt(save)+" = "+fmt(I),
   "Note: 50/30/20 is a starting split, not a law. In a high-rent city, needs often run 60% or more: shrink wants first, protect the 20% savings line as far as you can."].join("\n");
 }});
