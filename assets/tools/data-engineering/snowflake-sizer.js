/* Stackpile tool: snowflake-sizer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-sizer",{id:"snowflake-sizer",cat:"Data Engineering",name:"Snowflake Warehouse Sizer",desc:"Rough warehouse-size recommendation from data volume and concurrency — a starting point for load tests, not a promise.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ssGB">Largest table (GB)</label><input type="number" id="ssGB" value="200"></div><div><label class="f" for="ssUsers">Concurrent queries (peak)</label><input type="number" id="ssUsers" value="8"></div></div>',
 noInput:true,run:function(){var gb=Math.max(0,parseFloat($("ssGB").value)||0),u=Math.max(0,parseFloat($("ssUsers").value)||0);
var size=gb<10?"X-Small":gb<100?"Small":gb<500?"Medium":gb<2000?"Large":gb<8000?"X-Large":gb<32000?"2X-Large":"3X-Large (and benchmark — at this volume the scan pattern matters more than the size)";
var clusters=u>8?" — consider multi-cluster (min 1, max "+Math.min(10,Math.ceil(u/8))+") for concurrency instead of a bigger size":"";return ["Start with: "+size+clusters,"","Sizing rule: scale UP for query complexity / data volume, scale OUT (multi-cluster) for concurrency. Always test with real queries, auto-suspend 60s, and check ACCOUNT_USAGE after a week before committing."].join("\n");}});
