/* Stackpile tool: warehouse-compare (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("warehouse-compare",{id:"warehouse-compare",cat:"Data Engineering",name:"Warehouse Cost Comparison",desc:"Compare Snowflake vs BigQuery vs Databricks for the same workload — rates from dwcost.com via the research (Dec 2026), assumptions printed, list prices change.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="wcTB">TB scanned / month</label><input type="number" id="wcTB" value="50"></div><div><label class="f" for="wcHrs">Compute hours / month (Medium-equiv.)</label><input type="number" id="wcHrs" value="200"></div><div><label class="f" for="wcStore">Storage (TB)</label><input type="number" id="wcStore" value="10"></div></div>',
 noInput:true,
 run:function(){
   var tb=parseFloat($("wcTB").value)||0,hrs=parseFloat($("wcHrs").value)||0,store=parseFloat($("wcStore").value)||0;
   var sf=hrs*4*2.50+store*23, bq=tb*6.25+store*20, db=hrs*10*0.12+store*23;
   function usd(x){return "$"+x.toLocaleString(undefined,{maximumFractionDigits:0});}
   return ["SNOWFLAKE:  "+usd(sf)+" / month","  = "+hrs+" hrs × 4 credits (Medium) × $2.50/credit + "+store+" TB × $23/TB-mo storage","","BIGQUERY (on-demand): "+usd(bq)+" / month","  = "+tb+" TB × $6.25/TB scanned + storage at ~$20/TB-mo (active)","  (Flat-rate slots change this completely — 100 slots is the reservation alternative)","","DATABRICKS (Jobs Compute, rough): "+usd(db)+" / month","  = assumes ~10 DBU/hr for a comparable cluster × $0.12/DBU + storage","","Rates: dwcost.com via Dec 2026 research — Snowflake $2.50/credit, $23/TB-mo; BigQuery $6.25/TB; Databricks $0.12/DBU. Editable list prices, NOT quotes — validate against your contracts."].join("\n");
 }});
