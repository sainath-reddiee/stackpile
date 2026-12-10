/* Stackpile tool: invoice-gen (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("invoice-gen",{id:"invoice-gen",cat:"Business & Finance",name:"Invoice Generator",desc:"A complete invoice from item lines — your number or an auto one, currency, discount, tax, due date, notes and (for ₹) the total in words — for freelancers and small jobs.",
 sample:"Consulting (days) | 5 | 20000\nWorkshop | 1 | 35000",
 extras:'<div class="row"><div><label class="f" for="ivFrom">From</label><input type="text" id="ivFrom" value="Your Name / Company"></div><div><label class="f" for="ivTo">Bill to</label><input type="text" id="ivTo" value="Client Name"></div><div><label class="f" for="ivNo">Invoice number (blank = auto)</label><input type="text" id="ivNo" placeholder="INV-2026-014"></div></div><div class="row"><div><label class="f" for="ivCur">Currency</label><select id="ivCur"><option value="₹|en-IN">₹ INR</option><option value="$|en-US">$ USD</option><option value="€|de-DE">€ EUR</option><option value="£|en-GB">£ GBP</option><option value="AED|en-AE">AED</option></select></div><div><label class="f" for="ivTax">Tax (%)</label><input type="number" id="ivTax" value="0" step="0.5"></div><div><label class="f" for="ivDisc">Discount (%)</label><input type="number" id="ivDisc" value="0" step="0.5"></div><div><label class="f" for="ivDue">Due in (days)</label><input type="number" id="ivDue" value="14" min="0"></div></div><label class="f" for="ivNote">Notes (payment details, terms)</label><input type="text" id="ivNote" value="UPI / bank transfer — details on request">',
 run:function(inp){
   var lines=inp.split("\n").filter(function(l){return l.trim();}),sub=0,rows=[];
   var curP=(($("ivCur")&&$("ivCur").value)||"₹|en-IN").split("|"),sym=curP[0],loc=curP[1]||"en-IN";
   function money(x){return sym+x.toLocaleString(loc,{minimumFractionDigits:2,maximumFractionDigits:2});}
   lines.forEach(function(l,i){var p=l.split("|").map(function(x){return x.trim();});var qty=parseFloat(p[1])||1,rate=parseFloat(p[2])||0,amt=qty*rate;sub+=amt;rows.push((i+1)+". "+p[0]+" — "+qty+" × "+money(rate)+" = "+money(amt));});
   if(!rows.length)throw new Error("Add item lines: Description | Qty | Unit price");
   var disc=sub*(parseFloat(($("ivDisc")&&$("ivDisc").value)||"0")/100);
   var taxable=sub-disc;
   var tax=taxable*(parseFloat(($("ivTax")&&$("ivTax").value)||"0")/100);
   var total=taxable+tax;
   var today=new Date(),dueDays=parseInt(($("ivDue")&&$("ivDue").value)||"14",10)||0,due=new Date(today.getTime()+dueDays*86400000);
   var no=(($("ivNo")&&$("ivNo").value)||"").trim()||(today.getFullYear()+"-"+String(Date.now()).slice(-4));
   var out=["INVOICE #"+no,"Date: "+today.toLocaleDateString("en-IN"),"Due:  "+due.toLocaleDateString("en-IN")+" ("+dueDays+" days)","From: "+(($("ivFrom")&&$("ivFrom").value)||""),"Bill to: "+(($("ivTo")&&$("ivTo").value)||""),"",rows.join("\n"),"","Subtotal: "+money(sub)];
   if(disc)out.push("Discount: −"+money(disc));
   out.push("Tax:      "+money(tax),"TOTAL:    "+money(total));
   if(sym==="₹"){
     var ones=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"],tens=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
     function two(n){return n<20?ones[n]:tens[Math.floor(n/10)]+(n%10?" "+ones[n%10]:"");}
     function three(n){return (n>=100?ones[Math.floor(n/100)]+" Hundred"+(n%100?" ":""):"")+(n%100?two(n%100):"");}
     var N=Math.round(total),parts=[];
     if(N>=10000000){parts.push(three(Math.floor(N/10000000))+" Crore");N%=10000000;}
     if(N>=100000){parts.push(two(Math.floor(N/100000))+" Lakh");N%=100000;}
     if(N>=1000){parts.push(two(Math.floor(N/1000))+" Thousand");N%=1000;}
     if(N)parts.push(three(N));
     out.push("In words: Rupees "+(parts.join(" ")||"Zero")+" Only");
   }
   var note=(($("ivNote")&&$("ivNote").value)||"").trim();if(note)out.push("","Notes: "+note);
   return out.join("\n");
 }});
