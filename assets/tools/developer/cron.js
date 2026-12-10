/* Stackpile tool: cron (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cron",{id:"cron",cat:"Developer",name:"Cron Explainer & Next Runs",desc:"Explain a 5-field cron expression in plain words and show the next 5 run times in your local timezone.",
 sample:"0 2 * * 1-5",
 run:function(inp){
   var parts=inp.trim().split(/\s+/);
   if(parts.length!==5) throw new Error("Expected 5 fields: minute hour day-of-month month day-of-week.");
   var names=["minute","hour","day of month","month","day of week"];
   function match(field,val){
     return field.split(",").some(function(p){
       var step=1,range=p;
       if(p.indexOf("/")>0){ var sp=p.split("/"); range=sp[0]; step=parseInt(sp[1],10)||1; }
       if(range==="*") return val%step===0;
       if(range.indexOf("-")>0){ var ab=range.split("-"); var a=+ab[0],b=+ab[1]; return val>=a&&val<=b&&(val-a)%step===0; }
       return parseInt(range,10)===val;
     });
   }
   var lines=parts.map(function(p,i){ return names[i]+": "+(p==="*"?"every":p); });
   var next=[],d=new Date(); d.setSeconds(0,0); d.setMinutes(d.getMinutes()+1);
   var guard=0;
   while(next.length<5&&guard<525600){ guard++;
     if(match(parts[0],d.getMinutes())&&match(parts[1],d.getHours())&&match(parts[2],d.getDate())&&match(parts[3],d.getMonth()+1)&&match(parts[4],d.getDay()))
       next.push(d.toLocaleString());
     d.setMinutes(d.getMinutes()+1);
   }
   return lines.join("\n")+"\n\nNext 5 runs (your local time):\n"+(next.length?next.join("\n"):"No run found in the next year — check the expression.");
 }});
