/* Stackpile tool: snowflake-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-cost",{id:"snowflake-cost",cat:"Data Engineering",name:"Snowflake Cost Calculator",desc:"Estimate a full monthly Snowflake bill: pick your cloud, region and edition for the real per-credit price, then warehouse size and generation, runtime, storage, cloud services, serverless features, data transfer and AI credits. Business questions in Simple mode, full controls in Technical mode. Prices from Snowflake's Service Consumption Table, effective December 7, 2026.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="sfMode">Mode</label><select id="sfMode"><option value="simple">Simple — business questions only</option><option value="tech" selected>Technical — full controls</option></select></div><div><label class="f" for="sfEdition">Edition</label><select id="sfEdition"><option value="0">Standard</option><option value="1" selected>Enterprise</option><option value="2">Business Critical</option><option value="3">Virtual Private Snowflake (VPS)</option></select></div></div><div class="row"><div><label class="f" for="sfRegion">Cloud &amp; region</label><select id="sfRegion"><option value="0">AWS — US East (N. Virginia)</option></select></div></div><div class="sf-line" id="sfPriceLine"></div><div id="sfSimple" style="display:none"><div class="row"><div><label class="f" for="sfSDataTB">Data stored (TB)</label><input type="number" id="sfSDataTB" value="10" min="0" step="any"></div><div><label class="f" for="sfSQueries">Queries / day</label><input type="number" id="sfSQueries" value="500" min="0" step="any"></div></div><div class="row"><div><label class="f" for="sfSQuerySec">Average seconds per query</label><input type="number" id="sfSQuerySec" value="20" min="1" step="any"></div><div><label class="f" for="sfSDays">Workdays / month</label><input type="number" id="sfSDays" value="22" min="1" max="31"></div></div><div class="row"><div><label class="f" for="sfSLoadGB">New data loaded / month (GB, via Snowpipe)</label><input type="number" id="sfSLoadGB" value="0" min="0" step="any"></div></div><p class="sf-note">Simple mode picks a warehouse size from your data volume and query load, uses Gen2 (the default for new warehouses), and bills each query at least 60 seconds — Snowflake minimum per warehouse start — plus 25% idle time before auto-suspend. Switch to Technical to control size, generation and clusters yourself.</p></div><div id="sfTech"><div class="row"><div><label class="f" for="sfSize">Warehouse size</label><select id="sfSize"><option value="0">X-Small — 1 credit/hr</option><option value="1">Small — 2 credits/hr</option><option value="2" selected>Medium — 4 credits/hr</option><option value="3">Large — 8 credits/hr</option><option value="4">X-Large — 16 credits/hr</option><option value="5">2X-Large — 32 credits/hr</option><option value="6">3X-Large — 64 credits/hr</option><option value="7">4X-Large — 128 credits/hr</option><option value="8">5X-Large — 256 credits/hr</option><option value="9">6X-Large — 512 credits/hr</option></select></div><div><label class="f" for="sfGen">Warehouse generation</label><select id="sfGen"><option value="gen2" selected>Gen2 — default for new warehouses</option><option value="gen1">Gen1</option><option value="sp">Snowpark-optimized (MEMORY_16X)</option></select></div></div><div class="row"><div><label class="f" for="sfClusters">Average clusters running (multi-cluster)</label><input type="number" id="sfClusters" value="1" min="1" step="any"></div><div><label class="f" for="sfPattern">Runtime pattern</label><select id="sfPattern"><option value="hours" selected>Scheduled hours</option><option value="always">Always on — 730 hr/month</option></select></div></div><div class="row"><div><label class="f" for="sfHours">Hours running / day</label><input type="number" id="sfHours" value="8" min="0" max="24" step="any"></div><div><label class="f" for="sfDays">Days / month</label><input type="number" id="sfDays" value="22" min="1" max="31"></div></div><div class="row"><div><label class="f" for="sfCsHours">Cloud-services hours / day (compilation, metadata, logins)</label><input type="number" id="sfCsHours" value="0" min="0" step="any"></div></div><p class="sf-note">Serverless features — compute-hours / month (multipliers from Table 5 of the Consumption Table):</p><div class="row"><div><label class="f" for="sfSlCluster">Automatic clustering (2x)</label><input type="number" id="sfSlCluster" value="0" min="0" step="any"></div><div><label class="f" for="sfSlMv">Materialized view upkeep (2x)</label><input type="number" id="sfSlMv" value="0" min="0" step="any"></div></div><div class="row"><div><label class="f" for="sfSlSearch">Search optimization (2x)</label><input type="number" id="sfSlSearch" value="0" min="0" step="any"></div><div><label class="f" for="sfSlRepl">Replication (2x)</label><input type="number" id="sfSlRepl" value="0" min="0" step="any"></div></div><div class="row"><div><label class="f" for="sfSlQas">Query acceleration (1x)</label><input type="number" id="sfSlQas" value="0" min="0" step="any"></div><div><label class="f" for="sfSlTasks">Serverless tasks (0.9x)</label><input type="number" id="sfSlTasks" value="0" min="0" step="any"></div></div><div class="row"><div><label class="f" for="sfSlFlex">Serverless tasks — Flex (0.5x)</label><input type="number" id="sfSlFlex" value="0" min="0" step="any"></div><div><label class="f" for="sfPipeGB">Snowpipe data loaded (GB / month, 0.0037 credits/GB)</label><input type="number" id="sfPipeGB" value="0" min="0" step="any"></div></div><p class="sf-note">Data transfer out (billed in dollars, not credits — rates default to AWS US East; edit them for your region):</p><div class="row"><div><label class="f" for="sfEgRegionTB">TB out / month — other region, same cloud</label><input type="number" id="sfEgRegionTB" value="0" min="0" step="any"></div><div><label class="f" for="sfEgRegionRate">$ per TB</label><input type="number" id="sfEgRegionRate" value="20" min="0" step="any"></div></div><div class="row"><div><label class="f" for="sfEgCloudTB">TB out / month — other cloud or internet</label><input type="number" id="sfEgCloudTB" value="0" min="0" step="any"></div><div><label class="f" for="sfEgCloudRate">$ per TB</label><input type="number" id="sfEgCloudRate" value="90" min="0" step="any"></div></div></div><div class="row"><div><label class="f" for="sfStorageTB">Storage (TB, compressed, monthly average)</label><input type="number" id="sfStorageTB" value="10" min="0" step="any"></div><div><label class="f" for="sfDiscount">Capacity contract discount on credit price (%)</label><input type="number" id="sfDiscount" value="0" min="0" max="95" step="any"></div></div><div class="row"><div><label class="f" for="sfAiCredits">AI Credits / month (Cortex — billed separately)</label><input type="number" id="sfAiCredits" value="0" min="0" step="any"></div><div><label class="f" for="sfAiScope">AI Credit pricing</label><select id="sfAiScope"><option value="global" selected>Global — $2.00 each</option><option value="regional">Regional routing — $2.20 each</option></select></div></div><p class="sf-note">Billing is per second with a 60-second minimum each time a warehouse starts; auto-suspend defaults to 600 seconds. Prices: Snowflake Service Consumption Table, effective December 7, 2026 — on-demand list, before tax and discounts.</p>',
 noInput:true,
 run:function(){
   if(typeof sfSyncUI==="function")sfSyncUI();
   function gv(id,def){var e=$(id);if(!e)return def;var v=parseFloat(e.value);return isNaN(v)?def:v;}
   function clamp(id,def,lo,hi,label){var v=gv(id,def);var c=Math.min(hi,Math.max(lo,v));if(c!==v)notes.push(label+" was entered as "+v+" and clamped to "+c+" — the estimate uses "+c+".");return c;}
   function gs(id,def){var e=$(id);return e?String(e.value):def;}
   var region=SF_REGIONS[parseInt(gs("sfRegion","0"),10)||0]||SF_REGIONS[0];
   var edIdx=parseInt(gs("sfEdition","1"),10)||0;
   var disc=Math.min(95,Math.max(0,gv("sfDiscount",0)));
   var price=region.p[edIdx]*(1-disc/100);
   var mode=gs("sfMode","tech");
   var L=[],notes=[];
   var whCredits=0,csCredits=0,slCredits=0;
   var storageTB=mode==="simple"?Math.max(0,gv("sfSDataTB",10)):Math.max(0,gv("sfStorageTB",0));
   var storageCost=storageTB*region.storage;
   var egCost=0,aiCost=0;
   if(mode==="simple"){
     var dataTB=Math.max(0,gv("sfSDataTB",10)),qpd=Math.max(0,gv("sfSQueries",500)),qsec=Math.max(1,gv("sfSQuerySec",20)),days=clamp("sfSDays",22,1,31,"Workdays / month");
     var sizeIdx=(dataTB<=1&&qpd<=200)?1:(dataTB<=10?2:(dataTB<=50?3:(dataTB<=200?4:5)));
     if(qpd>2000&&sizeIdx<9)sizeIdx++;
     var mult=(region.cloud==="Azure")?1.25:1.35;
     var rate=SF_GEN1[sizeIdx]*mult;
     var hrsDay=Math.min(24,qpd*Math.max(qsec,60)/3600*1.25);
     whCredits=rate*hrsDay*days;
     var pipeGB=Math.max(0,gv("sfSLoadGB",0));
     if(pipeGB>0)slCredits+=pipeGB*0.0037;
     L.push("Simple mode — the warehouse was picked for you:");
     L.push("  "+SF_SIZES[sizeIdx]+" Gen2 ("+sfNum(rate)+" credits/hr) — from "+sfNum(dataTB)+" TB stored and "+sfNum(qpd)+" queries/day");
     L.push("  Billed time: "+sfNum(hrsDay)+" hr/day x "+sfNum(days)+" days (60-second minimum per query, plus 25% idle time before auto-suspend)");
     L.push("Warehouse compute: "+sfNum(whCredits)+" credits x "+sfMoney(price)+" = "+sfMoney(whCredits*price));
     if(slCredits>0)L.push("Snowpipe loading: "+sfNum(pipeGB)+" GB x 0.0037 = "+sfNum(slCredits)+" credits = "+sfMoney(slCredits*price));
     L.push("Cloud services: not estimated in Simple mode — they bill only above 10% of daily warehouse credits, and Simple mode does not ask for cloud-services usage. Switch to Technical mode to include them.");
   } else {
     var sizeIdx2=parseInt(gs("sfSize","2"),10)||0;
     var gen=gs("sfGen","gen2");
     var base=SF_GEN1[sizeIdx2],rate2,genLabel;
     if(gen==="gen2"){
       if(sizeIdx2>7)throw new Error("Gen2 warehouses top out at 4X-Large. Pick 4X-Large or smaller, or switch the generation to Gen1 or Snowpark-optimized.");
       rate2=base*((region.cloud==="Azure")?1.25:1.35);genLabel="Gen2";
     } else if(gen==="sp"){
       if(!SF_SP16X[sizeIdx2])throw new Error("Snowpark-optimized (MEMORY_16X) warehouses start at Medium. Pick Medium or larger, or switch the generation.");
       rate2=SF_SP16X[sizeIdx2];genLabel="Snowpark-optimized";
     } else { rate2=base;genLabel="Gen1"; }
     var clusters=Math.max(1,gv("sfClusters",1));
     var always=gs("sfPattern","hours")==="always";
     var daysT=clamp("sfDays",22,1,31,"Days / month");
     var daysEff=always?(730/24):daysT;
     var hrsMonth=always?730:clamp("sfHours",8,0,24,"Hours running / day")*daysT;
     whCredits=rate2*clusters*hrsMonth;
     L.push("Warehouse: "+SF_SIZES[sizeIdx2]+" "+genLabel+" — "+sfNum(rate2)+" credits/hr x "+sfNum(clusters)+" cluster(s) x "+sfNum(hrsMonth)+" hr/month");
     L.push("Warehouse compute: "+sfNum(whCredits)+" credits x "+sfMoney(price)+" = "+sfMoney(whCredits*price));
     if(gen==="gen2"){var g1=base*clusters*hrsMonth;L.push("  Same workload on Gen1: "+sfNum(g1)+" credits = "+sfMoney(g1*price)+" — Gen2 bills more credits per hour and pays off only where queries finish enough faster.");}
     if(always)notes.push("Always-on means the warehouse never suspends and bills all 730 hours. Auto-suspend (default 600 seconds) is the single biggest lever on most Snowflake bills.");
     if(edIdx===0&&clusters>1)notes.push("Multi-cluster warehouses need Enterprise or higher — the clusters above are costed as entered.");
     var csH=Math.max(0,gv("sfCsHours",0));
     if(csH>0){
       var whDaily=whCredits/daysEff;
       var csDaily=4.4*csH;
       var billedDaily=Math.max(0,csDaily-0.10*whDaily);
       csCredits=billedDaily*daysEff;
       L.push("Cloud services: "+sfNum(csDaily)+" credits/day of use, "+sfNum(billedDaily)+" billed after the free allowance (10% of daily warehouse credits) = "+sfNum(csCredits)+" credits = "+sfMoney(csCredits*price));
     }
     var sl2x=(Math.max(0,gv("sfSlCluster",0))+Math.max(0,gv("sfSlMv",0))+Math.max(0,gv("sfSlSearch",0))+Math.max(0,gv("sfSlRepl",0)))*2;
     var slQ=Math.max(0,gv("sfSlQas",0)),slT=Math.max(0,gv("sfSlTasks",0))*0.9,slF=Math.max(0,gv("sfSlFlex",0))*0.5;
     var pipeGB2=Math.max(0,gv("sfPipeGB",0)),pipeC=pipeGB2*0.0037;
     slCredits=sl2x+slQ+slT+slF+pipeC;
     if(slCredits>0){
       var parts=[];
       if(sl2x>0)parts.push("clustering / MV / search-opt / replication at 2x = "+sfNum(sl2x));
       if(slQ>0)parts.push("query acceleration at 1x = "+sfNum(slQ));
       if(slT>0)parts.push("serverless tasks at 0.9x = "+sfNum(slT));
       if(slF>0)parts.push("tasks flex at 0.5x = "+sfNum(slF));
       if(pipeC>0)parts.push("Snowpipe "+sfNum(pipeGB2)+" GB x 0.0037 = "+sfNum(pipeC));
       L.push("Serverless features: "+sfNum(slCredits)+" credits total ("+parts.join("; ")+") = "+sfMoney(slCredits*price));
     }
     egCost=Math.max(0,gv("sfEgRegionTB",0))*Math.max(0,gv("sfEgRegionRate",20))+Math.max(0,gv("sfEgCloudTB",0))*Math.max(0,gv("sfEgCloudRate",90));
     if(egCost>0)L.push("Data transfer out: "+sfMoney(egCost)+" (billed in dollars, not credits; same-region transfer is free)");
   }
   var totalCredits=whCredits+csCredits+slCredits;
   var computeCost=totalCredits*price;
   if(storageTB>0)L.push("Storage: "+sfNum(storageTB)+" TB x "+sfMoney(region.storage)+" / TB = "+sfMoney(storageCost)+" / month");
   var aiN=Math.max(0,gv("sfAiCredits",0));
   if(aiN>0){var aiRate=(gs("sfAiScope","global")==="regional")?2.20:2.00;aiCost=aiN*aiRate;L.push("AI Credits (Cortex — a separate currency): "+sfNum(aiN)+" x "+sfMoney(aiRate)+" = "+sfMoney(aiCost)+" — capacity discounts do not apply to AI Credits");}
   var total=computeCost+storageCost+egCost+aiCost;
   L.push("");
   L.push("ESTIMATE — "+SF_EDITIONS[edIdx]+" · "+region.cloud+" — "+region.name);
   L.push("Per-credit price: "+sfMoney(region.p[edIdx])+" list"+(disc>0?(" less "+sfNum(disc)+"% capacity discount = "+sfMoney(price)):"")+" · Total platform credits: "+sfNum(totalCredits)+" / month");
   L.push("Monthly total: "+sfMoney(total)+"   ·   Yearly: "+sfMoney(total*12));
   L.push("");
   L.push("The same setup on every edition in this region:");
   SF_EDITIONS.forEach(function(e,i){var t=totalCredits*region.p[i]*(1-disc/100)+storageCost+egCost+aiCost;L.push("  "+e+": "+sfMoney(t)+" / month");});
   if(edIdx===3)notes.push("VPS also carries a separate annual deployment fee set in the order form — it is not published and is not included here.");
   notes.push("On-demand has no minimum charge. Capacity contracts start around $25,000/year and typically cut credit prices 20-30% — enter your discount above if you have one.");
   notes.push("Storage bills on the daily average of compressed TB, including Time Travel and Fail-safe bytes. Enter compressed TB — raw volume overstates it (Snowflake compresses roughly 3:1).");
   if(notes.length){L.push("");L.push("Notes:");notes.forEach(function(n){L.push("  - "+n);});}
   L.push("");
   L.push("Prices: Snowflake Service Consumption Table, effective "+SF_TABLE_DATE+". On-demand list prices in USD, before tax and any contract discount. Snowflake reissues the table frequently — re-check the current table before budgeting. This is an estimate, not a quote.");
   return L.join("\n");
 }});
