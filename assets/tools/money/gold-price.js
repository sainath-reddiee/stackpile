/* Stackpile tool: gold-price (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gold-price",{id:"gold-price",cat:"Money",name:"Gold Jewellery Price Calculator",desc:"What a gold jewellery piece actually costs: gold value at your rate, making charges, and 3% GST — with the rate stamped and editable, because it moves every day.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="gpW">Weight (grams)</label><input type="number" id="gpW" value="10" step="0.1"></div><div><label class="f" for="gpP">Purity</label><select id="gpP"><option value="22K" selected>22K (916, jewellery)</option><option value="24K">24K (999, pure)</option><option value="18K">18K (750)</option></select></div><div><label class="f" for="gpR">Rate per gram (₹)</label><input type="number" id="gpR" value="12026" step="1"></div><div><label class="f" for="gpM">Making charges (%)</label><input type="number" id="gpM" value="10" step="0.5"></div></div>',
 noInput:true,
 run:function(){
   var W=parseFloat($("gpW").value),R=parseFloat($("gpR").value),M=parseFloat($("gpM").value);
   var P=($("gpP")&&$("gpP").value)||"22K";
   if(!(W>0))throw new Error("Enter a weight above 0 grams.");
   if(!(R>0))throw new Error("Enter a rate per gram above ₹0.");
   if(isNaN(M)||M<0)throw new Error("Making charges cannot be negative.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var gold=W*R,making=gold*M/100,sub=gold+making,gst=sub*0.03,total=sub+gst;
   return ["Formula: total = weight x rate x (1 + making%) x 1.03 (GST 3%)",
   "Rate used: "+fmt(R)+" per gram ("+P+") — indicative IBJA-based rate, 11 Dec 2026. Rates move daily: check today's rate before buying.",
   "Gold value: "+W+" g x "+fmt(R)+" = "+fmt(gold),
   "Making charges ("+M+"%): "+fmt(making),
   "Subtotal (gold + making): "+fmt(sub),
   "GST (3%): "+fmt(gst),
   "Total to pay: "+fmt(total),
   "All-in cost per gram: "+fmt(total/W),
   "Note: making charges vary by jeweller (often 8-25%) and are charged on the gold value. The 24K indicative rate on 11 Dec 2026 was ₹13,119/g; if you picked 24K, set the rate field to today's 24K rate."].join("\n");
 }});
