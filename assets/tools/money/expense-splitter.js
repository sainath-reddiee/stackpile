/* Stackpile tool: expense-splitter (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("expense-splitter",{id:"expense-splitter",cat:"Money",name:"Group Expense Splitter",desc:"Split a bill evenly, tip included: each person's exact share, rounded up to whole rupees, and what the rounding adds — so nobody argues over the last rupee.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="esT">Total bill (₹)</label><input type="number" id="esT" value="2500" step="10"></div><div><label class="f" for="esTip">Tip (%)</label><input type="number" id="esTip" value="10" step="1"></div><div><label class="f" for="esN">People splitting</label><input type="number" id="esN" value="5" step="1"></div></div>',
 noInput:true,
 run:function(){
   var T=parseFloat($("esT").value),Tip=parseFloat($("esTip").value),N=parseInt($("esN").value,10);
   if(!(T>0))throw new Error("Enter a bill total above ₹0.");
   if(isNaN(Tip)||Tip<0)throw new Error("Tip cannot be negative.");
   if(!(N>=2))throw new Error("Splitting needs at least 2 people.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   function fmt2(x){return "₹"+(Math.round(x*100)/100).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
   var tipAmt=T*Tip/100,grand=T+tipAmt,exact=grand/N,rounded=Math.ceil(exact),over=rounded*N-grand;
   var lines=["Formula: total = bill + tip; each share = total / people.",
   "Bill: "+fmt(T),
   "Tip ("+Tip+"%): "+fmt(tipAmt),
   "Total to split: "+fmt(grand)+" between "+N+" people",
   "Exact share each: "+fmt2(exact),
   "Rounded-up share each: "+fmt(rounded)];
   if(over>0)lines.push("Rounding adds "+fmt(over)+" in total — the group overpays by that much, so the payer keeps the change or the extra goes to the tip.");
   else lines.push("The total splits exactly: no rounding needed.");
   lines.push("Settle by UPI: each person pays "+fmt(rounded)+" to the one who paid the bill.");
   return lines.join("\n");
 }});
