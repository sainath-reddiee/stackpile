/* Stackpile tool: cost-per-query (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cost-per-query",{id:"cost-per-query",cat:"Data Engineering",name:"Cost-per-Query Calculator",desc:"What does one dashboard refresh or one dbt run actually cost? Warehouse credits in, cost per query out.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="cpqCredits">Credits used (period)</label><input type="number" id="cpqCredits" value="1200"></div><div><label class="f" for="cpqQueries">Queries in period</label><input type="number" id="cpqQueries" value="45000"></div><div><label class="f" for="cpqPrice">$ per credit</label><input type="number" id="cpqPrice" value="2.5" step="0.1"></div></div>',
 noInput:true,run:function(){var cr=parseFloat($("cpqCredits").value),q=parseFloat($("cpqQueries").value),p=parseFloat($("cpqPrice").value);
if(!(q>0))throw new Error("Enter a positive query count.");
if(!(cr>0))throw new Error("Credits used must be above zero — zero or negative credits cannot price a query.");
if(!(p>0))throw new Error("$ per credit must be above zero.");var total=cr*p,per=total/q;return ["Period cost: $"+total.toLocaleString(undefined,{maximumFractionDigits:2}),"Cost per query: $"+per.toFixed(4),"Queries per $1: "+Math.floor(q/Math.max(total,0.01)).toLocaleString(),"","Use credits from ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY (QUERY_HISTORY itself carries no credits column — attribute it with the Warehouse Cost Analysis tool) or jobs bytes billed (BigQuery) for the real numerator — averages hide the 10 queries that cost 80%."].join("\n");}});
