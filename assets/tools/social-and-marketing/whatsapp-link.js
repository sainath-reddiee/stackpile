/* Stackpile tool: whatsapp-link (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("whatsapp-link",{id:"whatsapp-link",cat:"Social & Marketing",name:"WhatsApp Click-to-Chat Link Builder",desc:"Build a wa.me link with the number and a pre-filled message — the link every shop, tutor and clinic puts on its site and Instagram bio so a tap opens a chat already started.",
 sample:"Hi! I saw your listing and I have a question about it.",
 extras:'<label>Phone (with country code) <input id="waPhone" type="text" value="919876543210" placeholder="919876543210" style="min-width:200px"></label>',
 run:function(inp){
  var phone=(($("waPhone")&&$("waPhone").value)||"").replace(/[^\d]/g,"");
  if(phone.length<8)throw new Error("Enter the phone number with country code in the field above (digits only, e.g. 919876543210 for India).");
  var link="https://wa.me/"+phone+(inp.trim()?"?text="+encodeURIComponent(inp.trim()):"");
  return [link,"","Opens WhatsApp (app or web) with the number entered and your message pre-filled — the visitor still presses send. No account, no API key, no cost: wa.me is WhatsApp's own link format."].join("\n");
 }});
