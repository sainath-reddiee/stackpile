/* Stackpile tool: grid-8px (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("grid-8px",{id:"grid-8px",cat:"Developer",name:"8px Grid Calculator",desc:"Snap sizes onto the 8-point spacing grid every design system is built on: for each value you get the nearest grid steps, the snapped value, and the rem equivalent. Paste one value or many.",
 sample:"13, 27, 42, 100",
 run:function(inp){
   var vals=inp.split(/[\s,]+/).map(function(x){return parseFloat(x);}).filter(function(x){return !isNaN(x);});
   if(!vals.length)throw new Error("Enter at least one pixel value — e.g. 13, 27, 42.");
   var lines=["8pt scale: "+[4,8,12,16,20,24,32,40,48,56,64,80,96].join(" · "),"",
   "Value → snapped (nearest ×8) · floor · ceil · rem (16px base)",""];
   vals.forEach(function(v){
     var fl=Math.floor(v/8)*8,ce=Math.ceil(v/8)*8;
     var near=(v-fl<=ce-v)?fl:ce;
     lines.push(v+"px → "+near+"px  ·  floor "+fl+"  ·  ceil "+ce+"  ·  "+(v/16)+"rem  ·  snapped "+(near/16)+"rem");
   });
   return lines.join("\n");
 }});
