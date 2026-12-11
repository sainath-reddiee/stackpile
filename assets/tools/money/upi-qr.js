/* Stackpile tool: upi-qr (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("upi-qr",{id:"upi-qr",cat:"Money",name:"UPI QR Code Generator",desc:"A QR code anyone can scan with any UPI app to pay you: your UPI ID, name, and an optional fixed amount and note. The code is built in this tab — nothing is uploaded.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="uqId">Your UPI ID</label><input type="text" id="uqId" value="" placeholder="e.g. yourname@example"></div><div><label class="f" for="uqName">Payee name</label><input type="text" id="uqName" value="" placeholder="e.g. Asha Verma"></div><div><label class="f" for="uqAmt">Amount (₹, optional)</label><input type="number" id="uqAmt" value="" step="1" placeholder="Leave blank for any amount"></div><div><label class="f" for="uqNote">Note (optional)</label><input type="text" id="uqNote" value="" placeholder="e.g. Dinner share"></div></div>',
 noInput:true,
 run:function(){
   if(typeof QRCode==="undefined")return "The QR library didn't load — check your connection and reload the page.";
   var id=($("uqId").value||"").trim(),name=($("uqName").value||"").trim(),amt=($("uqAmt").value||"").trim(),note=($("uqNote").value||"").trim();
   if(!id||id.indexOf("@")<1||id.indexOf("@")===id.length-1)throw new Error("Enter a valid UPI ID like yourname@example.");
   if(!name)throw new Error("Enter the payee name shown to the payer.");
   if(amt!==""){var a=parseFloat(amt);if(isNaN(a)||a<=0)throw new Error("Amount must be above ₹0, or leave it blank for any amount.");}
   function enc(s){return encodeURIComponent(s);}
   var payload="upi://pay?pa="+enc(id)+"&pn="+enc(name)+"&cu=INR"+(amt!==""?"&am="+amt:"")+(note!==""?"&tn="+enc(note):"");
   return new Promise(function(resolve,reject){QRCode.toString(payload,{type:"svg",margin:2,width:320},function(err,svg){if(err)reject(err);else resolve(svg+"\n\nPayload: "+payload+"\nScan with any UPI app (GPay, PhonePe, Paytm, BHIM). "+(amt!==""?"The amount is fixed at ₹"+amt+".":"No amount is fixed: the payer types it.")+" Generated locally — your UPI ID never leaves this tab.");});});
 }});
