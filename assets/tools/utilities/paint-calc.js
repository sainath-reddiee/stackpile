/* Stackpile tool: paint-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("paint-calc",{id:"paint-calc",cat:"Utilities",name:"Paint Calculator",desc:"How much paint a room needs: type “length, width, height” in metres, set coats and coverage, and get wall area (less a standard allowance for doors and windows) and the litres to buy.",
 sample:"4, 3.5, 2.7",
 extras:'<div class="row"><div><label class="f" for="pcCoats">Coats</label><input type="number" id="pcCoats" value="2" min="1" max="4"></div><div><label class="f" for="pcCov">Coverage per litre, per coat (m²)</label><input type="number" id="pcCov" value="12" min="4" max="20" step="0.5"></div></div>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<3||p.some(isNaN))throw new Error("Type length, width and height in metres, e.g. 4, 3.5, 2.7.");
  var L=p[0],W=p[1],H=p[2];
  var gross=2*(L+W)*H,net=gross*0.85;
  var coats=parseInt(($("pcCoats")&&$("pcCoats").value)||"2",10)||2;
  var cov=parseFloat(($("pcCov")&&$("pcCov").value)||"12")||12;
  var litres=net*coats/cov;
  return "Wall area (gross): "+gross.toFixed(1)+" m²\nLess 15% for doors & windows: "+net.toFixed(1)+" m² to paint\nCoats: "+coats+" · Coverage: "+cov+" m²/L per coat\nPaint needed: "+litres.toFixed(1)+" L — buy "+Math.ceil(litres)+" L (e.g. "+(litres<=1?"one 1 L tin":litres<=4?"one 4 L tin":litres<=10?"one 10 L bucket":"a 10 L bucket plus "+Math.ceil(litres-10)+" L more")+")\nCeiling, if painted too: add "+(L*W).toFixed(1)+" m², i.e. about "+(L*W*coats/cov).toFixed(1)+" L more.\n\nPrimer on fresh plaster is a separate coat with its own (usually higher) coverage — check the tin; rough or dark-to-light colour changes eat coverage too.";
 }});
