/* Stackpile tool: gst-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gst-calc",{id:"gst-calc",cat:"Business & Finance",name:"GST Calculator",desc:"Add or remove GST at 5 / 12 / 18 / 28% — shows the tax split both ways.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="gcAmt">Amount (₹)</label><input type="number" id="gcAmt" value="10000"></div><div><label class="f" for="gcRate">GST rate</label><select id="gcRate"><option value="5">5%</option><option value="12">12%</option><option value="18" selected>18%</option><option value="28">28%</option></select></div></div>',
 noInput:true,
 run:function(){
   var a=parseFloat($("gcAmt").value)||0,r=parseFloat($("gcRate").value)||18;
   function inr(x){return "₹"+x.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
   var gstEx=a*r/100,baseIn=a/(1+r/100),gstIn=a-baseIn;
   return ["If ₹"+a.toLocaleString("en-IN")+" is WITHOUT GST:","  GST ("+r+"%): "+inr(gstEx)+"  (CGST "+inr(gstEx/2)+" + SGST "+inr(gstEx/2)+")","  Total:      "+inr(a+gstEx),"","If ₹"+a.toLocaleString("en-IN")+" INCLUDES GST:","  Base:       "+inr(baseIn),"  GST inside: "+inr(gstIn)+"  (CGST "+inr(gstIn/2)+" + SGST "+inr(gstIn/2)+")"].join("\n");
 }});
