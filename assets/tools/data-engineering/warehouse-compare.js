/* Stackpile tool: warehouse-compare (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("warehouse-compare",{id:"warehouse-compare",cat:"Data Engineering",name:"Warehouse Cost Comparison",desc:"Compare Snowflake vs BigQuery vs Databricks for the same workload — rates from dwcost.com via the research (Dec 2026), assumptions printed, list prices change.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="wcTB">TB scanned / month</label><input type="number" id="wcTB" value="50"></div><div><label class="f" for="wcHrs">Compute hours / month (Medium-equiv.)</label><input type="number" id="wcHrs" value="200"></div><div><label class="f" for="wcStore">Storage (TB)</label><input type="number" id="wcStore" value="10"></div></div><div class="row"><div><label class="f" for="wcSfRate">Snowflake $ / credit</label><input type="number" id="wcSfRate" value="2.50" step="0.01"></div><div><label class="f" for="wcBqRate">BigQuery $ / TB scanned</label><input type="number" id="wcBqRate" value="6.25" step="0.01"></div><div><label class="f" for="wcDbRate">Databricks $ / DBU</label><input type="number" id="wcDbRate" value="0.12" step="0.01"></div></div>',
 noInput:true,
 run:function(){
   function nn(id,def){var e=$(id);var v=e?parseFloat(e.value):def;return isNaN(v)?def:Math.max(0,v);}
   var tb=nn("wcTB",0),hrs=nn("wcHrs",0),store=nn("wcStore",0);
   var sfRate=nn("wcSfRate",2.50),bqRate=nn("wcBqRate",6.25),dbRate=nn("wcDbRate",0.12);
   var sf=hrs*4*sfRate+store*23, bq=tb*bqRate+store*20, db=hrs*10*dbRate+store*23;
   function usd(x){return "$"+x.toLocaleString(undefined,{maximumFractionDigits:0});}
   return ["SNOWFLAKE:  "+usd(sf)+" / month","  = "+hrs+" hrs × 4 credits (Medium) × $"+sfRate.toFixed(2)+"/credit + "+store+" TB × $23/TB-mo storage","","BIGQUERY (on-demand): "+usd(bq)+" / month","  = "+tb+" TB × $"+bqRate.toFixed(2)+"/TB scanned + storage at ~$20/TB-mo (active)","  (Flat-rate slots change this completely — 100 slots is the reservation alternative)","","DATABRICKS (Jobs Compute, rough): "+usd(db)+" / month","  = assumes ~10 DBU/hr for a comparable cluster × $"+dbRate.toFixed(2)+"/DBU + storage","","Rates above are the editable inputs (defaults: dwcost.com via Dec 2026 research — Snowflake $2.50/credit, BigQuery $6.25/TB, Databricks $0.12/DBU; storage $23/TB-mo Snowflake/Databricks, ~$20 BigQuery). Snowflake Medium here is Gen1 at 4 credits/hr — Gen2 bills 1.35x on AWS/GCP (5.4 credits/hr), and per-credit price varies by edition and region (see the Snowflake Cost Calculator table). List prices, NOT quotes — validate against your contracts."].join("\n");
 }});
