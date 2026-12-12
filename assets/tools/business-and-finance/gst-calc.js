/* Stackpile tool: gst-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gst-calc",{id:"gst-calc",cat:"Business & Finance",name:"GST Calculator",desc:"Add or remove GST at the GST-2.0 slabs 0 / 5 / 18 / 40%, or a custom rate — shows the tax split both ways.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="gcAmt">Amount (₹)</label><input type="number" id="gcAmt" value="10000"></div><div><label class="f" for="gcRate">GST rate</label><select id="gcRate"><option value="0">0%</option><option value="5">5%</option><option value="18" selected>18%</option><option value="40">40%</option><option value="custom">Custom rate…</option></select></div><div><label class="f" for="gcCustom">Custom rate % (if chosen)</label><input type="number" id="gcCustom" min="0" step="any" placeholder="e.g. 3"></div></div>',
 noInput:true,
 run:function(){
   var a=parseFloat($("gcAmt").value)||0,rv=$("gcRate").value,r=rv==="custom"?(parseFloat($("gcCustom").value)||0):(parseFloat(rv)||0);
   function inr(x){return "₹"+x.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
   var gstEx=a*r/100,baseIn=a/(1+r/100),gstIn=a-baseIn;
   return ["If ₹"+a.toLocaleString("en-IN")+" is WITHOUT GST:","  GST ("+r+"%): "+inr(gstEx)+"  (CGST "+inr(gstEx/2)+" + SGST "+inr(gstEx/2)+")","  Total:      "+inr(a+gstEx),"","If ₹"+a.toLocaleString("en-IN")+" INCLUDES GST:","  Base:       "+inr(baseIn),"  GST inside: "+inr(gstIn)+"  (CGST "+inr(gstIn/2)+" + SGST "+inr(gstIn/2)+")"].join("\n");
 }});
