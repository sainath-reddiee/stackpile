/* Stackpile tool: sql-query-explainer (Data Engineering). */
"use strict";
__lazyFill("sql-query-explainer",{id:"sql-query-explainer",cat:"Data Engineering",name:"SQL Query Explainer",desc:"Explain SQL in pipeline terms — sources, joins, grain, filters, aggregation, fan-out and incremental risks.",
 sample:"SELECT c.region, date_trunc('day', o.placed_at) AS day, sum(o.total) AS revenue FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.status <> 'cancelled' GROUP BY 1, 2",
 run:function(inp){
  var sql=String(inp==null?"":inp).trim();
  if(!sql)throw new Error("Paste a SQL query to explain.");
  if(!/\bselect\b/i.test(sql))throw new Error("No SELECT found — paste a query (SELECT/WITH ... SELECT).");
  var clean=sql.replace(/--[^\n]*/g," ").replace(/\s+/g," ");
  function all(re){var out=[],m;re.lastIndex=0;while((m=re.exec(clean))!==null)out.push(m);return out;}
  var ctes=all(/\b([a-z_]\w*)\s+as\s*\(/gi).map(function(m){return m[1];}).filter(function(n){return !/^(select|case)$/i.test(n);});
  var sources=all(/\b(?:from|join)\s+([a-z_][\w.]*)/gi).map(function(m){return m[1];});
  var joins=all(/\b(left|right|full|inner|cross)?\s*join\s+([a-z_][\w.]*)(?:\s+\w+)?\s+on\s+([^)]+?)(?=\b(?:left|right|full|inner|cross)?\s*join\b|\bwhere\b|\bgroup\b|\border\b|\blimit\b|$)/gi)
    .map(function(m){return (m[1]||"inner").toLowerCase()+" join "+m[2]+" on "+m[3].trim();});
  var where=(clean.match(/\bwhere\b([\s\S]*?)(?=\bgroup\s+by\b|\bhaving\b|\border\s+by\b|\blimit\b|$)/i)||[])[1];
  var group=(clean.match(/\bgroup\s+by\b([\s\S]*?)(?=\bhaving\b|\border\s+by\b|\blimit\b|$)/i)||[])[1];
  var aggs=all(/\b(count|sum|avg|min|max|count_if|approx_count_distinct)\s*\(/gi).map(function(m){return m[1].toLowerCase();});
  var windows=all(/\b(row_number|rank|dense_rank|lag|lead|sum|avg|count)\s*\([^)]*\)\s*over\s*\(/gi).map(function(m){return m[1].toLowerCase()+"() over (...)";});
  var out=["Detected: SQL query — pipeline-semantics explanation (not an execution plan; run EXPLAIN on the warehouse for cost).",""];
  out.push("Sources ("+sources.length+"): "+(sources.join(", ")||"none found"));
  if(ctes.length)out.push("CTEs: "+ctes.join(", ")+" — check each CTE grain before joining downstream.");
  out.push("Joins ("+joins.length+"):");
  if(joins.length)joins.forEach(function(j){out.push("  - "+j);});
  else out.push("  - none (single source)");
  if(where)out.push("Filters: "+where.trim().slice(0,300));
  else out.push("Filters: none — full scan of source(s).");
  if(group)out.push("Grain (GROUP BY): "+group.trim()+" — one output row per this combination.");
  else if(aggs.length)out.push("Grain: single aggregate row (no GROUP BY).");
  else out.push("Grain: one output row per source row (times join fan-out).");
  if(aggs.length)out.push("Aggregates: "+aggs.join(", "));
  if(windows.length)out.push("Window functions: "+windows.join(", ")+" — verify PARTITION BY grain and tie-breaking ORDER BY.");
  out.push("","Risks to verify:");
  var risks=[];
  if(joins.length)risks.push("Join fan-out: if the joined side is not unique on its join key, measures multiply. Check duplicates on each join key.");
  if(/\bleft\s+join\b/i.test(clean)&&where&&/is\s+not\s+null|<>|!=/i.test(where))risks.push("LEFT JOIN + WHERE predicate may silently become an inner join.");
  if(!where)risks.push("No WHERE: no partition pruning; incremental loads need a watermark filter.");
  if(/\bselect\s+\*/i.test(clean))risks.push("SELECT *: schema changes flow downstream; column pruning lost.");
  if(/\bdistinct\b/i.test(clean))risks.push("DISTINCT present: may mask fan-out; prefer fixing grain.");
  if(!/\border\s+by\b/i.test(clean)&&/\blimit\b/i.test(clean))risks.push("LIMIT without ORDER BY is non-deterministic.");
  if(!risks.length)risks.push("No structural risks detected by these checks — still confirm join-key uniqueness and NULL handling on real data.");
  risks.forEach(function(r){out.push("  - "+r);});
  return out.join("\n");
 }});
