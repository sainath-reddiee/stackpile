/* Stackpile tool: freshness-sla (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("freshness-sla",{id:"freshness-sla",cat:"Data Engineering",name:"Data Freshness SLA Calculator",desc:"How stale is a table right now, and does it breach its SLA? Paste the last-landed timestamp and the SLA in hours.",
 sample:"2026-12-08T06:30:00 | 8",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});if(p.length<2)throw new Error("Use: 2026-12-08T06:30:00 | SLA hours");
   var landed=new Date(p[0]);if(isNaN(landed))throw new Error("That timestamp didn't parse — use ISO format.");
   var sla=parseFloat(p[1]);
   if(isNaN(sla)||sla<=0)throw new Error("SLA hours must be a positive number — got '"+p[1]+"'.");
   var ageHrs=(Date.now()-landed.getTime())/3600000,breach=new Date(landed.getTime()+sla*3600000);
   if(ageHrs<0)return ["Last landed: "+landed.toLocaleString(),"Age now:     "+ageHrs.toFixed(1)+" hours (in the future)","SLA:         "+sla+" hours","Status:      ⚠ FUTURE TIMESTAMP — the landed time is "+Math.abs(ageHrs).toFixed(1)+" hrs ahead of now. That is a clock/timezone bug in the pipeline or this input, not freshness headroom; fix the timestamp before trusting any SLA reading."].join("\n");
   return ["Last landed: "+landed.toLocaleString(),"Age now:     "+ageHrs.toFixed(1)+" hours","SLA:         "+sla+" hours","Status:      "+(ageHrs<=sla?"✓ WITHIN SLA ("+(sla-ageHrs).toFixed(1)+" hrs of headroom)":"✗ BREACHED by "+(ageHrs-sla).toFixed(1)+" hours"),"SLA deadline:     "+breach.toLocaleString()].join("\n");
 }});
