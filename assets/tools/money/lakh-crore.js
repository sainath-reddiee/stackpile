/* Stackpile tool: lakh-crore (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("lakh-crore",{id:"lakh-crore",cat:"Money",name:"Lakh & Crore Converter",desc:"Convert between rupees, lakh, crore, thousand, million and billion — the Indian and international systems side by side, with the maths shown.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="lcA">Amount</label><input type="number" id="lcA" value="1.25" step="0.01"></div><div><label class="f" for="lcU">In</label><select id="lcU"><option value="crore" selected>Crore</option><option value="lakh">Lakh</option><option value="rupee">Rupees</option><option value="thousand">Thousand</option><option value="million">Million</option><option value="billion">Billion</option></select></div></div>',
 noInput:true,
 run:function(){
   var A=parseFloat($("lcA").value),U=($("lcU")&&$("lcU").value)||"crore";
   if(isNaN(A)||A<0)throw new Error("Enter an amount of 0 or more.");
   var mult={"rupee":1,"thousand":1000,"lakh":100000,"million":1000000,"crore":10000000,"billion":1000000000};
   var rupees=A*(mult[U]||1);
   function fmtR(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   function fmtN(x){return x.toLocaleString("en-IN",{maximumFractionDigits:4});}
   return ["Formula: 1 lakh = 100,000 rupees; 1 crore = 100 lakh = 10,000,000 rupees; 1 million = 10 lakh; 1 billion = 100 crore.",
   "Input: "+fmtN(A)+" "+U,
   "Rupees: "+fmtR(rupees),
   "Lakh: "+fmtN(rupees/100000)+" lakh",
   "Crore: "+fmtN(rupees/10000000)+" crore",
   "Thousand: "+fmtN(rupees/1000)+" thousand",
   "Million: "+fmtN(rupees/1000000)+" million",
   "Billion: "+fmtN(rupees/1000000000)+" billion"].join("\n");
 }});
