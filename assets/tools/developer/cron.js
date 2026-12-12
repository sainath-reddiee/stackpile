/* Stackpile tool: cron (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cron",{id:"cron",cat:"Developer",name:"Cron Explainer & Next Runs",desc:"Explain a 5-field cron expression in plain words and show the next 5 run times in your local timezone.",
 sample:"0 2 * * 1-5",
 run:function(inp){
   var parts=inp.trim().split(/\s+/);
   if(parts.length!==5) throw new Error("Expected 5 fields: minute hour day-of-month month day-of-week.");
   var names=["minute","hour","day of month","month","day of week"];
   var MON={JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12};
   var DOW={SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6};
   var RANGES=[[0,59],[0,23],[1,31],[1,12],[0,7]];
   function val(tok,i){
     var up=tok.toUpperCase();
     if(i===3&&MON[up]!==undefined)return MON[up];
     if(i===4&&DOW[up]!==undefined)return DOW[up];
     if(!/^\d+$/.test(tok))throw new Error("Invalid "+names[i]+" value '"+tok+"'"+(i===3?" — use 1-12 or JAN-DEC.":i===4?" — use 0-7 or SUN-SAT.":"."));
     var v=+tok;
     if(v<RANGES[i][0]||v>RANGES[i][1])throw new Error("Invalid "+names[i]+" value '"+tok+"' — allowed range is "+RANGES[i][0]+"-"+RANGES[i][1]+".");
     return v;
   }
   function parseField(field,i){
     var set={},min=RANGES[i][0],max=RANGES[i][1];
     field.split(",").forEach(function(p){
       var step=1,range=p,sm=p.match(/^(.+)\/(\d+)$/);
       if(sm){range=sm[1];step=+sm[2];if(step<1)throw new Error("Invalid step in "+names[i]+" field '"+p+"' — step must be at least 1.");}
       else if(p.indexOf("/")>=0)throw new Error("Invalid "+names[i]+" field '"+p+"'.");
       var lo,hi;
       if(range==="*"){lo=min;hi=max;}
       else if(range.indexOf("-")>0){var ab=range.split("-");if(ab.length!==2)throw new Error("Invalid "+names[i]+" range '"+p+"'.");lo=val(ab[0],i);hi=val(ab[1],i);if(lo>hi)throw new Error("Invalid "+names[i]+" range '"+p+"' — start is after end.");}
       else{lo=val(range,i);hi=sm?max:lo;}
       for(var v=lo;v<=hi;v+=step)set[i===4&&v===7?0:v]=1;
     });
     return set;
   }
   var sets=parts.map(parseField);
   var domRestricted=parts[2]!=="*",dowRestricted=parts[4]!=="*";
   function matches(d){
     if(!sets[0][d.getMinutes()]||!sets[1][d.getHours()]||!sets[3][d.getMonth()+1])return false;
     var domOk=!!sets[2][d.getDate()],dowOk=!!sets[4][d.getDay()];
     if(domRestricted&&dowRestricted)return domOk||dowOk;
     if(domRestricted)return domOk;
     if(dowRestricted)return dowOk;
     return true;
   }
   var lines=parts.map(function(p,i){ return names[i]+": "+(p==="*"?"every":p); });
   if(domRestricted&&dowRestricted)lines.push("note: day-of-month and day-of-week are both set, so standard cron runs when EITHER matches (OR).");
   var next=[],d=new Date(); d.setSeconds(0,0); d.setMinutes(d.getMinutes()+1);
   var guard=0,limit=8*366*24*60;
   while(next.length<5&&guard<limit){ guard++;
     if(matches(d))next.push(d.toLocaleString());
     d.setMinutes(d.getMinutes()+1);
   }
   return lines.join("\n")+"\n\nNext 5 runs (your local time):\n"+(next.length?next.join("\n"):"No run found in the next 8 years — the expression may be impossible (for example 30 February).");
 }});
