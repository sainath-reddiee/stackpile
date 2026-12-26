/* Stackpile tool: snowflake-sizer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-sizer",{id:"snowflake-sizer",cat:"Data Engineering",name:"Snowflake Warehouse Sizer",desc:"Rough warehouse-size recommendation from data volume and concurrency — a starting point for load tests, not a promise.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ssGB">Largest table (GB)</label><input type="number" id="ssGB" value="200"></div><div><label class="f" for="ssScanPct">Typical scan (% of table, after pruning/clustering)</label><input type="number" id="ssScanPct" value="25"></div><div><label class="f" for="ssUsers">Concurrent queries (peak)</label><input type="number" id="ssUsers" value="8"></div></div><div class="row"><div><label class="f" for="ssWorkload">Workload</label><select id="ssWorkload"><option value="bi">BI / dashboards</option><option value="etl">ETL / ELT loads</option><option value="adhoc">Ad-hoc analysis</option><option value="ml">ML / heavy joins</option></select></div><div><label class="f" for="ssTargetMin">Target query time (minutes, 0 = no target)</label><input type="number" id="ssTargetMin" value="5"></div><div><label class="f" for="ssBurst">Peak ÷ average concurrency</label><input type="number" id="ssBurst" value="2"></div></div><div class="row"><div><label class="f" for="ssHours">Active hours / day</label><input type="number" id="ssHours" value="10"></div><div><label class="f" for="ssDays">Days / month</label><input type="number" id="ssDays" value="22"></div><div><label class="f" for="ssSessions">Warehouse resumes / day</label><input type="number" id="ssSessions" value="4"></div></div><div class="row"><div><label class="f" for="ssSuspend">Auto-suspend seconds (0 = profile default)</label><input type="number" id="ssSuspend" value="0"></div><div><label class="f" for="ssGen">Generation</label><select id="ssGen"><option value="gen1">Gen1</option><option value="gen2">Gen2 (1.35× credits)</option></select></div><div><label class="f" for="ssPolicy">Scaling policy</label><select id="ssPolicy"><option value="standard">Standard (queue-sensitive)</option><option value="economy">Economy (cost-sensitive)</option></select></div></div><div class="row"><div><label class="f" for="ssSpill">Queries spilling to remote storage?</label><select id="ssSpill"><option value="no">No / unknown</option><option value="yes">Yes — bytes spilled in QUERY_HISTORY</option></select></div><div><label class="f" for="ssPrice">Credit price ($)</label><input type="number" id="ssPrice" value="3"></div></div>',
 noInput:true,run:function(){
   function rawOf(id){var el=$(id);return el?String(el.value).trim():null;}
   var defaultsUsed=[];
   function num(id,label,min,max,integer,def){
     var raw=rawOf(id);
     if(raw===null||raw===""){if(def!==undefined){defaultsUsed.push(label+"="+def);return def;}raw="";}
     if(!/^-?\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a number (got '"+raw+"') — refusing to silently size X-Small on garbage input.");
     var n=parseFloat(raw);
     if(integer&&!Number.isInteger(n))throw new Error(label+" must be a whole number (got "+raw+").");
     if(n<min||n>max)throw new Error(label+" must be between "+min+" and "+max+" (got "+raw+").");
     return n;
   }
   function sel(id,def,allowed,label){var raw=rawOf(id);var v=(raw===null||raw==="")?def:raw;
     if(allowed.indexOf(v)<0)throw new Error(label+" '"+v+"' unknown — pick one of: "+allowed.join(", ")+".");return v;}
   function fmt(x){return (Math.round(x*100)/100).toLocaleString("en-US");}
   function money(x){return "$"+Math.round(x).toLocaleString("en-US");}
   var gb=num("ssGB","Largest table (GB)",0.001,10000000,false);
   var scanPct=num("ssScanPct","Typical scan %",0.01,100,false,100);
   var users=num("ssUsers","Concurrent queries (peak)",1,10000,true);
   var hours=num("ssHours","Active hours / day",0.1,24,false);
   var days=num("ssDays","Days / month",1,31,false);
   var price=num("ssPrice","Credit price ($)",0.1,100,false);
   var targetMin=num("ssTargetMin","Target query time (minutes)",0,1440,false,0);
   var burst=num("ssBurst","Peak ÷ average concurrency",1,100,false,1);
   var sessions=num("ssSessions","Warehouse resumes / day",0,10000,true,0);
   var suspendIn=num("ssSuspend","Auto-suspend seconds",0,86400,true,0);
   var workload=sel("ssWorkload","bi",["bi","etl","adhoc","ml"],"Workload");
   var gen=sel("ssGen","gen1",["gen1","gen2"],"Generation");
   var policy=sel("ssPolicy","standard",["standard","economy"],"Scaling policy");
   var spill=sel("ssSpill","no",["no","yes"],"Spilling");
   var PROFILES={
     bi:{label:"BI / dashboards",slots:8,scanGB:30,suspend:120,note:"BI note: result cache + clustering on filter columns often let you drop a size; measure cache hit rate before scaling up."},
     etl:{label:"ETL / ELT loads",slots:4,scanGB:45,suspend:60,note:"ETL note: size for the load window, then suspend — an idle ETL warehouse is pure burn. Consider a separate warehouse per pipeline tier so one job cannot starve another."},
     adhoc:{label:"Ad-hoc analysis",slots:6,scanGB:25,suspend:60,note:"Ad-hoc note: cap runaway queries with STATEMENT_TIMEOUT_IN_SECONDS and a resource monitor with a monthly credit quota."},
     ml:{label:"ML / heavy joins",slots:2,scanGB:15,suspend:300,note:"ML note: heavy joins spill to remote storage when memory is short — watch bytes spilled in QUERY_HISTORY; spilling, not table GB, is your scale-up signal."}};
   var prof=PROFILES[workload];
   var SIZES=[["X-Small",1],["Small",2],["Medium",4],["Large",8],["X-Large",16],["2X-Large",32],["3X-Large",64],["4X-Large",128],["5X-Large",256],["6X-Large",512]];
   var scannedGB=gb*scanPct/100;
   var baseIdx=gb<10?0:gb<100?1:gb<500?2:gb<2000?3:gb<8000?4:gb<32000?5:gb<128000?6:gb<512000?7:gb<2048000?8:9;
   var idx=baseIdx,reasons=["table volume "+gb+" GB → "+SIZES[baseIdx][0]+" baseline"];
   if(workload==="ml"&&gb>=10){if(idx<SIZES.length-1){idx++;reasons.push("ML/heavy joins shift up one size for memory");}else reasons.push("ML/heavy joins would shift up a size but 6X-Large is the largest warehouse");}
   if(spill==="yes"){if(idx<SIZES.length-1){idx++;reasons.push("observed spilling shifts up one size (memory, not scan, is the constraint)");}else reasons.push("spilling would shift up a size but 6X-Large is the largest warehouse — spill at 6X-Large means fix the query/clustering, not the size");}
   var genMult=gen==="gen2"?1.35:1;
   var genSpeed=gen==="gen2"?1.33:1;
   function runtimeMin(credits){return scannedGB/(credits*prof.scanGB*genSpeed);}
   if(targetMin>0){
     var needCredits=scannedGB/(prof.scanGB*genSpeed*targetMin);
     var tIdx=SIZES.findIndex(function(s){return s[1]>=needCredits;});
     if(tIdx<0)tIdx=SIZES.length-1;
     if(needCredits>SIZES[SIZES.length-1][1]){idx=SIZES.length-1;reasons.push("⚠ target "+targetMin+" min for a "+fmt(scannedGB)+" GB scan needs ≥"+fmt(needCredits)+" credits/hr at the assumed "+prof.scanGB+" GB/min/credit — beyond 6X-Large ("+SIZES[SIZES.length-1][1]+" credits/hr), so the target is NOT met even at the largest size (est. "+fmt(runtimeMin(SIZES[idx][1]))+" min); prune/cluster the scan or relax the target");}
     else if(tIdx>idx){idx=tIdx;reasons.push("target "+targetMin+" min for a "+fmt(scannedGB)+" GB scan needs ≥"+fmt(needCredits)+" credits/hr at the assumed "+prof.scanGB+" GB/min/credit → "+SIZES[idx][0]);}
     else reasons.push("target "+targetMin+" min already met at "+SIZES[idx][0]+" (est. "+fmt(runtimeMin(SIZES[idx][1]))+" min)");
   }
   var size=SIZES[idx],creditsPerHour=size[1];
   var requiredClusters=Math.ceil(users/prof.slots);
   var maxClusters=Math.min(10,Math.max(1,requiredClusters));
   var avgClusters=maxClusters===1?1:(policy==="economy"?1+(maxClusters-1)/3:1+(maxClusters-1)/2);
   var suspend=suspendIn>0?suspendIn:prof.suspend;
   var activeHrs=hours*days;
   var billedSuspend=Math.max(suspend,60);
   var tailHrs=sessions*days*billedSuspend/3600;
   var tailCapped=false;
   var maxTailHrs=Math.max(0,(24-hours)*days);
   if(tailHrs>maxTailHrs){tailHrs=maxTailHrs;tailCapped=true;}
   var monthlyCredits=creditsPerHour*genMult*(avgClusters*activeHrs+tailHrs);
   var monthlyCost=monthlyCredits*price;
   var avgConc=users/burst,servers=maxClusters*prof.slots,rho=avgConc/servers;
   function erlangC(c,a){
     if(a>=c)return 1;
     var sum=0,term=1;
     for(var k=0;k<c;k++){if(k>0)term*=a/k;sum+=term;}
     var last=term*a/c*c/(c-a);
     return last/(sum+last);
   }
   var pWait=erlangC(servers,avgConc);
   var out=["Start with: "+size[0]+" ("+fmt(creditsPerHour*genMult)+" credits/hour per cluster"+(gen==="gen2"?" incl. 1.35× Gen2":"")+")"+(maxClusters>1?" · multi-cluster min 1, max "+maxClusters:" · single cluster"),
     "Workload: "+prof.label+" · largest table "+gb+" GB · peak concurrency "+users+" queries",
     "Why this size: "+reasons.join("; ")+".",
     "Typical scan: "+fmt(scannedGB)+" GB ("+scanPct+"% of table) → est. query time "+fmt(runtimeMin(creditsPerHour))+" min at "+size[0]+" (assumes "+prof.scanGB+" GB/min/credit"+(gen==="gen2"?", Gen2 ~25% faster":"")+" — heuristic, calibrate from QUERY_HISTORY).",
     "",
     "Queueing math: "+prof.slots+" query slots/cluster for "+prof.label+" → peak "+users+" needs "+requiredClusters+" cluster(s); average concurrency "+fmt(avgConc)+" (peak ÷ "+burst+") on "+servers+" slots = "+Math.round(rho*100)+"% utilisation, Erlang-C P(wait) ≈ "+Math.round(pWait*100)+"% at max clusters."];
   if(requiredClusters>10)out.push("⚠ Required clusters ("+requiredClusters+") exceed the modelled max of 10 — at peak, queries WILL queue. Split workloads across warehouses or raise MAX_CLUSTER_COUNT if your edition allows; do not just buy a bigger warehouse.");
   if(tailCapped)out.push("⚠ Busy hours plus idle tails exceed 24 hr/day, so billed time is capped at 24 hr/day (tails overlap busy time in reality) — reduce resumes, auto-suspend or busy hours if that is not your pattern.");
   if(defaultsUsed.length)out.push("Blank fields assumed: "+defaultsUsed.join(", ")+" — fill them in to override.");
   if(rho>=1)out.push("⚠ Average concurrency meets/exceeds slot capacity (utilisation ≥100%): the queue grows without bound at this cluster count — scale out or shed load.");
   else if(rho>0.8)out.push("⚠ Utilisation above 80%: waits spike non-linearly (Erlang-C) — headroom, not average load, is what users feel.");
   out.push("",
     "Cost math (check it): "+creditsPerHour+" cr/hr × "+fmt(avgClusters)+" avg clusters (max "+maxClusters+", "+(policy==="economy"?"economy policy, assumed third-scale on average":"assumed half-scale on average")+") × "+hours+" h/day × "+days+" days"+(tailHrs>0?" + idle tail "+fmt(tailHrs)+" h ("+sessions+" resumes/day × "+billedSuspend+"s billed incl. 60s minimum"+(tailCapped?", capped at 24 hr/day":"")+")":"")+(gen==="gen2"?" × 1.35 Gen2":"")+" = "+Math.round(monthlyCredits).toLocaleString("en-US")+" credits/month ≈ "+money(monthlyCost)+"/month at $"+price+"/credit.",
     "Worst case if it ran at max clusters all active hours: "+Math.round(creditsPerHour*genMult*(maxClusters*activeHrs+tailHrs)).toLocaleString("en-US")+" credits ≈ "+money(creditsPerHour*genMult*(maxClusters*activeHrs+tailHrs)*price)+"/month.",
     "");
   [-1,1].forEach(function(d){
     var j=idx+d;if(j<0||j>=SIZES.length)return;
     var c=SIZES[j][1],mc=c*genMult*(avgClusters*activeHrs+tailHrs);
     out.push("Alternative "+SIZES[j][0]+" ("+fmt(c*genMult)+" cr/hr"+(gen==="gen2"?" incl. Gen2":"")+"): est. query "+fmt(runtimeMin(c))+" min, "+Math.round(mc).toLocaleString("en-US")+" credits ≈ "+money(mc*price)+"/month — "+(d<0?"half the compute cost if runtime/spill still acceptable":"double the compute cost; only worth it if runtime or spilling is the pain")+".");
   });
   out.push("",
     "Settings: AUTO_SUSPEND = "+billedSuspend+"s"+(suspend<60?" (raised from "+suspend+"s: billing minimum is 60s per resume, so a shorter suspend saves nothing)":"")+" for "+prof.label.toLowerCase()+", AUTO_RESUME = TRUE"+(maxClusters>1?", SCALING_POLICY = "+policy.toUpperCase()+(policy==="economy"?" (adds clusters only when queueing persists — cheaper, slower to react)":" (add clusters on queueing)"):"")+".",
     "Sizing rule: scale UP for query complexity / data volume, scale OUT (multi-cluster) for concurrency — never fix queueing by buying a bigger warehouse.",
     prof.note,
     "Assumptions labelled: slots/cluster, scan throughput, average-cluster fraction and Gen2 speed are heuristics for a starting point. Always test with real queries and check ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY after a week before committing.");
   return out.join("\n");
 }});
