/* Stackpile tool: business-days (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("business-days",{id:"business-days",cat:"Utilities",name:"Business Days Adder",desc:"Add N working days (Mon–Fri) to a date — notice periods, SLAs and delivery promises that skip weekends.",
 sample:"2026-12-09 | 60",
 run:function(inp){var p=inp.split("|").map(function(x){return x.trim();});if(p.length<2)throw new Error("Use: 2026-12-09 | 60");var d=new Date(p[0]);if(isNaN(d))throw new Error("Enter a valid start date (YYYY-MM-DD).");var n=parseInt(p[1],10);if(isNaN(n))throw new Error("Enter the number of business days.");var step=n>=0?1:-1,left=Math.abs(n);while(left>0){d.setDate(d.getDate()+step);var dw=d.getDay();if(dw!==0&&dw!==6)left--;}return ["Start: "+new Date(p[0]).toDateString(),"Add:   "+n+" business day(s)","","Result: "+d.toDateString(),"","Public holidays are not skipped — subtract your holiday list separately for contract dates."].join("\n");}});
