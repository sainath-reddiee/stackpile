/* Stackpile tool: resolution-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("resolution-calc",{id:"resolution-calc",cat:"Utilities",name:"Resolution Calculator",desc:"Megapixels, simplified aspect ratio and pixel density from a width, a height and (optionally) a screen diagonal — the three numbers behind every 'what resolution is this?' question.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="rcW">Width (px)</label><input type="number" id="rcW" value="1920" min="1"></div><div><label class="f" for="rcH">Height (px)</label><input type="number" id="rcH" value="1080" min="1"></div><div><label class="f" for="rcIn">Diagonal (inches, optional — for PPI)</label><input type="number" id="rcIn" value="24" min="0" step="0.1"></div></div>',
 run:function(){
   var w=parseFloat(($("rcW")&&$("rcW").value)||"0"),h=parseFloat(($("rcH")&&$("rcH").value)||"0"),inch=parseFloat(($("rcIn")&&$("rcIn").value)||"0");
   if(!w||!h)throw new Error("Enter width and height in pixels.");
   function gcd(a,b){return b?gcd(b,a%b):a;}
   var g=gcd(Math.round(w),Math.round(h));
   var lines=["Resolution: "+w+" × "+h,"Megapixels: "+(w*h/1e6).toFixed(2)+" MP","Aspect ratio: "+(w/g)+":"+(h/g)+" ("+(w/h).toFixed(3)+":1)","Total pixels: "+(w*h).toLocaleString()];
   if(inch>0){var ppi=Math.sqrt(w*w+h*h)/inch;lines.push("Pixel density at "+inch+"″ diagonal: "+ppi.toFixed(1)+" PPI","At 100% scale, one inch of screen holds "+Math.round(ppi)+" pixels — print wants ~300 PPI at final size, screens are fine at 110+.");}
   return lines.join("\n");
 }});
