/* Stackpile tool: sql-join-gen (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-join-gen",{id:"sql-join-gen",cat:"SQL & Databases",name:"SQL JOIN Builder",desc:"Build a JOIN skeleton between two tables with aliases and a fan-out warning — the join is the easy part; knowing whether it multiplies your rows is the skill.",
 sample:"order_id, customer_id, total, status",
 extras:'<div class="row"><div><label class="f" for="jnLeft">Left table</label><input type="text" id="jnLeft" value="orders"></div><div><label class="f" for="jnRight">Right table</label><input type="text" id="jnRight" value="customers"></div></div><div class="row"><div><label class="f" for="jnKey">Join key</label><input type="text" id="jnKey" value="customer_id"></div><div><label class="f" for="jnType">Join type</label><select id="jnType"><option value="LEFT JOIN">LEFT JOIN</option><option value="INNER JOIN">INNER JOIN</option><option value="FULL OUTER JOIN">FULL OUTER JOIN</option></select></div></div>',
 run:function(inp){
   var L=(($("jnLeft")&&$("jnLeft").value.trim())||"left_table"),R=(($("jnRight")&&$("jnRight").value.trim())||"right_table"),key=(($("jnKey")&&$("jnKey").value.trim())||"id"),type=($("jnType")&&$("jnType").value)||"LEFT JOIN";
   var cols=inp.split(",").map(function(c){return c.trim();}).filter(Boolean);
   var sel=cols.length?cols.map(function(c){return "  "+(c.indexOf(".")>=0?c:"l."+c);}).join(",\n"):"  l.*";
   return ["SELECT",sel,"FROM "+L+" AS l",type+" "+R+" AS r","  ON l."+key+" = r."+key+";","","-- Fan-out check before you trust any aggregate on this join:","--   SELECT COUNT(*) FROM "+L+";                      -- rows before","--   SELECT COUNT(*) FROM ("+"SELECT 1 FROM "+L+" l "+type+" "+R+" r ON l."+key+" = r."+key+") t;  -- rows after","-- If the count grew, "+R+"."+key+" is not unique and every SUM() downstream is inflated.","-- Uniqueness probe: SELECT "+key+", COUNT(*) c FROM "+R+" GROUP BY 1 HAVING c > 1 LIMIT 5;"].join("\n");
 }});
