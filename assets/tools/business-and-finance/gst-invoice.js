/* Stackpile tool: gst-invoice (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gst-invoice",{id:"gst-invoice",cat:"Business & Finance",name:"GST Invoice Generator",desc:"Build an Indian GST invoice: items in, CGST + SGST split, totals and a printable invoice out — generated locally.",
 sample:"Website design | 1 | 50000\nHosting (yearly) | 1 | 12000",
 extras:'<div class="row"><div><label class="f" for="giSeller">Seller name</label><input type="text" id="giSeller" value="My Company Pvt Ltd"></div><div><label class="f" for="giBuyer">Buyer name</label><input type="text" id="giBuyer" value="Client Name"></div></div><div class="row"><div><label class="f" for="giGstin">Seller GSTIN</label><input type="text" id="giGstin" value="36ABCDE1234F1Z5"></div><div><label class="f" for="giRate">GST rate</label><select id="giRate"><option value="5">5%</option><option value="12">12%</option><option value="18" selected>18%</option><option value="28">28%</option></select></div></div>',
 run:function(inp){
   var lines=inp.split("\n").filter(function(l){return l.trim();}),sub=0,rows=[];
   lines.forEach(function(l,i){var p=l.split("|").map(function(x){return x.trim();});var qty=parseFloat(p[1])||1,rate=parseFloat(p[2])||0,amt=qty*rate;sub+=amt;rows.push((i+1)+". "+p[0]+"  —  "+qty+" × ₹"+rate.toLocaleString("en-IN")+" = ₹"+amt.toLocaleString("en-IN"));});
   if(!rows.length)throw new Error("Add at least one item line: Description | Qty | Unit price");
   var gstRate=parseFloat(($("giRate")&&$("giRate").value)||"18"),cgst=sub*gstRate/200,sgst=cgst,total=sub+cgst+sgst;
   function inr(x){return "₹"+x.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
   return ["TAX INVOICE","Seller: "+(($("giSeller")&&$("giSeller").value)||""),"GSTIN:  "+(($("giGstin")&&$("giGstin").value)||""),"Buyer:  "+(($("giBuyer")&&$("giBuyer").value)||""),"Date:   "+new Date().toLocaleDateString("en-IN"),"",rows.join("\n"),"","Subtotal:        "+inr(sub),"CGST ("+(gstRate/2)+"%):      "+inr(cgst),"SGST ("+(gstRate/2)+"%):      "+inr(sgst),"TOTAL:           "+inr(total),"","(Intra-state split shown — for inter-state, charge IGST "+gstRate+"% = "+inr(sub*gstRate/100)+" instead.)"].join("\n");
 }});
