/* Stackpile tool: cash-counter (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cash-counter",{id:"cash-counter",cat:"Money",name:"Cash Denomination Counter",desc:"Count the cash in hand: how many notes and coins of each denomination, what each stack is worth, and the total — the till-count and wallet-count check.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ca500">₹500 notes</label><input type="number" id="ca500" value="2" step="1"></div><div><label class="f" for="ca200">₹200 notes</label><input type="number" id="ca200" value="1" step="1"></div><div><label class="f" for="ca100">₹100 notes</label><input type="number" id="ca100" value="3" step="1"></div><div><label class="f" for="ca50">₹50 notes</label><input type="number" id="ca50" value="2" step="1"></div></div><div class="row"><div><label class="f" for="ca20">₹20 notes</label><input type="number" id="ca20" value="1" step="1"></div><div><label class="f" for="ca10">₹10 notes / coins</label><input type="number" id="ca10" value="5" step="1"></div><div><label class="f" for="ca5">₹5 coins</label><input type="number" id="ca5" value="0" step="1"></div><div><label class="f" for="ca2">₹2 coins</label><input type="number" id="ca2" value="0" step="1"></div><div><label class="f" for="ca1">₹1 coins</label><input type="number" id="ca1" value="0" step="1"></div></div>',
 noInput:true,
 run:function(){
   var denoms=[[500,"ca500"],[200,"ca200"],[100,"ca100"],[50,"ca50"],[20,"ca20"],[10,"ca10"],[5,"ca5"],[2,"ca2"],[1,"ca1"]];
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var total=0,pieces=0,lines=["Count each denomination, multiply by its value, add them up."];
   denoms.forEach(function(d){
     var raw=$(d[1]).value,c=(raw===""||raw==null)?0:parseInt(raw,10);
     if(isNaN(c)||c<0)throw new Error("Counts cannot be negative: check the ₹"+d[0]+" field.");
     if(c>0){lines.push("₹"+d[0]+" x "+c+" = "+fmt(d[0]*c));total+=d[0]*c;pieces+=c;}
   });
   lines.push("Total pieces: "+pieces);
   lines.push("Total cash: "+fmt(total));
   lines.push("Note: ₹2,000 notes are not included — they were withdrawn from circulation.");
   return lines.join("\n");
 }});
