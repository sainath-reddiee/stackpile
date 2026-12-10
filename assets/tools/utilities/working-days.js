/* Stackpile tool: working-days (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("working-days",{id:"working-days",cat:"Utilities",name:"Working Days Calculator",desc:"Business days between two dates, skipping weekends and any holidays you list: start | end | optional comma-separated holiday dates. Reports working days, weekend days, holidays that fell on weekdays, and the total span.",
 sample:"2026-12-01 | 2026-12-31 | 2026-12-25",
 run:function(inp){
   var parts=inp.split("|").map(function(s){return s.trim();});
   if(parts.length<2)throw new Error("Use: start date | end date | holidays (optional) — dates as YYYY-MM-DD.");
   var start=new Date(parts[0]+"T00:00:00"),end=new Date(parts[1]+"T00:00:00");
   if(isNaN(start)||isNaN(end))throw new Error("Dates must look like 2026-12-01.");
   if(end<start){var t=start;start=end;end=t;}
   var holidays={};
   if(parts[2])parts[2].split(",").forEach(function(d){var k=d.trim();if(k)holidays[k]=1;});
   var work=0,weekend=0,hol=0,total=0,cur=new Date(start);
   while(cur<=end){
     total++;
     var dow=cur.getDay(),iso=localISO(cur);
     if(dow===0||dow===6)weekend++;
     else if(holidays[iso])hol++;
     else work++;
     cur.setDate(cur.getDate()+1);
   }
   return ["Period: "+localISO(start)+" → "+localISO(end)+" (inclusive)","Total days: "+total,"Working days: "+work,"Weekend days: "+weekend,"Holidays on weekdays: "+hol,"","Working days are what SLAs, sprint plans and notice periods count — list your local holidays in the third field so they stop inflating the number."].join("\n");
 }});
