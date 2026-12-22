/* Stackpile tool: snowflake-sizer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-sizer",{id:"snowflake-sizer",cat:"Data Engineering",name:"Snowflake Warehouse Sizer",desc:"Rough warehouse-size recommendation from data volume and concurrency — a starting point for load tests, not a promise.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ssGB">Largest table (GB)</label><input type="number" id="ssGB" value="200"></div><div><label class="f" for="ssUsers">Concurrent queries (peak)</label><input type="number" id="ssUsers" value="8"></div></div><div class="row"><div><label class="f" for="ssWorkload">Workload</label><select id="ssWorkload"><option value="bi">BI / dashboards</option><option value="etl">ETL / ELT loads</option><option value="adhoc">Ad-hoc analysis</option><option value="ml">ML / heavy joins</option></select></div><div><label class="f" for="ssHours">Active hours / day</label><input type="number" id="ssHours" value="10"></div></div><div class="row"><div><label class="f" for="ssDays">Days / month</label><input type="number" id="ssDays" value="22"></div><div><label class="f" for="ssPrice">Credit price ($)</label><input type="number" id="ssPrice" value="3"></div></div>',
 noInput:true,run:function(){
   function num(id,label,min,max,integer){
     var el=$(id),raw=el?String(el.value).trim():"";
     if(raw===""||!/^-?\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a number (got '"+raw+"') — refusing to silently size X-Small on garbage input.");
     var n=parseFloat(raw);
     if(integer&&!Number.isInteger(n))throw new Error(label+" must be a whole number (got "+raw+").");
     if(n<min||n>max)throw new Error(label+" must be between "+min+" and "+max+" (got "+raw+").");
     return n;
   }
   var gb=num("ssGB","Largest table (GB)",0.001,10000000,false);
   var users=num("ssUsers","Concurrent queries (peak)",1,10000,true);
   var hours=num("ssHours","Active hours / day",0.1,24,false);
   var days=num("ssDays","Days / month",1,31,false);
   var price=num("ssPrice","Credit price ($)",0.1,100,false);
   var workload=($("ssWorkload")&&$("ssWorkload").value)||"bi";
   var wlabel={bi:"BI / dashboards",etl:"ETL / ELT loads",adhoc:"Ad-hoc analysis",ml:"ML / heavy joins"}[workload];
   if(!wlabel)throw new Error("Workload '"+workload+"' unknown — pick BI, ETL, ad-hoc or ML.");
   // Snowflake credits/hour per warehouse size (standard, per cluster).
   var SIZES=[["X-Small",1],["Small",2],["Medium",4],["Large",8],["X-Large",16],["2X-Large",32],["3X-Large",64],["4X-Large",128],["5X-Large",256],["6X-Large",512]];
   // Base size from scanned volume; workload shifts it: heavy joins/ML need
   // memory+compute beyond table size, BI with clustering needs less.
   var idx=gb<10?0:gb<100?1:gb<500?2:gb<2000?3:gb<8000?4:gb<32000?5:6;
   var shift=workload==="ml"?1:workload==="etl"?0:workload==="adhoc"?0:0;
   if(workload==="ml"&&gb>=10)idx=Math.min(SIZES.length-1,idx+shift);
   var size=SIZES[idx],creditsPerHour=size[1];
   // Multi-cluster for concurrency: ~8 concurrent queries per cluster before queueing.
   var maxClusters=Math.min(10,Math.max(1,Math.ceil(users/8)));
   var avgClusters=maxClusters===1?1:1+(maxClusters-1)/2; // stated assumption
   var monthlyCredits=creditsPerHour*avgClusters*hours*days;
   var monthlyCost=monthlyCredits*price;
   var suspend=workload==="etl"?60:workload==="bi"?120:workload==="ml"?300:60;
   var out=["Start with: "+size[0]+" ("+creditsPerHour+" credits/hour per cluster)"+(maxClusters>1?" · multi-cluster min 1, max "+maxClusters:" · single cluster"),
     "Workload: "+wlabel+" · largest table "+gb+" GB · peak concurrency "+users+" queries",
     "",
     "Cost math (check it): "+creditsPerHour+" cr/hr × "+avgClusters+" avg clusters (max "+maxClusters+", assumed half-scale on average) × "+hours+" h/day × "+days+" days = "+Math.round(monthlyCredits).toLocaleString("en-US")+" credits/month ≈ $"+Math.round(monthlyCost).toLocaleString("en-US")+"/month at $"+price+"/credit.",
     "Worst case if it ran at max clusters all active hours: "+Math.round(creditsPerHour*maxClusters*hours*days).toLocaleString("en-US")+" credits ≈ $"+Math.round(creditsPerHour*maxClusters*hours*days*price).toLocaleString("en-US")+"/month.",
     "",
     "Settings: AUTO_SUSPEND = "+suspend+"s for "+wlabel.toLowerCase()+", AUTO_RESUME = TRUE"+(maxClusters>1?", SCALING_POLICY = STANDARD (add clusters on queueing)":"")+".",
     "Sizing rule: scale UP for query complexity / data volume, scale OUT (multi-cluster) for concurrency — never fix queueing by buying a bigger warehouse.",
     workload==="etl"?"ETL note: size for the load window, then suspend — an idle ETL warehouse is pure burn. Consider a separate warehouse per pipeline tier so one job cannot starve another.":
     workload==="bi"?"BI note: result cache + clustering on filter columns often let you drop a size; measure cache hit rate before scaling up.":
     workload==="ml"?"ML note: heavy joins spill to remote storage when memory is short — watch bytes spilled in QUERY_HISTORY; spilling, not table GB, is your scale-up signal.":
     "Ad-hoc note: cap runaway queries with STATEMENT_TIMEOUT_IN_SECONDS and a resource monitor with a monthly credit quota.",
     "Always test with real queries and check ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY after a week before committing."];
   return out.join("\n");
 }});
