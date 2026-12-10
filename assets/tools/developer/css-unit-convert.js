/* Stackpile tool: css-unit-convert (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-unit-convert",{id:"css-unit-convert",cat:"Developer",name:"CSS Unit Converter (px · rem · em · % · pt · in · cm · mm)",desc:"Convert a CSS length between every unit at once — px, rem, em, %, pt, pc, in, cm, mm — against your base font size and reference width. Type a value with its unit, e.g. 24px or 1.5rem.",
 sample:"24px",
 extras:'<div class="row"><div><label class="f" for="cuBase">Base font size (px, for rem / em)</label><input type="text" id="cuBase" value="16"></div><div><label class="f" for="cuRef">Reference width (px, for %)</label><input type="text" id="cuRef" value="1000"></div></div>',
 run:function(inp){
   var m=inp.trim().match(/^(-?[\d.]+)\s*(px|rem|em|%|pt|pc|in|cm|mm)?$/i);
   if(!m)throw new Error("Type a length with its unit — e.g. 24px, 1.5rem, 12pt, 50%.");
   var base=parseFloat(($("cuBase")&&$("cuBase").value)||"16")||16;
   var ref=parseFloat(($("cuRef")&&$("cuRef").value)||"1000")||1000;
   var v=parseFloat(m[1]),unit=(m[2]||"px").toLowerCase(),px;
   if(unit==="px")px=v;else if(unit==="rem"||unit==="em")px=v*base;
   else if(unit==="%")px=v*ref/100;else if(unit==="pt")px=v*96/72;
   else if(unit==="pc")px=v*16;else if(unit==="in")px=v*96;
   else if(unit==="cm")px=v*96/2.54;else px=v*96/25.4;
   function f(n){return String(Math.round(n*10000)/10000);}
   return v+" "+unit+" at base "+base+"px, reference "+ref+"px:\n\npx:  "+f(px)+"\nrem: "+f(px/base)+"\nem:  "+f(px/base)+"\n%:   "+f(px/ref*100)+"  (of the "+ref+"px reference)\npt:  "+f(px*72/96)+"\npc:  "+f(px/16)+"\nin:  "+f(px/96)+"\ncm:  "+f(px*2.54/96)+"\nmm:  "+f(px*25.4/96)+"\n\nrem and em match here because both use the base size you set — in a real page, em compounds from the parent element's font size.";
 }});
