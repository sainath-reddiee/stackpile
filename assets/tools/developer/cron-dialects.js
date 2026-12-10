/* Stackpile tool: cron-dialects (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cron-dialects",{id:"cron-dialects",cat:"Developer",name:"Cron Translator (Quartz · AWS · Airflow · Kubernetes)",desc:"One 5-field cron expression, every dialect your stack speaks: plain English, the next 5 runs, Quartz cron, AWS EventBridge cron(), an Airflow schedule, a Kubernetes CronJob and a GitHub Actions schedule — including the day-of-week renumbering and the '?' rules each dialect insists on.",
 sample:"30 2 * * 1-5",
 run:function(inp){
   var f=inp.trim().split(/\s+/);
   if(f.length!==5)throw new Error("Use a 5-field cron expression: minute hour day-of-month month day-of-week — e.g. 30 2 * * 1-5");
   f.forEach(function(x){if(!/^[\d\*\/,-]+$/.test(x))throw new Error("Field '"+x+"' has characters cron doesn't allow here (letters like MON/JAN are not converted by this tool).");});
   function parseField(s,min,max){
     var set={};
     s.split(",").forEach(function(part){
       var step=1,base=part,sm=part.match(/^(.+)\/(\d+)$/);if(sm){base=sm[1];step=+sm[2];}
       var lo,hi;
       if(base==="*"){lo=min;hi=max;}
       else if(/-/.test(base)){var r=base.split("-");lo=+r[0];hi=+r[1];}
       else{lo=+base;hi=step>1?max:lo;}
       for(var v=lo;v<=hi;v+=step)set[v]=1;
     });
     return set;
   }
   var mins=parseField(f[0],0,59),hrs=parseField(f[1],0,23),doms=parseField(f[2],1,31),mons=parseField(f[3],1,12),dows=parseField(f[4],0,7);if(dows[7]){dows[0]=1;delete dows[7];}
   var domRestricted=f[2]!=="*",dowRestricted=f[4]!=="*";
   function matches(d){
     if(!mins[d.getMinutes()]||!hrs[d.getHours()]||!mons[d.getMonth()+1])return false;
     var domOk=!!doms[d.getDate()],dowOk=!!dows[d.getDay()];
     if(domRestricted&&dowRestricted)return domOk||dowOk;
     if(domRestricted)return domOk;if(dowRestricted)return dowOk;return true;
   }
   var runs=[],cur=new Date();cur.setSeconds(0,0);cur.setMinutes(cur.getMinutes()+1);
   var guard=0;while(runs.length<5&&guard<600000){if(matches(cur))runs.push(new Date(cur));cur.setMinutes(cur.getMinutes()+1);guard++;}
   function dowQuartz(s){
     if(s==="*")return "*";
     return s.split(",").map(function(part){
       var sm=part.match(/^(.+)\/(\d+)$/),suffix=sm?"/"+sm[2]:"",base=sm?sm[1]:part;
       if(/-/.test(base)){var r=base.split("-");return ((+r[0])%7+1)+"-"+((+r[1])%7+1)+suffix;}
       if(base==="*")return "*"+suffix;
       return ((+base)%7+1)+suffix;
     }).join(",");
   }
   var qDom=domRestricted?f[2]:(dowRestricted?"?":"*"),qDow=dowRestricted?dowQuartz(f[4]):(domRestricted?"?":"?");
   var quartz="0 "+f[0]+" "+f[1]+" "+qDom+" "+f[3]+" "+qDow;
   var aws="cron("+f[0]+" "+f[1]+" "+qDom+" "+f[3]+" "+qDow+" *)";
   function describe(){
     var bits=[];
     bits.push(f[0]==="*"?"every minute":/^(\*)\/(\d+)$/.test(f[0])?"every "+f[0].split("/")[1]+" minutes":"at minute "+f[0]);
     bits.push(f[1]==="*"?"of every hour":"past hour "+f[1]);
     if(domRestricted)bits.push("on day "+f[2]+" of the month");
     if(dowRestricted)bits.push("on weekday(s) "+f[4]+" (0/7 = Sunday)");
     if(f[3]!=="*")bits.push("in month(s) "+f[3]);
     return bits.join(", ");
   }
   var out=["PLAIN ENGLISH","  "+describe()+(domRestricted&&dowRestricted?"  — note: when BOTH day-of-month and day-of-week are set, standard cron runs when EITHER matches (OR), which surprises everyone once.":""),"","NEXT 5 RUNS (your local time · UTC)"];
   runs.forEach(function(r){out.push("  "+r.toLocaleString()+"  ·  "+r.toISOString().replace("T"," ").slice(0,16)+" UTC");});
   out.push("","QUARTZ (Java / Quartz Scheduler) — seconds first, day-of-week is 1–7 from Sunday, and one of day-of-month / day-of-week must be '?':","  "+quartz,"","AWS EVENTBRIDGE — schedule expression (always UTC):","  "+aws,"","AIRFLOW — in the DAG definition (interpreted in the DAG timezone):","  schedule=\""+f.join(" ")+"\"","","KUBERNETES CRONJOB — the controller runs on its own timezone (UTC unless configured):","  apiVersion: batch/v1","  kind: CronJob","  metadata:","    name: my-job","  spec:","    schedule: \""+f.join(" ")+"\"","    jobTemplate:","      spec:","        template:","          spec:","            containers:","              - name: job","                image: my-image:latest","            restartPolicy: OnFailure","","GITHUB ACTIONS — on.schedule (always UTC, delays under load are normal):","  on:","    schedule:","      - cron: \""+f.join(" ")+"\"","","Dialect traps, so they don't bite later: Unix day-of-week 0 and 7 are both Sunday;","Quartz/AWS renumber Sunday to 1. AWS and GitHub Actions run in UTC — a 02:30 IST","job is 21:00 UTC the previous day. Airflow runs a schedule AFTER its interval ends.");
   return out.join("\n");
 }});
