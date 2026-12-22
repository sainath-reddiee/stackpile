/* Stackpile tool: warehouse-compare (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("warehouse-compare",{id:"warehouse-compare",cat:"Data Engineering",name:"Warehouse Cost Comparison",desc:"Compare Snowflake vs BigQuery vs Databricks for the same workload — rates from dwcost.com via the research (Dec 2026), assumptions printed, list prices change.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="wcTB">TB scanned / month</label><input type="number" id="wcTB" value="50"></div><div><label class="f" for="wcHrs">Compute hours / month</label><input type="number" id="wcHrs" value="200"></div><div><label class="f" for="wcStore">Storage (TB)</label><input type="number" id="wcStore" value="10"></div></div><div class="row"><div><label class="f" for="wcSfRate">Snowflake $ / credit</label><input type="number" id="wcSfRate" value="2.50" step="0.01"></div><div><label class="f" for="wcBqRate">BigQuery $ / TB scanned</label><input type="number" id="wcBqRate" value="6.25" step="0.01"></div><div><label class="f" for="wcDbRate">Databricks $ / DBU</label><input type="number" id="wcDbRate" value="0.12" step="0.01"></div></div><div class="row"><div><label class="f" for="wcSize">Snowflake warehouse size</label><select id="wcSize"><option value="X-Small">X-Small (1 cr/hr)</option><option value="Small">Small (2 cr/hr)</option><option value="Medium" selected>Medium (4 cr/hr)</option><option value="Large">Large (8 cr/hr)</option><option value="X-Large">X-Large (16 cr/hr)</option><option value="2X-Large">2X-Large (32 cr/hr)</option></select></div><div><label class="f" for="wcGen">Snowflake generation</label><select id="wcGen"><option value="gen1" selected>Gen1</option><option value="gen2">Gen2 (1.35× credits)</option></select></div><div><label class="f" for="wcBqMode">BigQuery pricing</label><select id="wcBqMode"><option value="ondemand" selected>On-demand ($/TB)</option><option value="slots">Editions slots</option></select></div></div><div class="row"><div><label class="f" for="wcSlots">BQ slots (slot mode)</label><input type="number" id="wcSlots" value="100"></div><div><label class="f" for="wcSlotRate">BQ $ / slot-hour</label><input type="number" id="wcSlotRate" value="0.04" step="0.01"></div><div><label class="f" for="wcDbuHr">Databricks DBU / hr</label><input type="number" id="wcDbuHr" value="10"></div></div>',
 noInput:true,
 run:function(){
   function num(id,label,min,max){
     var e=$(id),raw=e?String(e.value).trim():"";
     if(!/^\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a number >= "+min+" — got '"+(raw||"(empty)")+"'. No silent $0: fix the input.");
     var v=parseFloat(raw);
     if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+raw+".");
     return v;
   }
   function sel(id,def){var e=$(id);return e&&e.value?String(e.value):def;}
   var tb=num("wcTB","TB scanned / month",0,1000000),
       hrs=num("wcHrs","Compute hours / month",0,100000),
       store=num("wcStore","Storage (TB)",0,1000000),
       sfRate=num("wcSfRate","Snowflake $ / credit",0.01,100),
       bqRate=num("wcBqRate","BigQuery $ / TB scanned",0.01,1000),
       dbRate=num("wcDbRate","Databricks $ / DBU",0.001,100),
       dbuHr=num("wcDbuHr","Databricks DBU / hr",0.1,10000);
   if(tb===0&&hrs===0&&store===0)throw new Error("Enter a workload first: TB scanned, compute hours and storage are all zero, so every platform is $0 — that comparison means nothing.");
   var CREDITS={"X-Small":1,"Small":2,"Medium":4,"Large":8,"X-Large":16,"2X-Large":32};
   var size=sel("wcSize","Medium");
   if(!(size in CREDITS))throw new Error("Snowflake warehouse size '"+size+"' is not one of X-Small, Small, Medium, Large, X-Large, 2X-Large.");
   var gen2=sel("wcGen","gen1")==="gen2";
   var credits=CREDITS[size]*(gen2?1.35:1);
   var bqMode=sel("wcBqMode","ondemand");
   var sfCompute=hrs*credits*sfRate, sfStore=store*23, sf=sfCompute+sfStore;
   var bqCompute,bqLine;
   if(bqMode==="slots"){
     var slots=num("wcSlots","BQ slots",1,100000),slotRate=num("wcSlotRate","BQ $ / slot-hour",0.001,10);
     if(hrs===0)throw new Error("Slot mode bills slot-hours: compute hours is 0, so set the hours the reservation runs (e.g. 730 for always-on).");
     bqCompute=slots*hrs*slotRate;
     bqLine="  = "+slots+" slots × "+hrs+" hrs × $"+slotRate.toFixed(3)+"/slot-hour (Editions; autoscaling/commit terms change this)";
   }else if(bqMode==="ondemand"){
     bqCompute=tb*bqRate;
     bqLine="  = "+tb+" TB × $"+bqRate.toFixed(2)+"/TB scanned";
   }else throw new Error("BigQuery pricing mode '"+bqMode+"' is not ondemand or slots.");
   var bq=bqCompute+store*20;
   var dbCompute=hrs*dbuHr*dbRate, db=dbCompute+store*23;
   function usd(x){return "$"+x.toLocaleString(undefined,{maximumFractionDigits:0});}
   var ranked=[["Snowflake",sf],["BigQuery",bq],["Databricks",db]].sort(function(a,b){return a[1]-b[1];});
   var lines=[
     "SNOWFLAKE ("+size+(gen2?" Gen2":" Gen1")+"):  "+usd(sf)+" / month",
     "  = "+hrs+" hrs × "+credits.toFixed(2).replace(/\.?0+$/,"")+" credits/hr × $"+sfRate.toFixed(2)+"/credit ("+usd(sfCompute)+") + "+store+" TB × $23/TB-mo storage ("+usd(sfStore)+")",
     "",
     "BIGQUERY ("+(bqMode==="slots"?"Editions slots":"on-demand")+"): "+usd(bq)+" / month",
     bqLine+" ("+usd(bqCompute)+") + storage at ~$20/TB-mo active ("+usd(store*20)+")",
     "",
     "DATABRICKS (Jobs Compute, rough): "+usd(db)+" / month",
     "  = "+hrs+" hrs × "+dbuHr+" DBU/hr × $"+dbRate.toFixed(2)+"/DBU ("+usd(dbCompute)+") + "+store+" TB × $23/TB-mo storage ("+usd(store*23)+")",
     "",
     "Cheapest on these inputs: "+ranked[0][0]+" at "+usd(ranked[0][1])+"/mo — "+usd(ranked[2][1]-ranked[0][1])+"/mo less than "+ranked[2][0]+" ("+usd(ranked[2][1])+")."
   ];
   if((hrs===0)!==(tb===0))lines.push("","⚠ Asymmetric inputs: "+(hrs===0?"compute hours is 0 but TB scanned is not":"TB scanned is 0 but compute hours is not")+" — Snowflake/Databricks price by the hour, BigQuery on-demand by the TB. Enter BOTH for the same workload or the comparison is rigged.");
   if(hrs>744)lines.push("","Note: "+hrs+" compute hrs/mo exceeds one always-on warehouse (744 hrs) — that implies multi-cluster or several warehouses; Snowflake/Databricks scale linearly here, concurrency behaviour is not modelled.");
   lines.push("","Rates are the editable inputs (defaults: dwcost.com via Dec 2026 research — Snowflake $2.50/credit, BigQuery $6.25/TB, Databricks $0.12/DBU; storage $23/TB-mo Snowflake/Databricks, ~$20 BigQuery). Credits/hr double per warehouse size; Gen2 bills 1.35× on AWS/GCP. Per-credit price varies by edition and region. List prices, NOT quotes — validate against your contracts.");
   return lines.join("\n");
 }});
