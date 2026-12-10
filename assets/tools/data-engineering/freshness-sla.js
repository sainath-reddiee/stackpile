/* Stackpile tool: freshness-sla (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("freshness-sla",{id:"freshness-sla",cat:"Data Engineering",name:"Data Freshness SLA Calculator",desc:"How stale is a table right now, and does it breach its SLA? Paste the last-landed timestamp and the SLA in hours.",
 sample:"2026-12-08T06:30:00 | 8",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});if(p.length<2)throw new Error("Use: 2026-12-08T06:30:00 | SLA hours");
   var landed=new Date(p[0]);if(isNaN(landed))throw new Error("That timestamp didn't parse — use ISO format.");
   var sla=parseFloat(p[1])||0,ageHrs=(Date.now()-landed.getTime())/3600000,breach=new Date(landed.getTime()+sla*3600000);
   return ["Last landed: "+landed.toLocaleString(),"Age now:     "+ageHrs.toFixed(1)+" hours","SLA:         "+sla+" hours","Status:      "+(ageHrs<=sla?"✓ WITHIN SLA ("+(sla-ageHrs).toFixed(1)+" hrs of headroom)":"✗ BREACHED by "+(ageHrs-sla).toFixed(1)+" hours"),"SLA deadline was: "+breach.toLocaleString()].join("\n");
 }});
