/* Stackpile tool: glitch-text (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("glitch-text",{id:"glitch-text",cat:"Text",name:"Glitch / Cursed Text Generator",desc:"Zalgo-style corrupted text: combining diacritical marks stacked above, through and below each character until it bleeds into the lines around it — the cursed / glitch effect from the fun-text tool sites. Three intensities; the underlying letters stay intact, so it still copies and searches as your original text.",
 sample:"Data Engineer",
 extras:'<label class="f" for="gtLevel">Intensity</label><select id="gtLevel"><option value="light">Light — a few marks</option><option value="medium" selected>Medium — properly glitchy</option><option value="heavy">Heavy — fully cursed</option></select>',
 run:function(inp){
   if(!inp.trim())throw new Error("Type some text first.");
   var level=($("gtLevel")&&$("gtLevel").value)||"medium";
   function pool(a,b){var p=[];for(var cp=a;cp<=b;cp++)p.push(String.fromCharCode(cp));return p;}
   var above=pool(0x0300,0x036f),mid=pool(0x0334,0x0338),below=pool(0x0316,0x0333).concat(pool(0x0347,0x0352));
   var counts={light:[1,0,1],medium:[3,1,3],heavy:[7,2,7]}[level]||[3,1,3];
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   function add(ch,pool,n){var s=ch;for(var i=0;i<n;i++)s+=pick(pool);return s;}
   return Array.from(inp).map(function(ch){
     if(/\s/.test(ch))return ch;
     var s=add(ch,above,counts[0]);
     s=add(s,mid,counts[1]);
     s=add(s,below,counts[2]);
     return s;
   }).join("");
 }});
