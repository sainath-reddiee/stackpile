/* Stackpile tool: soda-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("soda-gen",{id:"soda-gen",cat:"Data Engineering",name:"SodaCL Checks Generator",desc:"Generate SodaCL data-quality checks (row count, missing, duplicate, freshness) for a table — the DQ Store pattern, in-house.",
 sample:"orders: order_id, customer_id, total, placed_on",
 run:function(inp){
   var m=inp.trim().match(/^([^:]+):\s*(.+)$/); if(!m)throw new Error("Use: table_name: col1, col2, col3");
   var t=m[1].trim(),cols=m[2].split(",").map(function(c){return c.trim();}).filter(Boolean);
   if(!/^[A-Za-z_][\w.]*$/.test(t))throw new Error("Table name '"+t+"' is not a plain identifier (letters, digits, underscore, dots).");
   if(!cols.length)throw new Error("List at least one column after the colon.");
   cols.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Column '"+c+"' is not a plain identifier — SodaCL checks need real column names.");});
   cols=cols.filter(function(c,i){return cols.indexOf(c)===i;});
   var lines=["checks for "+t+":","  - row_count > 0","  - duplicate_count("+cols[0]+") = 0:"];
   lines.push("      name: No duplicate "+cols[0]);
   cols.forEach(function(c){lines.push("  - missing_count("+c+") = 0:");lines.push("      name: No nulls in "+c);});
   var dateCol=cols.filter(function(c){return /date|_on$|_at$|timestamp/i.test(c);})[0];
   if(dateCol){lines.push("  - freshness("+dateCol+") < 26h:");lines.push("      name: Landed in the last 26 hours");}
   return lines.join("\n");
 }});
