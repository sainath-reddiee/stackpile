/* Stackpile tool: cron-builder (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cron-builder",{id:"cron-builder",cat:"Developer",name:"Cron Builder",desc:"Build a cron expression from plain choices — pick minute, hour and days, get the expression plus what it means.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="cbMin">Minute</label><input type="text" id="cbMin" value="0"></div><div><label class="f" for="cbHour">Hour</label><input type="text" id="cbHour" value="2"></div><div><label class="f" for="cbDow">Days (0=Sun … 6=Sat, or *)</label><input type="text" id="cbDow" value="1-5"></div></div>',
 noInput:true,
 run:function(){
   var expr=($("cbMin").value||"0")+" "+($("cbHour").value||"*")+" * * "+($("cbDow").value||"*");
   return expr+"\n\nRuns at minute "+$("cbMin").value+", hour "+$("cbHour").value+", on days "+$("cbDow").value+" — paste it into Airflow, cron or dbt Cloud as-is.";
 }});
