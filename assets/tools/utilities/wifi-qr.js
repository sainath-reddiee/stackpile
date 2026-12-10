/* Stackpile tool: wifi-qr (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("wifi-qr",{id:"wifi-qr",cat:"Utilities",name:"Wi-Fi QR Code Generator",desc:"A QR code guests scan to join your Wi-Fi — no reading the password aloud. SSID, password and the code itself never leave this tab.",sample:"",
 extras:'<div class="row"><div><label class="f" for="wqSsid">Network name (SSID)</label><input type="text" id="wqSsid" value="HomeWiFi"></div><div><label class="f" for="wqPw">Password</label><input type="text" id="wqPw" value="correct horse battery"></div><div><label class="f" for="wqSec">Security</label><select id="wqSec"><option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">Open network</option></select></div></div>',
 noInput:true,
 run:function(){
   if(typeof QRCode==="undefined")return "The QR library didn't load — check your connection and reload the page.";
   function escF(s){return s.replace(/([\\;,":])/g,"\\$1");}
   var sec=$("wqSec").value,payload="WIFI:T:"+sec+";S:"+escF($("wqSsid").value)+";"+(sec==="nopass"?"":"P:"+escF($("wqPw").value)+";")+";";
   return new Promise(function(resolve,reject){QRCode.toString(payload,{type:"svg",margin:2,width:320},function(err,svg){if(err)reject(err);else resolve(svg+"\n\nPayload: "+payload+"\nPrint it, frame it, done. Generated locally.");});});
 }});
