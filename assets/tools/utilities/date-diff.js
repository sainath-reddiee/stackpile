/* Stackpile tool: date-diff (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("date-diff",{id:"date-diff",cat:"Utilities",name:"Date Difference Calculator",desc:"Days, weeks, months and working days between two dates — project timelines and notice periods.",
 sample:"2026-01-01 | 2026-03-31",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});if(p.length<2)throw new Error("Use: 2026-01-01 | 2026-03-31");
   var a=new Date(p[0]),b=new Date(p[1]);if(isNaN(a)||isNaN(b))throw new Error("Enter two valid dates (YYYY-MM-DD).");
   if(b<a){var t=a;a=b;b=t;}
   var days=Math.round((b-a)/86400000),work=0,d=new Date(a);
   while(d<b){d.setDate(d.getDate()+1);var dw=d.getDay();if(dw!==0&&dw!==6)work++;}
   return ["Days: "+days,"Weeks: "+(days/7).toFixed(1),"Months (approx): "+(days/30.44).toFixed(1),"Working days (Mon–Fri): "+work,"Years (approx): "+(days/365.25).toFixed(2)].join("\n");
 }});
