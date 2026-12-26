/* Stackpile tool: snowflake-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-cost",{id:"snowflake-cost",cat:"Data Engineering",name:"Snowflake Cost Calculator",desc:"Estimate a full monthly Snowflake bill: pick your cloud, region and edition for the real per-credit price, then warehouse size and generation, runtime, storage, cloud services, serverless features, data transfer and AI credits. Business questions in Simple mode, full controls in Technical mode. Prices from Snowflake's Service Consumption Table, effective December 7, 2026.",
 sample:"",
 extras:[
'<div class="row"><div><label class="f" for="sfMode">Mode</label><select id="sfMode"><option value="simple">Simple — business questions only</option><option value="tech" selected>Technical — full controls</option></select></div><div><label class="f" for="sfEdition">Edition</label><select id="sfEdition"><option value="0">Standard</option><option value="1" selected>Enterprise</option><option value="2">Business Critical</option><option value="3">Virtual Private Snowflake (VPS)</option></select></div></div>',
'<div class="row"><div><label class="f" for="sfRegion">Cloud &amp; region</label><select id="sfRegion"><option value="0">AWS — US East (N. Virginia)</option></select></div><div><label class="f" for="sfContract">Credit contract</label><select id="sfContract"><option value="ondemand" selected>On-demand (list price)</option><option value="capacity">Capacity (discount % below)</option></select></div></div>',
'<div class="sf-line" id="sfPriceLine"></div>',
'<div id="sfSimple" style="display:none">',
'<div class="row"><div><label class="f" for="sfSDataTB">Data volume for sizing (TB, compressed)</label><input type="number" id="sfSDataTB" value="10" min="0" step="any"></div><div><label class="f" for="sfSQueries">Queries / day</label><input type="number" id="sfSQueries" value="500" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfSQuerySec">Average seconds per query</label><input type="number" id="sfSQuerySec" value="20" min="0" step="any"></div><div><label class="f" for="sfSDays">Workdays / month</label><input type="number" id="sfSDays" value="22" min="1" max="31" step="1"></div></div>',
'<div class="row"><div><label class="f" for="sfSBursts">Warehouse starts / bursts per day</label><input type="number" id="sfSBursts" value="10" min="0" step="1"></div><div><label class="f" for="sfSAutoSuspendSec">Auto-suspend after idle seconds (0 = never)</label><input type="number" id="sfSAutoSuspendSec" value="600" min="0" max="86400" step="1"></div></div>',
'<div class="row"><div><label class="f" for="sfSLoadGB">New data loaded / month (GB, via Snowpipe)</label><input type="number" id="sfSLoadGB" value="0" min="0" step="any"></div></div>',
'<p class="sf-note">Simple mode picks a starting warehouse size from data volume and query load, uses Gen2 (the default for new warehouses), and bills busy query time plus an idle tail of auto-suspend seconds after each burst, with the 60-second minimum per start. It assumes queries run serially on one cluster — switch to Technical for concurrency, clusters and cloud services. Storage is priced from the Active storage field below, in both modes.</p></div>',
'<div id="sfTech">',
'<div class="row"><div><label class="f" for="sfSize">Warehouse size</label><select id="sfSize"><option value="0">X-Small — 1 credit/hr</option><option value="1">Small — 2 credits/hr</option><option value="2" selected>Medium — 4 credits/hr</option><option value="3">Large — 8 credits/hr</option><option value="4">X-Large — 16 credits/hr</option><option value="5">2X-Large — 32 credits/hr</option><option value="6">3X-Large — 64 credits/hr</option><option value="7">4X-Large — 128 credits/hr</option><option value="8">5X-Large — 256 credits/hr</option><option value="9">6X-Large — 512 credits/hr</option></select></div><div><label class="f" for="sfGen">Warehouse generation</label><select id="sfGen"><option value="gen2" selected>Gen2 — default for new warehouses</option><option value="gen1">Gen1</option><option value="sp">Snowpark-optimized (MEMORY_16X)</option></select></div></div>',
'<div class="row"><div><label class="f" for="sfMinClusters">MIN_CLUSTER_COUNT</label><input type="number" id="sfMinClusters" value="1" min="1" step="1"></div><div><label class="f" for="sfMaxClusters">MAX_CLUSTER_COUNT</label><input type="number" id="sfMaxClusters" value="1" min="1" step="1"></div></div>',
'<div class="row"><div><label class="f" for="sfClusters">Average clusters running while busy</label><input type="number" id="sfClusters" value="1" min="1" step="any"></div><div><label class="f" for="sfScalingPolicy">Scaling policy (auto-scale only)</label><select id="sfScalingPolicy"><option value="standard" selected>Standard — start a cluster as soon as queries queue</option><option value="economy">Economy — start only for ~6+ minutes of queued work</option></select></div></div>',
'<div class="row"><div><label class="f" for="sfPattern">Runtime pattern</label><select id="sfPattern"><option value="hours" selected>Scheduled busy hours + idle tail</option><option value="always">Always on — 730 hr/month</option></select></div><div><label class="f" for="sfHours">Busy query hours / day (excl. idle tail)</label><input type="number" id="sfHours" value="8" min="0" max="24" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfDays">Days / month</label><input type="number" id="sfDays" value="22" min="1" max="31" step="1"></div><div><label class="f" for="sfStartsPerDay">Warehouse starts / resumes per day</label><input type="number" id="sfStartsPerDay" value="1" min="0" step="1"></div></div>',
'<div class="row"><div><label class="f" for="sfAutoSuspendSec">AUTO_SUSPEND idle seconds (0 = never suspends)</label><input type="number" id="sfAutoSuspendSec" value="600" min="0" max="86400" step="1"></div><div><label class="f" for="sfCsHours">Cloud-services hours / day (compilation, metadata, logins)</label><input type="number" id="sfCsHours" value="0" min="0" step="any"></div></div>',
'<p class="sf-note">Right-sizing inputs (0 = not assessed):</p>',
'<div class="row"><div><label class="f" for="sfPeakConcurrency">Peak concurrent queries</label><input type="number" id="sfPeakConcurrency" value="0" min="0" step="1"></div><div><label class="f" for="sfAvgQuerySec">Average query runtime (seconds)</label><input type="number" id="sfAvgQuerySec" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfQueuePct">Queued time (% of elapsed, if known)</label><input type="number" id="sfQueuePct" value="0" min="0" max="100" step="any"></div></div>',
'<p class="sf-note">Serverless features — compute-hours / month (multipliers from Table 5 of the Consumption Table; their cloud-services part is not in the 10% adjustment and is not estimated here):</p>',
'<div class="row"><div><label class="f" for="sfSlCluster">Automatic clustering, classic (2x)</label><input type="number" id="sfSlCluster" value="0" min="0" step="any"></div><div><label class="f" for="sfSlMv">Materialized view upkeep (2x)</label><input type="number" id="sfSlMv" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfSlSearch">Search optimization (2x)</label><input type="number" id="sfSlSearch" value="0" min="0" step="any"></div><div><label class="f" for="sfSlRepl">Replication (2x)</label><input type="number" id="sfSlRepl" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfSlQas">Query acceleration (1x)</label><input type="number" id="sfSlQas" value="0" min="0" step="any"></div><div><label class="f" for="sfSlTasks">Serverless tasks (0.9x)</label><input type="number" id="sfSlTasks" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfSlFlex">Serverless tasks — Flex (0.5x)</label><input type="number" id="sfSlFlex" value="0" min="0" step="any"></div><div><label class="f" for="sfPipeGB">Snowpipe data loaded (GB / month, 0.0037 credits/GB)</label><input type="number" id="sfPipeGB" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfPipeStreamingGB">Snowpipe Streaming (uncompressed GB / month, 0.0037 credits/GB)</label><input type="number" id="sfPipeStreamingGB" value="0" min="0" step="any"></div><div><label class="f" for="sfSlOptimaGB">Optima Clustering (uncompressed GB / month, 0.007 credits/GB)</label><input type="number" id="sfSlOptimaGB" value="0" min="0" step="any"></div></div>',
'<p class="sf-note">Data transfer out (billed in dollars, not credits — rates default to AWS US East; edit them for your region):</p>',
'<div class="row"><div><label class="f" for="sfEgRegionTB">TB out / month — other region, same cloud</label><input type="number" id="sfEgRegionTB" value="0" min="0" step="any"></div><div><label class="f" for="sfEgRegionRate">$ per TB</label><input type="number" id="sfEgRegionRate" value="20" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfEgCloudTB">TB out / month — other cloud or internet</label><input type="number" id="sfEgCloudTB" value="0" min="0" step="any"></div><div><label class="f" for="sfEgCloudRate">$ per TB</label><input type="number" id="sfEgCloudRate" value="90" min="0" step="any"></div></div>',
'</div>',
'<p class="sf-note">Storage — monthly average, compressed. 1 TB = 1,024 GB in this calculator. Time Travel and Fail-safe (7 days, permanent tables only) bill at the same $/TB as active data.</p>',
'<div class="row"><div><label class="f" for="sfStorageTB">Active storage (TB)</label><input type="number" id="sfStorageTB" value="10" min="0" step="any"></div><div><label class="f" for="sfStorageTTGB">Time Travel storage (GB)</label><input type="number" id="sfStorageTTGB" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfStorageFailGB">Fail-safe storage (GB)</label><input type="number" id="sfStorageFailGB" value="0" min="0" step="any"></div><div><label class="f" for="sfStorageStageGB">Internal stage + clone-retained (GB)</label><input type="number" id="sfStorageStageGB" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfDiscount">Capacity discount on credit price (%)</label><input type="number" id="sfDiscount" value="0" min="0" max="99" step="any"></div><div><label class="f" for="sfCustomCreditPrice">Custom $ / credit (0 = use list price)</label><input type="number" id="sfCustomCreditPrice" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfGrowthPct">Monthly growth for annual projection (%)</label><input type="number" id="sfGrowthPct" value="0" min="-99" step="any"></div><div><label class="f" for="sfAiCredits">AI Credits / month (Cortex — billed separately)</label><input type="number" id="sfAiCredits" value="0" min="0" step="any"></div></div>',
'<div class="row"><div><label class="f" for="sfAiScope">AI Credit pricing</label><select id="sfAiScope"><option value="global" selected>Global — $2.00 each</option><option value="regional">Regional routing — $2.20 each</option></select></div></div>',
'<p class="sf-note">Optional: paste a WAREHOUSE_METERING_HISTORY or QUERY_HISTORY CSV export (header row required). It is analysed separately below the estimate — never added to it, so nothing is double-counted. Nothing is uploaded.</p>',
'<div class="row"><div><label class="f" for="sfCsv">Metering / query-history CSV (optional)</label><textarea id="sfCsv" rows="6" placeholder="WAREHOUSE_NAME,CREDITS_USED,CREDITS_USED_COMPUTE,CREDITS_USED_CLOUD_SERVICES,START_TIME"></textarea></div></div>',
'<p class="sf-note">Billing is per second with a 60-second minimum each time a warehouse starts or resumes; AUTO_SUSPEND defaults to 600 seconds and 0/NULL means never suspend. Prices: Snowflake Service Consumption Table, effective December 7, 2026 — on-demand list, before tax and discounts.</p>'
 ].join(""),
 noInput:true,
 run:function(){
   if(typeof sfSyncUI==="function")sfSyncUI();
   /* Globals come from boot-registry (full region list). Fallbacks keep this
      file runnable standalone and in tests; they never override boot data. */
   var REGIONS=(typeof SF_REGIONS!=="undefined"&&Array.isArray(SF_REGIONS)&&SF_REGIONS.length)?SF_REGIONS:[{cloud:"AWS",name:"US East (N. Virginia)",p:[2.00,3.00,4.00,6.00],storage:23.00}];
   var EDITIONS=(typeof SF_EDITIONS!=="undefined"&&Array.isArray(SF_EDITIONS)&&SF_EDITIONS.length===4)?SF_EDITIONS:["Standard","Enterprise","Business Critical","Virtual Private Snowflake (VPS)"];
   var SIZES=(typeof SF_SIZES!=="undefined"&&Array.isArray(SF_SIZES)&&SF_SIZES.length===10)?SF_SIZES:["X-Small","Small","Medium","Large","X-Large","2X-Large","3X-Large","4X-Large","5X-Large","6X-Large"];
   var GEN1=(typeof SF_GEN1!=="undefined"&&Array.isArray(SF_GEN1)&&SF_GEN1.length===10)?SF_GEN1:[1,2,4,8,16,32,64,128,256,512];
   var SP16X=(typeof SF_SP16X!=="undefined"&&Array.isArray(SF_SP16X)&&SF_SP16X.length===10)?SF_SP16X:[0,0,6,12,24,48,96,192,384,768];
   var TABLE_DATE=(typeof SF_TABLE_DATE!=="undefined")?SF_TABLE_DATE:"December 7, 2026";
   var CLUSTER_CAP=[300,300,300,160,80,40,20,10,10,10]; /* SQL limits by size; Snowsight caps at 10 */

   function fmt(n,d){ if(d===undefined)d=4; var s=Number(n).toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:d}); return s; }
   function money(n){ return "$"+Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}); }
   function el(id,label){ var e=(typeof $==="function")?$(id):null; if(!e)throw new Error(label+" ("+id+") is missing from the form — reload the tool; no default was assumed."); return e; }
   function raw(id,label){ var v=el(id,label).value; if(v===undefined||v===null||String(v).trim()==="")throw new Error(label+" is blank. Enter a value (0 if none) — blank is not treated as a silent default."); return String(v).trim(); }
   function num(id,label,min,max,integer){
     var s=raw(id,label);
     if(!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(s))throw new Error(label+" must be a plain number, got \""+s+"\" (no commas, hex or units).");
     var v=Number(s);
     if(integer&&Math.floor(v)!==v)throw new Error(label+" must be a whole number, got "+s+".");
     if(min!==null&&v<min)throw new Error(label+" must be at least "+min+", got "+s+". Nothing was clamped.");
     if(max!==null&&v>max)throw new Error(label+" must be at most "+max+", got "+s+". Nothing was clamped.");
     return v;
   }
   function sel(id,label,allowed){
     var s=raw(id,label);
     if(allowed.indexOf(s)<0)throw new Error(label+" must be one of "+allowed.join(", ")+", got \""+s+"\".");
     return s;
   }
   function idx(id,label,count){
     var s=raw(id,label),v=Number(s);
     if(!isFinite(v)||Math.floor(v)!==v||v<0||v>=count)throw new Error(label+" selection \""+s+"\" is out of range (0-"+(count-1)+"). Reload the tool and pick again — no fallback region/edition/size was assumed.");
     return v;
   }

   var L=[],notes=[];
   var mode=sel("sfMode","Mode",["simple","tech"]);
   var edIdx=idx("sfEdition","Edition",4);
   var region=REGIONS[idx("sfRegion","Cloud & region",REGIONS.length)];
   if(!region||!Array.isArray(region.p)||region.p.length!==4||!(region.storage>=0))throw new Error("Selected region has no usable price row — reload the tool.");
   var contract=sel("sfContract","Credit contract",["ondemand","capacity"]);
   var disc=num("sfDiscount","Capacity discount (%)",0,99,false);
   var customPrice=num("sfCustomCreditPrice","Custom $ / credit",0,null,false);
   if(contract==="ondemand"&&disc>0)throw new Error("A "+fmt(disc)+"% discount was entered with On-demand selected. Pick Capacity for a contract discount, or set the discount to 0 — the discount was not silently applied or dropped.");
   if(customPrice>0&&disc>0)throw new Error("Both a custom $/credit ("+money(customPrice)+") and a "+fmt(disc)+"% capacity discount were entered. Use one or the other so the price is not discounted twice.");
   var listPrice=region.p[edIdx];
   var price=customPrice>0?customPrice:listPrice*(1-disc/100);
   var growth=num("sfGrowthPct","Monthly growth (%)",-99,null,false);

   var whCredits=0,csCredits=0,slCredits=0,egCost=0,aiCost=0;
   var busyHrsMonth=0,billedHrsMonth=0,idleCredits=0,rateUsed=0,sizeUsed=-1,minClusters=1,avgClusters=1,maxClusters=1,daysEff=0;

   function gen2Mult(){ return region.cloud==="Azure"?1.25:1.35; }
   function rateFor(sizeIdx,gen){
     if(gen==="gen2"){
       if(sizeIdx>7)throw new Error("Gen2 warehouses top out at 4X-Large ("+fmt(GEN1[7]*gen2Mult())+" credits/hr on "+region.cloud+"). Pick 4X-Large or smaller, or switch the generation to Gen1 or Snowpark-optimized.");
       return GEN1[sizeIdx]*gen2Mult();
     }
     if(gen==="sp"){
       if(!SP16X[sizeIdx])throw new Error("Snowpark-optimized (MEMORY_16X) warehouses start at Medium. Pick Medium or larger, or switch the generation.");
       return SP16X[sizeIdx];
     }
     return GEN1[sizeIdx];
   }
   /* Billed seconds for one day from busy seconds + idle tails.
      Returns {billedSec,idleSec,capped,never}. 60s minimum per start. */
   function billedDay(busySec,starts,suspendSec,label){
     if(suspendSec===0){
       if(starts===0&&busySec===0)return{billedSec:0,idleSec:0,capped:false,never:true};
       return{billedSec:86400,idleSec:Math.max(0,86400-busySec),capped:false,never:true};
     }
     var billed=Math.max(busySec+starts*suspendSec,starts*60);
     var capped=billed>86400;
     if(capped){ notes.push(label+": busy time plus "+fmt(starts)+" idle tail(s) of "+fmt(suspendSec)+"s exceeds 24 hr/day, so the warehouse is effectively up all day and billed time is capped at 24 hr/day. The tails overlap busy time in reality — reduce starts or busy hours if that is not your pattern."); billed=86400; }
     return{billedSec:billed,idleSec:Math.max(0,billed-busySec),capped:capped,never:false};
   }

   if(mode==="simple"){
     var dataTB=num("sfSDataTB","Active data stored (TB)",0,null,false);
     var qpd=num("sfSQueries","Queries / day",0,null,false);
     var qsec=num("sfSQuerySec","Average seconds per query",0,null,false);
     var sDays=num("sfSDays","Workdays / month",1,31,true);
     var bursts=num("sfSBursts","Warehouse starts / bursts per day",0,null,true);
     var sSuspend=num("sfSAutoSuspendSec","Auto-suspend idle seconds",0,86400,true);
     var pipeGB=num("sfSLoadGB","New data loaded / month (GB)",0,null,false);
     if(qpd>0&&qsec===0)throw new Error("Average seconds per query is 0 while queries/day is "+fmt(qpd)+". Enter a real runtime — 0 was not replaced with a 1-second or 60-second guess.");
     if(qpd>0&&bursts===0)throw new Error("Warehouse starts / bursts per day is 0 while queries/day is "+fmt(qpd)+". Queries need at least one start; enter the bursts you expect.");
     var sizeIdx=(dataTB<=1&&qpd<=200)?1:(dataTB<=10?2:(dataTB<=50?3:(dataTB<=200?4:5)));
     if(qpd>2000&&sizeIdx<7)sizeIdx++;
     sizeUsed=sizeIdx; rateUsed=rateFor(sizeIdx,"gen2"); daysEff=sDays;
     var busySecDay=qpd*qsec;
     if(busySecDay>86400)throw new Error("Queries/day x seconds/query = "+fmt(busySecDay/3600)+" busy hr/day on one cluster, over 24. That needs concurrency / multi-cluster — use Technical mode instead of a capped Simple estimate.");
     var bd=billedDay(busySecDay,bursts,sSuspend,"Simple mode");
     busyHrsMonth=busySecDay/3600*sDays;
     billedHrsMonth=bd.never&&bd.billedSec>0?730:bd.billedSec/3600*sDays;
     if(bd.never&&busyHrsMonth>730){notes.push("Busy time alone exceeds 730 hr/month, so it is capped at 730 — a warehouse cannot bill more hours than a month holds.");busyHrsMonth=730;}
     var idleHrsMonth=bd.never&&bd.billedSec>0?Math.max(0,730-busyHrsMonth):bd.idleSec/3600*sDays;
     whCredits=rateUsed*billedHrsMonth;
     idleCredits=rateUsed*idleHrsMonth;
     if(pipeGB>0)slCredits+=pipeGB*0.0037;
     L.push("Simple mode — the warehouse was picked for you (a starting point, not a sizing proof):");
     L.push("  "+SIZES[sizeIdx]+" Gen2 ("+fmt(GEN1[sizeIdx])+" x "+fmt(gen2Mult())+" = "+fmt(rateUsed)+" credits/hr on "+region.cloud+") — from "+fmt(dataTB)+" TB stored and "+fmt(qpd)+" queries/day");
     L.push("  Busy time: "+fmt(qpd)+" queries x "+fmt(qsec)+"s = "+fmt(busySecDay/3600)+" hr/day, serially on one cluster");
     if(bd.never&&bd.billedSec>0)L.push("  AUTO_SUSPEND = 0 means never suspend: billed 730 hr/month once started, of which idle = 730 - "+fmt(busyHrsMonth)+" = "+fmt(idleHrsMonth)+" hr/month");
     else L.push("  Billed time: busy "+fmt(busySecDay/3600)+" hr/day + "+fmt(bursts)+" start(s) x "+fmt(Math.max(sSuspend,60))+"s billed idle tail"+(sSuspend<60?" (60-second minimum per start; AUTO_SUSPEND="+fmt(sSuspend)+"s bills as 60s)":"")+" = "+fmt(bd.billedSec/3600)+" hr/day x "+fmt(sDays)+" days = "+fmt(billedHrsMonth)+" hr/month (60-second minimum per start applied)");
     L.push("Warehouse compute: "+fmt(rateUsed)+" credits/hr x "+fmt(billedHrsMonth)+" billed hr = "+fmt(whCredits)+" credits x "+money(price)+" = "+money(whCredits*price));
     L.push("  Idle waste inside that: "+fmt(idleHrsMonth)+" idle hr x "+fmt(rateUsed)+" = "+fmt(idleCredits)+" credits = "+money(idleCredits*price)+" ("+(billedHrsMonth>0?fmt(100*idleHrsMonth/billedHrsMonth,1):"0")+"% of billed warehouse time)");
     if(slCredits>0)L.push("Snowpipe loading: "+fmt(pipeGB)+" GB x 0.0037 = "+fmt(slCredits)+" credits = "+money(slCredits*price));
     L.push("Cloud services: not estimated in Simple mode — they bill at 4.4 credits/hr of use only above 10% of each day's warehouse credits, and Simple mode does not ask for cloud-services usage. Switch to Technical mode to include them.");
     if(dataTB>200)notes.push("Simple sizing caps at 2X-Large (3X-Large with >2,000 queries/day) however large the data volume — above ~200 TB use Technical mode and load-test; this estimate may under-size.");
     notes.push("Simple sizing is a heuristic from data volume + query count only. Spilling, queueing and concurrency decide the real size — check QUERY_HISTORY / WAREHOUSE_LOAD_HISTORY, or paste a CSV below.");
   } else {
     var sizeIdx2=idx("sfSize","Warehouse size",10);
     var gen=sel("sfGen","Warehouse generation",["gen1","gen2","sp"]);
     sizeUsed=sizeIdx2; rateUsed=rateFor(sizeIdx2,gen);
     var genLabel=gen==="gen2"?"Gen2":(gen==="sp"?"Snowpark-optimized (MEMORY_16X)":"Gen1");
     minClusters=num("sfMinClusters","MIN_CLUSTER_COUNT",1,null,true);
     maxClusters=num("sfMaxClusters","MAX_CLUSTER_COUNT",1,null,true);
     avgClusters=num("sfClusters","Average clusters running while busy",0,null,false);
     var policy=sel("sfScalingPolicy","Scaling policy",["standard","economy"]);
     if(maxClusters<minClusters)throw new Error("MAX_CLUSTER_COUNT ("+fmt(maxClusters)+") is below MIN_CLUSTER_COUNT ("+fmt(minClusters)+"). Fix the pair — they were not swapped silently.");
     if(maxClusters>CLUSTER_CAP[sizeIdx2])throw new Error("MAX_CLUSTER_COUNT "+fmt(maxClusters)+" exceeds the "+fmt(CLUSTER_CAP[sizeIdx2])+"-cluster limit for a "+SIZES[sizeIdx2]+" warehouse (Snowsight itself caps at 10; higher values need SQL).");
     if(avgClusters<minClusters||avgClusters>maxClusters)throw new Error("Average clusters while busy ("+fmt(avgClusters)+") must lie between MIN_CLUSTER_COUNT ("+fmt(minClusters)+") and MAX_CLUSTER_COUNT ("+fmt(maxClusters)+"). It was not clamped into range.");
     if(edIdx===0&&maxClusters>1)throw new Error("Multi-cluster warehouses (MAX_CLUSTER_COUNT = "+fmt(maxClusters)+") require Enterprise edition or higher; Standard was selected. Change the edition or set MAX_CLUSTER_COUNT to 1 — this combination cannot run as entered.");
     var pattern=sel("sfPattern","Runtime pattern",["hours","always"]);
     var busyHrsDay=num("sfHours","Busy query hours / day",0,24,false);
     var daysT=num("sfDays","Days / month",1,31,true);
     var starts=num("sfStartsPerDay","Warehouse starts / resumes per day",0,null,true);
     var suspendSec=num("sfAutoSuspendSec","AUTO_SUSPEND idle seconds",0,86400,true);
     if(pattern==="hours"&&busyHrsDay>0&&starts===0)throw new Error("Busy query hours/day is "+fmt(busyHrsDay)+" but starts/resumes per day is 0. A suspended warehouse needs a start to run queries — enter at least 1, or use Always on.");
     var busySecDay2=busyHrsDay*3600, idleHrsMonth2, bd2=null;
     if(pattern==="always"){
       daysEff=730/24; billedHrsMonth=730; busyHrsMonth=busyHrsDay*daysEff;
       if(busyHrsMonth>730){notes.push("Busy time exceeds the 730 hr in a month, so busy time is capped at 730 hr.");busyHrsMonth=730;}
       idleHrsMonth2=Math.max(0,730-busyHrsMonth);
       notes.push("Always on: billed 730 hr/month at the running cluster count; Days/month, starts/day and AUTO_SUSPEND do not change that and were ignored for billed time. Busy hours are read as per calendar day ("+fmt(busyHrsDay)+" x "+fmt(daysEff)+" days).");
     } else {
       bd2=billedDay(busySecDay2,starts,suspendSec,"Technical mode");
       if(bd2.never&&bd2.billedSec>0){
         daysEff=730/24; billedHrsMonth=730; busyHrsMonth=busyHrsDay*daysT;
         if(busyHrsMonth>730){notes.push("Busy time ("+fmt(busyHrsMonth)+" hr) exceeds the 730 hr in a month, so busy time is capped at 730 hr — check busy hours/day x days.");busyHrsMonth=730;}
         idleHrsMonth2=Math.max(0,730-busyHrsMonth);
         notes.push("AUTO_SUSPEND = 0 means the warehouse never suspends once started, so it bills 730 hr/month — including non-workdays — not just "+fmt(daysT)+" days. Set a suspend timeout (60-600s is typical) if that is not intended.");
       } else {
         daysEff=daysT; billedHrsMonth=bd2.billedSec/3600*daysT; busyHrsMonth=busyHrsDay*daysT; idleHrsMonth2=bd2.idleSec/3600*daysT;
       }
     }
     /* Busy time bills at the average cluster count; the idle tail bills at
        MIN_CLUSTER_COUNT (extra clusters shut down, the floor stays up). */
     var busyCredits=rateUsed*avgClusters*busyHrsMonth;
     idleCredits=rateUsed*minClusters*idleHrsMonth2;
     whCredits=busyCredits+idleCredits;
     var mode2=minClusters===maxClusters?(minClusters>1?"Maximized (min = max)":"Single-cluster"):"Auto-scale";
     L.push("Warehouse: "+SIZES[sizeIdx2]+" "+genLabel+" — "+(gen==="gen2"?(fmt(GEN1[sizeIdx2])+" x "+fmt(gen2Mult())+" = "):"")+fmt(rateUsed)+" credits/hr per cluster");
     L.push("  Size ladder (Gen1 credits/hr): "+SIZES.map(function(s,i){return s+" "+fmt(GEN1[i]);}).join(" · ")+" — Gen2 is x"+fmt(gen2Mult())+" on "+region.cloud+" up to 4X-Large only");
     L.push("  Clusters: min "+fmt(minClusters)+", average while busy "+fmt(avgClusters)+", max "+fmt(maxClusters)+" ("+mode2+(minClusters<maxClusters?(", "+(policy==="economy"?"Economy policy — a new cluster starts only for ~6+ minutes of queued work, trading queue time for credits":"Standard policy — a new cluster starts as soon as queries queue, favouring latency")):", scaling policy has no effect")+")");
     L.push("  Burn rate: floor "+fmt(rateUsed*minClusters)+" credits/hr while up, average busy "+fmt(rateUsed*avgClusters)+" credits/hr, ceiling "+fmt(rateUsed*maxClusters)+" credits/hr at max clusters");
     if(pattern==="always")L.push("  Billed time: 730 hr/month always on; busy "+fmt(busyHrsMonth)+" hr, idle "+fmt(idleHrsMonth2)+" hr");
     else if(bd2.never&&bd2.billedSec>0)L.push("  Billed time: never suspends = 730 hr/month; busy "+fmt(busyHrsMonth)+" hr, idle "+fmt(idleHrsMonth2)+" hr");
     else L.push("  Billed time: busy "+fmt(busyHrsDay)+" hr/day + "+fmt(starts)+" start(s) x "+fmt(Math.max(suspendSec,60))+"s billed idle tail"+(suspendSec<60?" (60-second minimum per start; AUTO_SUSPEND="+fmt(suspendSec)+"s bills as 60s)":"")+" = "+fmt(bd2.billedSec/3600)+" hr/day x "+fmt(daysT)+" days = "+fmt(billedHrsMonth)+" hr/month (60-second minimum per start applied)");
     L.push("Warehouse compute: busy "+fmt(rateUsed)+" x "+fmt(avgClusters)+" cluster(s) x "+fmt(busyHrsMonth)+" hr = "+fmt(busyCredits)+" credits + idle tail "+fmt(rateUsed)+" x "+fmt(minClusters)+" cluster(s) x "+fmt(idleHrsMonth2)+" hr = "+fmt(idleCredits)+" credits");
     L.push("  Total warehouse: "+fmt(whCredits)+" credits x "+money(price)+" = "+money(whCredits*price)+" — idle waste is "+fmt(idleCredits)+" credits = "+money(idleCredits*price)+(whCredits>0?" ("+fmt(100*idleCredits/whCredits,1)+"% of warehouse credits)":""));
     if(gen==="gen2"){
       var g1Busy=GEN1[sizeIdx2]*avgClusters*busyHrsMonth,g1Idle=GEN1[sizeIdx2]*minClusters*idleHrsMonth2;
       L.push("  Same billed hours on Gen1: "+fmt(g1Busy+g1Idle)+" credits = "+money((g1Busy+g1Idle)*price)+". Gen2 at x"+fmt(gen2Mult())+" pays off only if it cuts busy runtime by more than "+fmt(100*(1-1/gen2Mult()),1)+"% (idle tails do not speed up).");
     }
     if(suspendSec>60&&pattern==="hours"&&starts>0){
       var saveSecDay=Math.min(bd2.idleSec,starts*(suspendSec-60));
       var saveCredits=rateUsed*minClusters*(saveSecDay/3600)*daysT;
       if(saveCredits>0)L.push("  Auto-suspend lever: cutting AUTO_SUSPEND from "+fmt(suspendSec)+"s to 60s would remove up to "+fmt(saveCredits)+" idle credits/month = "+money(saveCredits*price)+", if the gaps between bursts really exceed 60s (cache is dropped on suspend).");
     }
     /* Cloud services: 4.4 credits/hr, billed only above 10% of the same
        day's warehouse credits. Serverless is NOT in that base. */
     var csH=num("sfCsHours","Cloud-services hours / day",0,null,false);
     var whDaily=daysEff>0?whCredits/daysEff:0;
     var csDaily=4.4*csH, allowance=Math.min(csDaily,0.10*whDaily), csBilledDaily=csDaily-allowance;
     csCredits=csBilledDaily*daysEff;
     L.push("Cloud services: "+fmt(csH)+" hr/day x 4.4 = "+fmt(csDaily)+" credits/day used; daily allowance = min(used, 10% of "+fmt(whDaily)+" warehouse credits/day) = "+fmt(allowance)+"; billed "+fmt(csBilledDaily)+"/day x "+fmt(daysEff)+" days = "+fmt(csCredits)+" credits = "+money(csCredits*price));
     L.push("  The 10% adjustment is per UTC day on warehouse credits only — serverless credits do not raise the allowance, and unused allowance does not carry to another day.");
     /* Serverless */
     var slParts=[];
     function slLine(id,label,mult){ var h=num(id,label+" compute-hours / month",0,null,false); var c=h*mult; if(h>0)slParts.push(label+" "+fmt(h)+" compute-hr x "+fmt(mult)+" = "+fmt(c)); return c; }
     var sl2x=slLine("sfSlCluster","Automatic clustering (classic)",2)+slLine("sfSlMv","Materialized view upkeep",2)+slLine("sfSlSearch","Search optimization",2)+slLine("sfSlRepl","Replication",2);
     var slQ=slLine("sfSlQas","Query acceleration",1);
     var slT=slLine("sfSlTasks","Serverless tasks",0.9);
     var slF=slLine("sfSlFlex","Serverless tasks Flex",0.5);
     var pipeGB2=num("sfPipeGB","Snowpipe GB / month",0,null,false),pipeC=pipeGB2*0.0037;
     if(pipeGB2>0)slParts.push("Snowpipe "+fmt(pipeGB2)+" GB x 0.0037 = "+fmt(pipeC));
     var pipeSGB=num("sfPipeStreamingGB","Snowpipe Streaming GB / month",0,null,false),pipeSC=pipeSGB*0.0037;
     if(pipeSGB>0)slParts.push("Snowpipe Streaming "+fmt(pipeSGB)+" uncompressed GB x 0.0037 = "+fmt(pipeSC));
     var optimaGB=num("sfSlOptimaGB","Optima Clustering GB / month",0,null,false),optimaC=optimaGB*0.007;
     if(optimaGB>0)slParts.push("Optima Clustering "+fmt(optimaGB)+" uncompressed GB x 0.007 = "+fmt(optimaC)+" (before any overlap reduction)");
     slCredits=sl2x+slQ+slT+slF+pipeC+pipeSC+optimaC;
     L.push("Serverless features: "+fmt(slCredits)+" credits"+(slParts.length?" ("+slParts.join("; ")+")":" — none entered")+" = "+money(slCredits*price));
     if(slCredits>0)notes.push("Serverless cloud-services usage (Table 5 cloud-services multipliers) is excluded: it depends on actual cloud-services compute-hours, which the inputs do not state, and it never counts toward the 10% adjustment.");
     egCost=num("sfEgRegionTB","TB out / month — other region",0,null,false)*num("sfEgRegionRate","$ per TB — other region",0,null,false)
           +num("sfEgCloudTB","TB out / month — other cloud/internet",0,null,false)*num("sfEgCloudRate","$ per TB — other cloud/internet",0,null,false);
     L.push("Data transfer out: "+money(egCost)+" (billed in dollars, not credits; same-region transfer is free)");
     if(egCost===0&&(num("sfEgRegionTB","TB out / month — other region",0,null,false)>0||num("sfEgCloudTB","TB out / month — other cloud/internet",0,null,false)>0))
       notes.push("Data transfer volume was entered with a $0/TB rate, so transfer is priced at $0 — enter your region's rate if that was not intended.");
     /* Right-sizing */
     var peak=num("sfPeakConcurrency","Peak concurrent queries",0,null,true);
     var avgQ=num("sfAvgQuerySec","Average query runtime (seconds)",0,null,false);
     var queuePct=num("sfQueuePct","Queued time (% of elapsed)",0,100,false);
     L.push("Right-sizing:");
     if(peak===0&&avgQ===0&&queuePct===0){
       L.push("  Not assessed — peak concurrency, average runtime and queued % are all 0. Enter them (QUERY_HISTORY / WAREHOUSE_LOAD_HISTORY) for a scale-up vs scale-out call.");
     } else {
       if(peak>0){
         var need=Math.ceil(peak/8);
         L.push("  Concurrency: peak "+fmt(peak)+" queries / 8 concurrent per cluster (default MAX_CONCURRENCY_LEVEL) = "+fmt(need)+" cluster(s) needed at peak; configured min/avg/max = "+fmt(minClusters)+"/"+fmt(avgClusters)+"/"+fmt(maxClusters));
         if(need>maxClusters)L.push("  -> Scale OUT: raise MAX_CLUSTER_COUNT to at least "+fmt(need)+" (Enterprise+) or queries queue at peak. A bigger size does not fix concurrency. Ceiling would become "+fmt(rateUsed*need)+" credits/hr.");
         else if(need<minClusters)L.push("  -> Floor is too high: MIN_CLUSTER_COUNT "+fmt(minClusters)+" > peak need "+fmt(need)+"; lowering min to "+fmt(need)+" cuts the idle-tail burn from "+fmt(rateUsed*minClusters)+" to "+fmt(rateUsed*need)+" credits/hr while up.");
         else L.push("  -> Cluster range covers peak concurrency on the 8-per-cluster assumption; verify against queued time before changing it.");
       }
       if(queuePct>0){
         if(queuePct>=20)L.push("  Queueing: "+fmt(queuePct)+"% of elapsed is queued (>=20%) — scale out (more clusters)"+(policy==="economy"&&minClusters<maxClusters?", or move Economy -> Standard if latency matters":"")+" before scaling up.");
         else L.push("  Queueing: "+fmt(queuePct)+"% of elapsed is queued (<20%) — concurrency is not the obvious bottleneck; look at runtime/spill first.");
       }
       if(avgQ>0){
         L.push("  Runtime: average query "+fmt(avgQ)+"s; at "+fmt(rateUsed)+" credits/hr one query occupying a cluster for that long is "+fmt(rateUsed*avgQ/3600)+" credits (shared clusters split this across concurrent queries)");
         if(avgQ<=5&&sizeIdx2>=2){ var downGen=(gen==="sp"&&sizeIdx2===2)?"gen1":gen; L.push("  -> Trial one size DOWN ("+SIZES[sizeIdx2-1]+(downGen!==gen?" Gen1 — Snowpark-optimized starts at Medium":"")+", "+fmt(rateFor(sizeIdx2-1,downGen))+" credits/hr): sub-5s queries on "+SIZES[sizeIdx2]+" rarely use the extra compute, and even if runtime doubles the credits per query are unchanged. Watch spill and queueing."); }
         else if(avgQ>=300&&sizeIdx2<9&&(gen!=="gen2"||sizeIdx2<7))L.push("  -> Trial one size UP ("+SIZES[sizeIdx2+1]+", "+fmt(rateFor(sizeIdx2+1,gen))+" credits/hr) only as an experiment: it must cut runtime below "+fmt(avgQ/2)+"s (more than 50% faster) to save credits; otherwise it costs more for the same work.");
         else L.push("  -> Keep "+SIZES[sizeIdx2]+" for now: runtime alone does not justify a size change. Tune SQL, clustering and cache hit rate, then re-measure spill/queueing.");
       }
     }
   }

   /* Storage: active + Time Travel + Fail-safe + stage/clone, GB-month. */
   var activeTB=num("sfStorageTB","Active storage (TB)",0,null,false); /* one storage source in both modes; sfSDataTB only sizes the Simple warehouse */
   var ttGB=num("sfStorageTTGB","Time Travel storage (GB)",0,null,false);
   var failGB=num("sfStorageFailGB","Fail-safe storage (GB)",0,null,false);
   var stageGB=num("sfStorageStageGB","Internal stage + clone-retained (GB)",0,null,false);
   var activeGB=activeTB*1024,totalGB=activeGB+ttGB+failGB+stageGB,totalTB=totalGB/1024;
   var storageCost=totalTB*region.storage;
   L.push("Storage: active "+fmt(activeTB)+" TB ("+fmt(activeGB)+" GB) + Time Travel "+fmt(ttGB)+" GB + Fail-safe "+fmt(failGB)+" GB + stage/clone "+fmt(stageGB)+" GB = "+fmt(totalGB)+" GB-month = "+fmt(totalTB)+" TB-month");
   L.push("  "+fmt(totalTB)+" TB x "+money(region.storage)+"/TB-month ($"+fmt(region.storage/1024,6)+"/GB-month) = "+money(storageCost)+" / month, on the daily average of compressed bytes");

   var aiN=num("sfAiCredits","AI Credits / month",0,null,false);
   var aiScope=sel("sfAiScope","AI Credit pricing",["global","regional"]);
   if(aiN>0){ var aiRate=aiScope==="regional"?2.20:2.00; aiCost=aiN*aiRate; L.push("AI Credits (Cortex — a separate currency): "+fmt(aiN)+" x "+money(aiRate)+" = "+money(aiCost)+" — capacity discounts do not apply to AI Credits"); }

   var totalCredits=whCredits+csCredits+slCredits;
   var computeCost=totalCredits*price;
   var total=computeCost+storageCost+egCost+aiCost;
   var annual=growth===0?total*12:total*((Math.pow(1+growth/100,12)-1)/(growth/100));
   L.push("");
   L.push("ESTIMATE — "+EDITIONS[edIdx]+" · "+region.cloud+" — "+region.name+" · "+(contract==="capacity"?"Capacity":"On-demand"));
   L.push("Per-credit price: "+money(listPrice)+" list"+(customPrice>0?(" overridden by custom "+money(customPrice)):(disc>0?(" less "+fmt(disc)+"% capacity discount = "+money(price)):""))+" · Platform credits: warehouse "+fmt(whCredits)+" + cloud services billed "+fmt(csCredits)+" + serverless "+fmt(slCredits)+" = "+fmt(totalCredits)+" / month");
   L.push("Monthly total: compute "+money(computeCost)+" + storage "+money(storageCost)+" + transfer "+money(egCost)+" + AI "+money(aiCost)+" = "+money(total));
   L.push("Annual projection: "+money(annual)+(growth===0?" (= monthly x 12, no growth)":(" (monthly "+money(total)+" growing "+fmt(growth)+"%/month for 12 months: sum of "+money(total)+" x (1+"+fmt(growth/100)+")^0..11)")));
   L.push("");
   L.push("The same setup on every edition in this region ("+(contract==="capacity"?"same "+fmt(disc)+"% capacity discount":"on-demand list")+(customPrice>0?"; custom price applies to the selected edition only":"")+"):");
   EDITIONS.forEach(function(e,i){
     var p=(customPrice>0&&i===edIdx)?customPrice:region.p[i]*(1-disc/100);
     var t=totalCredits*p+storageCost+egCost+aiCost;
     L.push("  "+e+": "+fmt(totalCredits)+" credits x "+money(p)+" + "+money(storageCost+egCost+aiCost)+" non-credit = "+money(t)+" / month");
   });
   if(edIdx===3)notes.push("VPS also carries a separate annual deployment fee set in the order form — it is not published and is not included here.");
   notes.push(contract==="capacity"
     ?"Capacity: the "+fmt(disc)+"% discount is applied to platform credits only, not storage, transfer or AI Credits. Unused capacity credits and rollover terms are contract-specific and not modelled."
     :"On-demand has no minimum charge and no discount. Capacity contracts typically cut credit prices in exchange for a committed spend — switch Credit contract to Capacity and enter your discount to model it.");
   notes.push("Storage bills on the daily average of compressed bytes, including Time Travel, Fail-safe, clone-retained and internal-stage bytes. Enter compressed volume — raw volume overstates it. Transient/temporary tables have no Fail-safe and at most 1 day of Time Travel.");
   notes.push("One warehouse is modelled. For several warehouses, run each pattern and add the credits — or paste metering history below for the account total.");
   if(notes.length){ L.push(""); L.push("Notes:"); notes.forEach(function(n){L.push("  - "+n);}); }

   /* ---- Optional CSV analysis (separate from the estimate) ---- */
   var csvEl=(typeof $==="function")?$("sfCsv"):null;
   var csvText=csvEl&&csvEl.value!==undefined?String(csvEl.value):"";
   if(csvText.trim()!==""){
     L.push("");
     L.push(analyseCsv(csvText,price));
   }
   L.push("");
   L.push("Prices: Snowflake Service Consumption Table, effective "+TABLE_DATE+". On-demand list prices in USD, before tax and any contract discount. Snowflake reissues the table frequently — re-check the current table before budgeting. This is an estimate, not a quote.");
   return L.join("\n");

   function parseCsv(text){
     var firstLine=text.replace(/^\uFEFF/,"").split(/\r?\n/)[0]||"";
     var delim=[",","\t",";"].sort(function(a,b){return firstLine.split(b).length-firstLine.split(a).length;})[0];
     var rows=[],row=[],field="",inQ=false,i,c;
     var src=text.replace(/^\uFEFF/,"");
     for(i=0;i<src.length;i++){
       c=src[i];
       if(inQ){
         if(c==='"'){ if(src[i+1]==='"'){field+='"';i++;} else inQ=false; }
         else field+=c;
       } else if(c==='"'&&field===""){ inQ=true; }
       else if(c===delim){ row.push(field); field=""; }
       else if(c==="\n"||c==="\r"){
         if(c==="\r"&&src[i+1]==="\n")i++;
         row.push(field); field="";
         if(row.length>1||row[0].trim()!=="")rows.push(row);
         row=[];
       } else field+=c;
     }
     if(inQ)throw new Error("CSV has an unterminated quoted field — re-export or fix the quoting; nothing was guessed.");
     row.push(field);
     if(row.length>1||row[0].trim()!=="")rows.push(row);
     return rows;
   }
   function analyseCsv(text,creditPrice){
     var rows=parseCsv(text);
     if(rows.length<2)throw new Error("CSV needs a header row plus at least one data row. Got "+rows.length+" row(s).");
     var head=rows[0].map(function(h){return h.trim().toLowerCase().replace(/[\s-]+/g,"_");});
     var seenHead={};
     head.forEach(function(h){if(h&&seenHead[h])throw new Error("CSV header repeats column \""+h+"\" — remove the duplicate so values are not read from the wrong column.");seenHead[h]=1;});
     for(var ri=1;ri<rows.length;ri++)
       if(rows[ri].length!==head.length)throw new Error("CSV line "+(ri+1)+" has "+rows[ri].length+" cells for "+head.length+" header columns — extra/missing cells were not silently dropped or padded. Fix the export.");
     function col(names){ for(var i=0;i<names.length;i++){var j=head.indexOf(names[i]); if(j>=0)return j;} return -1; }
     var cWh=col(["warehouse_name","warehouse"]),cUser=col(["user_name","user"]),
         cCredits=col(["credits_used","credits","total_credits"]),
         cCompute=col(["credits_used_compute","compute_credits"]),
         cCs=col(["credits_used_cloud_services","cloud_services_credits"]),
         cExec=col(["execution_time","execution_time_ms","total_execution_time"]),
         cElapsed=col(["total_elapsed_time","elapsed_time"]),
         cQueued=col(["queued_overload_time","queued_time"]),
         cStart=col(["start_time","usage_date","date"]),
         cEnd=col(["end_time"]),cSize=col(["warehouse_size","size"]);
     var isMetering=cCompute>=0||cCs>=0||cCredits>=0;
     var isQuery=cExec>=0||cElapsed>=0||cUser>=0;
     if(!isMetering&&!isQuery)throw new Error("CSV header not recognised: ["+rows[0].join(", ")+"]. Expected WAREHOUSE_METERING_HISTORY columns (WAREHOUSE_NAME, CREDITS_USED, CREDITS_USED_COMPUTE, CREDITS_USED_CLOUD_SERVICES, START_TIME) or QUERY_HISTORY columns (WAREHOUSE_NAME, USER_NAME, EXECUTION_TIME, TOTAL_ELAPSED_TIME, QUEUED_OVERLOAD_TIME, START_TIME).");
     function cellNum(r,c,label,line){
       if(c<0)return null;
       var s=String(r[c]===undefined?"":r[c]).trim();
       if(s===""||s.toLowerCase()==="null")return null;
       if(s.indexOf(",")>=0&&!/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))
         throw new Error("CSV line "+line+": "+label+" value \""+s+"\" has an ambiguous comma (decimal comma vs thousands separator) — re-export with a dot decimal separator; it was not guessed.");
       var v=Number(s.replace(/,/g,""));
       if(!isFinite(v))throw new Error("CSV line "+line+": "+label+" must be numeric, got \""+s+"\". Fix the export — the row was not skipped silently.");
       if(v<0)throw new Error("CSV line "+line+": "+label+" is negative ("+s+"). Metering/query exports should not contain negative credits or times.");
       return v;
     }
     function top(map,total,unit,limit){
       return Object.keys(map).map(function(k){return[k,map[k]];}).sort(function(a,b){return b[1]-a[1];}).slice(0,limit)
         .map(function(kv){return "    "+kv[0]+": "+fmt(kv[1])+" "+unit+(total>0?" ("+fmt(100*kv[1]/total,1)+"%)":"");});
     }
     var out=["CSV ANALYSIS (separate from the estimate above — not added to it)"];
     var dates={},dateList=[];
     function dateKey(r){
       if(cStart<0)return null;
       var s=String(r[cStart]||"").trim(),m=s.match(/(\d{4}-\d{2}-\d{2})/);
       return m?m[1]:null;
     }
     if(isMetering){
       var totCredits=0,totCompute=0,totCs=0,byWh={},mismatch=0,hasSplit=cCompute>=0||cCs>=0;
       for(var i=1;i<rows.length;i++){
         var r=rows[i],line=i+1;
         var cr=cellNum(r,cCredits,"CREDITS_USED",line),comp=cellNum(r,cCompute,"CREDITS_USED_COMPUTE",line),cs=cellNum(r,cCs,"CREDITS_USED_CLOUD_SERVICES",line);
         if(cr===null&&comp===null&&cs===null)throw new Error("CSV line "+line+": no credit value in any credits column. Fix the export — the row was not treated as 0 silently.");
         comp=comp||0; cs=cs||0;
         var rowTotal=cr!==null?cr:comp+cs;
         if(cr!==null&&hasSplit&&Math.abs(cr-(comp+cs))>0.01)mismatch++;
         totCredits+=rowTotal; totCompute+=comp; totCs+=cs;
         var wh=cWh>=0&&String(r[cWh]||"").trim()?String(r[cWh]).trim():"(no warehouse column)";
         byWh[wh]=(byWh[wh]||0)+rowTotal;
         var dk=dateKey(r);
         if(dk){ if(!dates[dk]){dates[dk]={compute:0,cs:0};dateList.push(dk);} dates[dk].compute+=comp; dates[dk].cs+=cs; }
       }
       out.push("  Source read as WAREHOUSE_METERING_HISTORY: "+fmt(rows.length-1)+" data row(s)");
       out.push("  Total credits used (before cloud-services adjustment): "+fmt(totCredits)+(hasSplit?" = compute "+fmt(totCompute)+" + cloud services "+fmt(totCs):" (no compute/cloud-services split in the export)")+" x "+money(creditPrice)+" = "+money(totCredits*creditPrice));
       if(mismatch)out.push("  Warning: "+fmt(mismatch)+" row(s) where CREDITS_USED differs from compute + cloud services by more than 0.01 — totals above use CREDITS_USED as exported; check the export grain.");
       out.push("  Top warehouses by credits:"); out=out.concat(top(byWh,totCredits,"credits",5));
       if(dateList.length&&hasSplit){
         var billed=0;
         dateList.sort().forEach(function(d){ var a=dates[d]; billed+=a.compute+Math.max(0,a.cs-0.10*a.compute); });
         out.push("  Cloud-services adjustment by exported date ("+fmt(dateList.length)+" day(s)): billed = sum over days of compute + max(0, cloud services - 10% of compute) = "+fmt(billed)+" credits = "+money(billed*creditPrice)+" (adjustment waived "+fmt(totCredits-billed)+" credits). Dates are grouped as exported, not converted to UTC.");
         out.push("  Run-rate: "+fmt(billed/dateList.length)+" billed credits/day x "+fmt(365/12)+" days = "+fmt(billed/dateList.length*365/12)+" credits/month = "+money(billed/dateList.length*365/12*creditPrice)+"/month at this credit price");
       } else {
         out.push("  Cloud-services adjustment cannot be applied exactly without both a date column and the compute/cloud-services split (it is daily). Billed credits lie between "+fmt(totCompute||totCredits)+" and "+fmt(totCredits)+".");
       }
       out.push("  Idle estimate: metering history alone cannot prove idle time (it shows credits per hour, not whether queries ran). Paste QUERY_HISTORY with START_TIME/END_TIME for a gap-based idle estimate, or join metering to query counts per warehouse-hour.");
     }
     if(isQuery){
       if(isMetering){dates={};dateList=[];}
       var qCount=0,execMs=0,elapsedMs=0,queuedMs=0,byWhQ={},byUser={},byWhExec={},intervals={},sizeByWh={};
       for(var j=1;j<rows.length;j++){
         var q=rows[j],ql=j+1;
         var ex=cellNum(q,cExec,"EXECUTION_TIME (ms)",ql),el2=cellNum(q,cElapsed,"TOTAL_ELAPSED_TIME (ms)",ql),qu=cellNum(q,cQueued,"QUEUED_OVERLOAD_TIME (ms)",ql);
         qCount++; execMs+=ex||0; elapsedMs+=el2||0; queuedMs+=qu||0;
         var whq=cWh>=0&&String(q[cWh]||"").trim()?String(q[cWh]).trim():"(no warehouse)";
         byWhQ[whq]=(byWhQ[whq]||0)+1; byWhExec[whq]=(byWhExec[whq]||0)+(ex||0)/1000;
         var usr=cUser>=0&&String(q[cUser]||"").trim()?String(q[cUser]).trim():"(no user column)";
         byUser[usr]=(byUser[usr]||0)+(ex||0)/1000;
         if(cSize>=0&&String(q[cSize]||"").trim())sizeByWh[whq]=String(q[cSize]).trim();
         if(cStart>=0){
           var st=Date.parse(String(q[cStart]||"").trim());
           var en=cEnd>=0?Date.parse(String(q[cEnd]||"").trim()):NaN;
           if(isNaN(en)&&!isNaN(st)&&el2!==null)en=st+el2;
           if(!isNaN(st)&&!isNaN(en)&&en>=st){ (intervals[whq]=intervals[whq]||[]).push([st,en]); }
         }
         var dk2=dateKey(q);
         if(dk2&&!dates[dk2]){dates[dk2]=1;dateList.push(dk2);}
       }
       out.push("  Source read as QUERY_HISTORY: "+fmt(qCount)+" quer"+(qCount===1?"y":"ies")+" over "+fmt(Math.max(1,dateList.length))+" exported date(s). QUERY_HISTORY carries no credits — no credit total is invented from it.");
       out.push("  Execution time total: "+fmt(execMs/1000)+"s; elapsed total: "+fmt(elapsedMs/1000)+"s; queued overload total: "+fmt(queuedMs/1000)+"s"+(elapsedMs>0?" ("+fmt(100*queuedMs/elapsedMs,1)+"% of elapsed — "+(queuedMs/elapsedMs>=0.2?"at/above 20%, scale out before scaling up":"below 20%")+")":""));
       out.push("  Top warehouses by execution seconds:"); out=out.concat(top(byWhExec,execMs/1000,"execution s",5));
       out.push("  Top users by execution seconds:"); out=out.concat(top(byUser,execMs/1000,"execution s",5));
       var sizeIdxByName={"x-small":0,"xsmall":0,"small":1,"medium":2,"large":3,"x-large":4,"xlarge":4,"2x-large":5,"3x-large":6,"4x-large":7,"5x-large":8,"6x-large":9};
       var idleLines=[];
       Object.keys(intervals).forEach(function(wh){
         var iv=intervals[wh].sort(function(a,b){return a[0]-b[0];});
         var merged=[],cur=iv[0].slice();
         for(var k=1;k<iv.length;k++){ if(iv[k][0]<=cur[1])cur[1]=Math.max(cur[1],iv[k][1]); else{merged.push(cur);cur=iv[k].slice();} }
         merged.push(cur);
         var busy=0; merged.forEach(function(m){busy+=m[1]-m[0];});
         var span=merged[merged.length-1][1]-merged[0][0];
         var idleSec=Math.max(0,(span-busy)/1000);
         var sz=sizeByWh[wh]?sizeIdxByName[sizeByWh[wh].toLowerCase()]:undefined;
         idleLines.push("    "+wh+": span "+fmt(span/3600000)+" hr, busy (merged query intervals) "+fmt(busy/3600000)+" hr, idle-within-span "+fmt(idleSec/3600)+" hr"+(sz!==undefined?(" — at "+SIZES[sz]+" Gen1 "+fmt(GEN1[sz])+" credits/hr and one cluster that idle span is up to "+fmt(GEN1[sz]*idleSec/3600)+" credits if the warehouse stayed up through it (auto-suspend should have cut most of it)"):" — add WAREHOUSE_SIZE to price the idle span in credits"));
       });
       if(idleLines.length){ out.push("  Idle estimate (gap-based, one cluster assumed; proof needs metering + events):"); out=out.concat(idleLines); }
       else out.push("  Idle estimate: needs parseable START_TIME plus END_TIME or TOTAL_ELAPSED_TIME per query — not present/parseable in this export, so no idle figure is invented.");
     }
     return out.join("\n");
   }
 }});
