/* Stackpile tool: warehouse-compare (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("warehouse-compare",{id:"warehouse-compare",cat:"Data Engineering",name:"Warehouse Cost Comparison",desc:"Compare Snowflake vs BigQuery vs Databricks for the same workload — rates from dwcost.com via the research (Dec 2026), assumptions printed, list prices change.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="wcShape">Workload shape</label><select id="wcShape"><option value="balanced">Balanced</option><option value="scan">Scan-heavy (few huge queries)</option><option value="concurrency">Concurrency-heavy (many users)</option><option value="idle">Idle-heavy (bursty, long quiet gaps)</option></select></div><div><label class="f" for="wcTB">TB scanned / month</label><input type="number" id="wcTB" value="50"></div><div><label class="f" for="wcHrs">Compute hours / month</label><input type="number" id="wcHrs" value="200"></div></div><div class="row"><div><label class="f" for="wcStore">Storage (TB)</label><input type="number" id="wcStore" value="10"></div><div><label class="f" for="wcIdleHrs">Idle-but-running hours / month</label><input type="number" id="wcIdleHrs" value="0"></div><div><label class="f" for="wcEgressTB">Egress out (TB / month)</label><input type="number" id="wcEgressTB" value="0"></div></div><div class="row"><div><label class="f" for="wcSfRate">Snowflake $ / credit</label><input type="number" id="wcSfRate" value="2.50" step="0.01"></div><div><label class="f" for="wcBqRate">BigQuery $ / TB scanned</label><input type="number" id="wcBqRate" value="6.25" step="0.01"></div><div><label class="f" for="wcDbRate">Databricks $ / DBU</label><input type="number" id="wcDbRate" value="0.12" step="0.01"></div></div><div class="row"><div><label class="f" for="wcSize">Snowflake warehouse size</label><select id="wcSize"><option value="X-Small">X-Small (1 cr/hr)</option><option value="Small">Small (2 cr/hr)</option><option value="Medium" selected>Medium (4 cr/hr)</option><option value="Large">Large (8 cr/hr)</option><option value="X-Large">X-Large (16 cr/hr)</option><option value="2X-Large">2X-Large (32 cr/hr)</option><option value="3X-Large">3X-Large (64 cr/hr)</option><option value="4X-Large">4X-Large (128 cr/hr)</option></select></div><div><label class="f" for="wcGen">Snowflake generation</label><select id="wcGen"><option value="gen1" selected>Gen1</option><option value="gen2">Gen2 (1.35× credits)</option></select></div><div><label class="f" for="wcSfClusters">Snowflake avg clusters</label><input type="number" id="wcSfClusters" value="1"></div></div><div class="row"><div><label class="f" for="wcBqMode">BigQuery pricing</label><select id="wcBqMode"><option value="ondemand" selected>On-demand ($/TB)</option><option value="slots">Editions slots</option></select></div><div><label class="f" for="wcSlots">BQ slots (slot mode)</label><input type="number" id="wcSlots" value="100"></div><div><label class="f" for="wcSlotRate">BQ $ / slot-hour</label><input type="number" id="wcSlotRate" value="0.04" step="0.01"></div></div><div class="row"><div><label class="f" for="wcDbuHr">Databricks DBU / hr</label><input type="number" id="wcDbuHr" value="10"></div><div><label class="f" for="wcDbVmRate">Databricks VM $ / hr (0 = excluded!)</label><input type="number" id="wcDbVmRate" value="0" step="0.01"></div><div><label class="f" for="wcDbClusters">Databricks avg clusters</label><input type="number" id="wcDbClusters" value="1"></div></div><div class="row"><div><label class="f" for="wcDuckRate">DuckDB/MotherDuck compute $ / hr</label><input type="number" id="wcDuckRate" value="1.50" step="0.01"></div><div><label class="f" for="wcEgressRate">Egress $ / TB</label><input type="number" id="wcEgressRate" value="90"></div><div><label class="f" for="wcSfCloudPct">Snowflake cloud-services % of compute</label><input type="number" id="wcSfCloudPct" value="0"></div></div><div class="row"><div><label class="f" for="wcSfStoreRate">Snowflake storage $ / TB-mo</label><input type="number" id="wcSfStoreRate" value="23"></div><div><label class="f" for="wcBqStoreRate">BigQuery storage $ / TB-mo</label><input type="number" id="wcBqStoreRate" value="20"></div><div><label class="f" for="wcDbStoreRate">Databricks/DuckDB storage $ / TB-mo</label><input type="number" id="wcDbStoreRate" value="23"></div><div><label class="f" for="wcBqFreeTB">BigQuery free TB / month (0 = not deducted)</label><input type="number" id="wcBqFreeTB" value="0"></div></div>',
 noInput:true,
 run:function(inp){
   /* Optional inp overrides (pipelines / pasted figures): key=value lines or
      plain English. A non-empty paste is never silently ignored. */
   var OV={},detected=[];
   var KEYMAP={tb_scanned:"wcTB",tb_scanned_per_month:"wcTB",compute_hours:"wcHrs",hours:"wcHrs",storage_tb:"wcStore",idle_hours:"wcIdleHrs",egress_tb:"wcEgressTB",egress_rate:"wcEgressRate",snowflake_rate:"wcSfRate",bigquery_rate:"wcBqRate",databricks_rate:"wcDbRate",dbu_per_hour:"wcDbuHr",vm_rate:"wcDbVmRate",duckdb_rate:"wcDuckRate",sf_clusters:"wcSfClusters",db_clusters:"wcDbClusters",cloud_pct:"wcSfCloudPct",sf_storage_rate:"wcSfStoreRate",bq_storage_rate:"wcBqStoreRate",db_storage_rate:"wcDbStoreRate",bq_free_tb:"wcBqFreeTB",slots:"wcSlots",slot_rate:"wcSlotRate",shape:"wcShape",warehouse_size:"wcSize",generation:"wcGen",bq_mode:"wcBqMode"};
   var rawInp=String(inp==null?"":inp).trim();
   if(rawInp){
     if(/^[{\[]/.test(rawInp)){
       var jj;try{jj=JSON.parse(rawInp);}catch(e){throw new Error("That looks like JSON but does not parse: "+e.message);}
       if(Array.isArray(jj)||!jj||typeof jj!=="object")throw new Error('JSON input must be one object, e.g. {"tb_scanned":500,"compute_hours":200,"storage_tb":10}.');
       Object.keys(jj).forEach(function(k){var nk=k.toLowerCase();if(!KEYMAP[nk])throw new Error("Unknown option '"+k+"' — supported: "+Object.keys(KEYMAP).join(", ")+".");OV[KEYMAP[nk]]=String(jj[k]);});
       detected.push("JSON figures ("+Object.keys(jj).join(", ")+")");
     }else{
       var kvCount=0;
       rawInp.split(/[\n,;]+/).flatMap(function(x){return x.trim().split(/\s+(?=[a-z_]+=)/i);}).filter(Boolean).forEach(function(tok){
         var m=tok.match(/^([a-z_]+)\s*=\s*(\S+)$/i);
         if(m){var nk=m[1].toLowerCase();if(!KEYMAP[nk])throw new Error("Unknown option '"+m[1]+"' — supported: "+Object.keys(KEYMAP).join(", ")+". Nothing was silently ignored.");
           if(OV[KEYMAP[nk]]!==undefined)throw new Error("Option '"+m[1]+"' given twice.");OV[KEYMAP[nk]]=m[2];kvCount++;}
       });
       if(kvCount)detected.push("key=value overrides ("+kvCount+")");
       else{
         var em,eng=[];
         if(em=rawInp.match(/([\d,]+(?:\.\d+)?)\s*TB\s*scanned/i)){OV.wcTB=em[1].replace(/,/g,"");eng.push("TB scanned="+OV.wcTB);}
         if(em=rawInp.match(/([\d,]+(?:\.\d+)?)\s*(?:compute\s*)?hours?\b/i)){OV.wcHrs=em[1].replace(/,/g,"");eng.push("compute hours="+OV.wcHrs);}
         if(em=rawInp.match(/([\d,]+(?:\.\d+)?)\s*TB\s*storage/i)){OV.wcStore=em[1].replace(/,/g,"");eng.push("storage TB="+OV.wcStore);}
         if(em=rawInp.match(/([\d,]+(?:\.\d+)?)\s*TB\s*egress/i)){OV.wcEgressTB=em[1].replace(/,/g,"");eng.push("egress TB="+OV.wcEgressTB);}
         if(!eng.length)throw new Error("Could not read any figures from the paste — the form values were NOT silently used instead. Use the form, or paste e.g. tb_scanned=500, compute_hours=200, storage_tb=10 (or '500 TB scanned, 200 compute hours, 10 TB storage').");
         detected.push("plain-English figures ("+eng.join(", ")+")");
       }
     }
   }
   function rawOf(id){if(OV[id]!==undefined)return OV[id];var e=$(id);return e?String(e.value).trim():null;}
   function num(id,label,min,max,def){
     var raw=rawOf(id);
     if(raw===null||raw===""){if(def!==undefined)return def;raw="";}
     if(!/^-?\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a number >= "+min+" — got '"+(raw||"(empty)")+"'. No silent $0: fix the input.");
     var v=parseFloat(raw);
     if(v<min)throw new Error(label+" must be a number >= "+min+" — got "+raw+". No silent $0: fix the input.");
     if(v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+raw+".");
     return v;
   }
   function sel(id,def,allowed,label){var raw=rawOf(id);var v=(raw===null||raw==="")?def:raw;
     if(allowed&&allowed.indexOf(v)<0)throw new Error(label+" '"+v+"' is not one of: "+allowed.join(", ")+".");return v;}
   var tb=num("wcTB","TB scanned / month",0,1000000),
       hrs=num("wcHrs","Compute hours / month",0,100000),
       store=num("wcStore","Storage (TB)",0,1000000),
       idleHrs=num("wcIdleHrs","Idle-but-running hours / month",0,100000,0),
       egressTB=num("wcEgressTB","Egress out (TB / month)",0,1000000,0),
       egressRate=num("wcEgressRate","Egress $ / TB",0,100000,90),
       sfRate=num("wcSfRate","Snowflake $ / credit",0.01,100),
       bqRate=num("wcBqRate","BigQuery $ / TB scanned",0.01,1000),
       dbRate=num("wcDbRate","Databricks $ / DBU",0.001,100),
       dbuHr=num("wcDbuHr","Databricks DBU / hr",0.1,10000),
       dbVmRate=num("wcDbVmRate","Databricks VM $ / hr",0,10000,0),
       duckRate=num("wcDuckRate","DuckDB/MotherDuck compute $ / hr",0,10000,1.5),
       sfClusters=num("wcSfClusters","Snowflake avg clusters",0.01,1000,1),
       dbClusters=num("wcDbClusters","Databricks avg clusters",0.01,1000,1),
       sfCloudPct=num("wcSfCloudPct","Snowflake cloud-services %",0,100,0),
       sfStoreRate=num("wcSfStoreRate","Snowflake storage $ / TB-mo",0,10000,23),
       bqStoreRate=num("wcBqStoreRate","BigQuery storage $ / TB-mo",0,10000,20),
       dbStoreRate=num("wcDbStoreRate","Databricks/DuckDB storage $ / TB-mo",0,10000,23),
       bqFreeTB=num("wcBqFreeTB","BigQuery free TB / month",0,1000000,0);
   if(tb===0&&hrs===0&&store===0)throw new Error("Enter a workload first: TB scanned, compute hours and storage are all zero, so every platform is $0 — that comparison means nothing.");
   var shape=sel("wcShape","balanced",["balanced","scan","concurrency","idle"],"Workload shape");
   var CREDITS={"X-Small":1,"Small":2,"Medium":4,"Large":8,"X-Large":16,"2X-Large":32,"3X-Large":64,"4X-Large":128};
   var size=sel("wcSize","Medium",Object.keys(CREDITS),"Snowflake warehouse size");
   var gen=sel("wcGen","gen1",["gen1","gen2"],"Snowflake generation");
   var gen2=gen==="gen2";
   var credits=CREDITS[size]*(gen2?1.35:1);
   var bqMode=sel("wcBqMode","ondemand",["ondemand","slots"],"BigQuery pricing mode");
   var billHrs=hrs+idleHrs;
   var egress=egressTB*egressRate;
   var sfCompute=billHrs*credits*sfClusters*sfRate;
   var sfCloud=sfCompute*sfCloudPct/100;
   var sfStore=store*sfStoreRate, sf=sfCompute+sfCloud+sfStore+egress;
   var bqCompute,bqLine;
   if(bqMode==="slots"){
     var slots=num("wcSlots","BQ slots",1,100000),slotRate=num("wcSlotRate","BQ $ / slot-hour",0.001,10);
     if(billHrs===0)throw new Error("Slot mode bills slot-hours: compute hours is 0, so set the hours the reservation runs (e.g. 730 for always-on).");
     bqCompute=slots*billHrs*slotRate;
     bqLine="  = "+slots+" slots × "+billHrs+" hrs × $"+slotRate.toFixed(3)+"/slot-hour (Editions; autoscaling/commit terms change this)";
   }else{
     bqCompute=Math.max(0,tb-bqFreeTB)*bqRate;
     bqLine="  = "+Math.max(0,tb-bqFreeTB)+" billable TB × $"+bqRate.toFixed(2)+"/TB scanned"+(bqFreeTB?" (after "+bqFreeTB+" TB free)":" (free tier NOT deducted — set BigQuery free TB/month to 1 for the standard allowance)")+(idleHrs>0?" (idle hours cost $0 on-demand — that is the idle-heavy advantage)":"");
   }
   var bqStore=store*bqStoreRate, bq=bqCompute+bqStore+egress;
   var dbCompute=billHrs*dbClusters*(dbuHr*dbRate+dbVmRate);
   var dbStore=store*dbStoreRate, db=dbCompute+dbStore+egress;
   var duckCompute=billHrs*duckRate, duckStore=store*dbStoreRate, duck=duckCompute+duckStore+egress;
   function usd(x){if(!isFinite(x))throw new Error("Result overflowed — check units.");var a=Math.abs(x);if(a>0&&a<1)return "$"+x.toFixed(4);if(a<100&&Math.round(x)!==x)return "$"+x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});return "$"+Math.round(x).toLocaleString("en-US");}
   function fmt(x){return (Math.round(x*100)/100).toLocaleString("en-US");}
   var ranked=[["Snowflake",sf],["BigQuery",bq],["Databricks",db],["DuckDB/MotherDuck",duck]].sort(function(a,b){return a[1]-b[1];});
   var lines=[];
   if(detected.length)lines.push("Detected: "+detected.join("; ")+" — these override the form values.");
   lines.push(
     "Workload shape: "+shape+" · "+tb+" TB scanned · "+hrs+" compute hrs"+(idleHrs>0?" + "+idleHrs+" idle hrs":"")+" · "+store+" TB storage"+(egressTB>0?" · "+egressTB+" TB egress":""),
     "",
     "SNOWFLAKE ("+size+(gen2?" Gen2":" Gen1")+"):  "+usd(sf)+" / month",
     "  = "+billHrs+" hrs × "+fmt(credits)+" credits/hr × "+sfClusters+" avg clusters × $"+sfRate.toFixed(2)+"/credit ("+usd(sfCompute)+")"+(sfCloud>0?" + cloud services "+sfCloudPct+"% ("+usd(sfCloud)+")":"")+" + "+store+" TB × $"+sfStoreRate+"/TB-mo storage ("+usd(sfStore)+")"+(egress>0?" + egress "+usd(egress):""),
     "",
     "BIGQUERY ("+(bqMode==="slots"?"Editions slots":"on-demand")+"): "+usd(bq)+" / month",
     bqLine+" ("+usd(bqCompute)+") + storage "+store+" TB × $"+bqStoreRate+"/TB-mo ("+usd(bqStore)+")"+(egress>0?" + egress "+usd(egress):""),
     "",
     "DATABRICKS (Jobs Compute, rough): "+usd(db)+" / month",
     "  = "+billHrs+" hrs × "+dbClusters+" avg clusters × ("+dbuHr+" DBU/hr × $"+dbRate.toFixed(2)+"/DBU + $"+dbVmRate.toFixed(2)+"/hr VM) ("+usd(dbCompute)+") + "+store+" TB × $"+dbStoreRate+"/TB-mo storage ("+usd(dbStore)+")"+(egress>0?" + egress "+usd(egress):""),
     "",
     "DUCKDB / MOTHERDUCK (assumption-priced): "+usd(duck)+" / month",
     "  = "+billHrs+" hrs × $"+duckRate.toFixed(2)+"/hr compute ("+usd(duckCompute)+") + "+store+" TB × $"+dbStoreRate+"/TB-mo storage ("+usd(duckStore)+")"+(egress>0?" + egress "+usd(egress):"")+" — single-node/vertical scaling; concurrency and >RAM joins are the limits, not price.",
     "",
     "Cheapest on these inputs: "+ranked[0][0]+" at "+usd(ranked[0][1])+"/mo ("+usd(ranked[0][1]*12)+"/yr) — "+usd(ranked[3][1]-ranked[0][1])+"/mo less than "+ranked[3][0]+" ("+usd(ranked[3][1])+"). Ranking: "+ranked.map(function(r){return r[0]+" "+usd(r[1]);}).join(" < ")+"."
   );
   if(tb>0)lines.push("Unit cost at "+tb+" TB scanned: "+ranked.map(function(r){return r[0]+" $"+fmt(r[1]/tb)+"/TB";}).join(" · ")+".");
   // Break-evens (solve the linear equations, state them)
   lines.push("","Break-evens (holding everything else fixed):");
   if(bqMode==="ondemand"){
     var beTB=bqFreeTB+(sf-(bqStore+egress))/bqRate;
     lines.push(beTB>=0?"  BigQuery on-demand = Snowflake at "+fmt(beTB)+" TB scanned/month (below that BQ compute is cheaper, above it Snowflake's fixed warehouse wins on these rates).":"  BigQuery fixed costs (storage+egress) already exceed Snowflake's total — no scan volume makes on-demand BQ cheaper here.");
   }
   var sfPerHr=credits*sfClusters*sfRate*(1+sfCloudPct/100);
   if(sfPerHr>0){
     var beHrs=(bq-(sfStore+egress))/sfPerHr;
     lines.push(beHrs>=0?"  Snowflake = BigQuery at "+fmt(beHrs)+" billed hrs/month (run the warehouse less than that and Snowflake wins; more and BQ wins).":"  Snowflake storage+egress alone exceeds BigQuery's total — hours cannot fix it.");
   }
   var dbPerHr=dbClusters*(dbuHr*dbRate+dbVmRate);
   if(dbPerHr>0&&sfPerHr!==dbPerHr){
     var beDb=(sfStore-dbStore)/(dbPerHr-sfPerHr);
     if(beDb>0)lines.push("  Snowflake = Databricks at "+fmt(beDb)+" billed hrs/month (per-hour: Snowflake $"+fmt(sfPerHr)+"/hr vs Databricks $"+fmt(dbPerHr)+"/hr).");
     else lines.push("  Snowflake vs Databricks: no positive break-even — "+(sfPerHr<dbPerHr?"Snowflake is cheaper per hour and on storage at these rates":"Databricks is cheaper per hour and on storage at these rates")+" (per-hour: Snowflake $"+fmt(sfPerHr)+"/hr vs Databricks $"+fmt(dbPerHr)+"/hr).");
   }else if(dbPerHr>0)lines.push("  Snowflake vs Databricks: identical per-hour cost ($"+fmt(sfPerHr)+"/hr) — storage decides at every hour count.");
   if(shape==="scan")lines.push("","Scan-heavy reading: $/TB scanned is the deciding metric; partition/cluster pruning that cuts TB scanned beats any platform switch. On-demand BQ punishes unpruned scans linearly.");
   if(shape==="concurrency")lines.push("","Concurrency-heavy reading: avg clusters/slots above are where the money goes — queueing, not scan size. Compare cost per concurrent user, and check multi-cluster/slot autoscaling settings before comparing list prices.");
   if(shape==="idle")lines.push("","Idle-heavy reading: idle-but-running hours are billed on Snowflake/Databricks/DuckDB and free on BigQuery on-demand. Auto-suspend/auto-termination discipline usually matters more than platform choice here.");
   if(dbVmRate===0)lines.push("","⚠ Databricks VM cost is $0 in this run — DBU price excludes the cloud VMs. Enter your VM $/hr or Databricks is flattered.");
   if((hrs===0)!==(tb===0))lines.push("","⚠ Asymmetric inputs: "+(hrs===0?"compute hours is 0 but TB scanned is not":"TB scanned is 0 but compute hours is not")+" — Snowflake/Databricks/DuckDB price by the hour, BigQuery on-demand by the TB. Enter BOTH for the same workload or the comparison is rigged.");
   if(billHrs>744)lines.push("","Note: "+billHrs+" billed hrs/mo exceeds one always-on warehouse (744 hrs) — that implies multi-cluster or several warehouses; costs scale linearly here, concurrency behaviour is not modelled beyond avg clusters.");
   lines.push("","Assumptions, all editable: rates default to dwcost.com via Dec 2026 research (Snowflake $2.50/credit, BigQuery $6.25/TB, Databricks $0.12/DBU; storage $23/TB-mo Snowflake/Databricks, ~$20 BigQuery). DuckDB/MotherDuck $/hr and egress $/TB are labelled assumptions, not quotes. Credits/hr double per warehouse size; Gen2 bills 1.35× on AWS/GCP. Workload shape changes the reading, not the arithmetic. Cloud-services % means the billed share above Snowflake's daily 10% allowance. Excluded unless entered: VM costs, cloud-services %, egress, BigQuery free tier, support/commit discounts. List prices, NOT quotes — validate against your contracts.");
   return lines.join("\n");
 }});
