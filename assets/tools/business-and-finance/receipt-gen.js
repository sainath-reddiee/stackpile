/* Stackpile tool: receipt-gen (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("receipt-gen",{id:"receipt-gen",cat:"Business & Finance",name:"Receipt Generator",desc:"A till-style text receipt from item lines — store name, tax line, cash tendered and change — monospace, ready to paste or print.",
 sample:"Coffee | 2 | 150\nSandwich | 1 | 220",
 extras:'<div class="row"><div><label class="f" for="rcStore">Store / seller name</label><input type="text" id="rcStore" value="RECEIPT"></div><div><label class="f" for="rcTax">Tax (%)</label><input type="number" id="rcTax" value="0" step="0.5"></div><div><label class="f" for="rcCash">Cash tendered (₹, blank = exact)</label><input type="number" id="rcCash" placeholder="500"></div></div>',
 run:function(inp){
   var lines=inp.split("\n").filter(function(l){return l.trim();}),sub=0,rows=[];
   lines.forEach(function(l){var p=l.split("|").map(function(x){return x.trim();});var qty=parseFloat(p[1])||1,rate=parseFloat(p[2])||0,amt=qty*rate;sub+=amt;var name=(p[0]+" x"+qty);rows.push(name.padEnd(24," ")+"₹"+amt.toLocaleString("en-IN"));});
   if(!rows.length)throw new Error("Add item lines: Item | Qty | Price");
   var tax=sub*(parseFloat(($("rcTax")&&$("rcTax").value)||"0")/100),total=sub+tax;
   var store=((($("rcStore")&&$("rcStore").value)||"RECEIPT").trim()||"RECEIPT").toUpperCase();
   var bar="=".repeat(34),out=[bar,store.padStart(Math.floor((34+store.length)/2)," "),bar,rows.join("\n"),"-".repeat(34),("Subtotal".padEnd(24," ")+"₹"+sub.toLocaleString("en-IN"))];
   if(tax)out.push(("Tax".padEnd(24," ")+"₹"+tax.toLocaleString("en-IN")));
   out.push(("TOTAL".padEnd(24," ")+"₹"+total.toLocaleString("en-IN")));
   var cash=parseFloat(($("rcCash")&&$("rcCash").value)||"");
   if(!isNaN(cash)&&cash>=total)out.push(("Cash".padEnd(24," ")+"₹"+cash.toLocaleString("en-IN")),("Change".padEnd(24," ")+"₹"+(cash-total).toLocaleString("en-IN")));
   out.push(bar,"Thank you!  "+new Date().toLocaleString("en-IN"));
   return out.join("\n");
 }});
