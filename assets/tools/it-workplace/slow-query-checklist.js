/* Stackpile tool: slow-query-checklist (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("slow-query-checklist",{id:"slow-query-checklist",cat:"IT & Workplace",name:"SQL / API Slow-Query Checklist",desc:"Paste an EXPLAIN plan, query timings or API latency stats and get ranked, evidence-based fixes — full scans, bad estimates, sorts, N+1 patterns, payload and downstream calls.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="sqKind">What is slow?</label><select id="sqKind"><option value="sql">SQL query (EXPLAIN / timings)</option><option value="api">API endpoint (latency stats)</option></select></div><div><label class="f" for="sqDb">Database / stack</label><select id="sqDb"><option value="postgres">PostgreSQL</option><option value="mysql">MySQL</option><option value="snowflake">Snowflake</option><option value="generic">Other / generic SQL</option></select></div><div><label class="f" for="sqBudget">Budget — target milliseconds</label><input type="number" id="sqBudget" value="500" min="1"></div></div><div class="row"><div><label class="f" for="sqInput">Paste EXPLAIN output, timings, or API stats (p50/p95, payload, downstream calls)</label><textarea id="sqInput" rows="10">Seq Scan on orders  (cost=0.00..184522.10 rows=912000 width=96) (actual time=0.412..2841.330 rows=884120 loops=1)\n  Filter: (status = \'shipped\'::text)\n  Rows Removed by Filter: 2411000\nSort  (cost=190000.00..192280.00 rows=912000 width=96) (actual time=3102.100..3310.500 rows=884120 loops=1)\n  Sort Key: created_at DESC\n  Sort Method: external merge  Disk: 41200kB\nPlanning Time: 1.240 ms\nExecution Time: 3412.884 ms</textarea></div></div><p class="mono">On-device only — paste plans with literal values redacted if they contain customer data. Findings are ranked by the evidence in your paste; where the paste shows nothing, the checklist says so instead of guessing.</p>',
 noInput:true,
 run:function(){
  var kind=$("sqKind").value,db=$("sqDb").value,budget=parseFloat($("sqBudget").value);
  var input=($("sqInput").value||"").trim();
  if(!(budget>0))throw new Error("Target budget must be above 0 milliseconds.");
  if(input.length<30)throw new Error("Paste the EXPLAIN plan or the latency stats (at least a few lines). A lone duration number cannot be diagnosed — include the plan, rows and timings.");
  if(input.length>200000)throw new Error("Input over 200 KB — paste the top nodes of the plan, not a whole query log.");
  var findings=[];
  function add(sev,title,evidence,fix){findings.push({sev:sev,title:title,evidence:evidence,fix:fix});}
  function grab(re){var m=re.exec(input);return m?m[0]:null;}
  var execM=/Execution Time:\s*([\d.]+)\s*ms/i.exec(input)||/took\s*([\d.]+)\s*ms/i.exec(input)||/duration[:=]\s*([\d.]+)\s*ms/i.exec(input);
  var p95M=/p95[:=]?\s*([\d.]+)\s*(ms|s)\b/i.exec(input);
  var actualMs=execM?Number(execM[1]):(p95M?Number(p95M[1])*(p95M[2]==="s"?1000:1):null);
  if(kind==="sql"){
    if(/Seq Scan|Full Table Scan|TABLE ACCESS FULL/i.test(input))
      add(3,"Full table scan",grab(/Seq Scan[^\n]*/i)||grab(/Full Table Scan[^\n]*/i)||"full scan node present",
        "Check whether the filter column is indexed and selective. An index only helps if the predicate matches a small slice — if most rows qualify, the scan may be correct and the fix is fewer rows (partitioning, pre-aggregation, pagination).");
    var removed=/Rows Removed by Filter:\s*([\d,]+)/i.exec(input);
    if(removed&&Number(removed[1].replace(/,/g,""))>10000)
      add(3,"Filter discards most rows after reading them",removed[0],
        "The database reads "+removed[1]+" rows only to throw them away. An index on the filter columns (in predicate order) or a partition/cluster key on that column moves the filtering before the reading.");
    if(/Sort Method:\s*external|Disk:\s*\d+kB/i.test(input))
      add(3,"Sort spills to disk",grab(/Sort Method[^\n]*/i)||"external sort",
        "The sort does not fit in work memory. Options: index that provides the ORDER BY order, raise work_mem for this query/session only, or reduce rows before sorting (filter/limit earlier).");
    else if(/\bSort\b/.test(input))
      add(1,"Explicit sort node",grab(/Sort[^\n]*/i)||"sort present",
        "Sorting is fine at small row counts; at large counts an index matching ORDER BY + LIMIT avoids sorting everything to return a page.");
    var est=/rows=(\d+)[^\n]*actual time=[\d.]+\.\.[\d.]+ rows=(\d+)/i.exec(input);
    if(est){var e=Number(est[1]),a=Number(est[2]);
      if(e>0&&(a/e>10||e/Math.max(a,1)>10))
        add(2,"Row estimate badly wrong ("+e+" estimated vs "+a+" actual)",est[0].slice(0,120),
          "Bad estimates cause bad join/scan choices. Refresh statistics (ANALYZE), check for correlated columns the planner cannot see, and verify the predicate is not wrapping the column in a function.");}
    if(/Nested Loop/i.test(input)&&/loops=(\d{3,})/i.test(input))
      add(3,"Nested loop with many iterations",grab(/loops=\d+/i)||"high loop count",
        "The inner side runs per outer row — the SQL cousin of N+1. Prefer a hash/merge join for large sets, or ensure the inner lookup is an indexed point query.");
    if(/Hash Join/i.test(input)&&/Batches:\s*[2-9]/i.test(input))
      add(2,"Hash join spills to multiple batches",grab(/Batches:\s*\d+/i)||"multi-batch hash",
        "The hash table exceeds work memory. Reduce build-side rows (filter first), or raise work_mem for the session after checking total memory headroom.");
    if(/Index Scan|Index Only Scan/i.test(input)&&!/Seq Scan/i.test(input))
      add(0,"Index already in use",grab(/Index[^\n]*/i)||"index scan present",
        "No scan problem visible. Look next at rows returned, join fan-out, and time spent outside the database (network, serialisation, app-side loops).");
    if(/Lock|wait|blocked/i.test(input))
      add(2,"Locking / waiting mentioned",grab(/[^\n]*(lock|wait|blocked)[^\n]*/i)||"wait signal",
        "Time may be queueing, not computing. Check active sessions, long transactions and lock waits during the slow window before tuning the query itself.");
    if(/SELECT \*/i.test(input))
      add(1,"SELECT * in the paste","SELECT *",
        "Fetching every column costs IO, network and memory, and blocks index-only scans. Name the columns you need.");
    if(/LIKE\s+'%/i.test(input))
      add(2,"Leading-wildcard LIKE","LIKE '%...'",
        "A leading % defeats B-tree indexes. Use a trigram/full-text index, or restructure the search (prefix, tokenised column).");
    if(db==="snowflake"){
      if(/pruning|partitions scanned/i.test(input))add(1,"Check partition pruning",grab(/[^\n]*partition[^\n]*/i)||"partition info present",
        "On Snowflake the first lever is pruning: filter on the cluster/date column so micro-partitions are skipped. Compare partitions scanned vs total in the query profile.");
      add(1,"Snowflake-specific checks","warehouse: "+db,
        "Read the Query Profile: bytes scanned, spilling to local/remote storage, and whether the warehouse is queueing. Bigger warehouse fixes spilling/queueing, not a query that scans everything — fix pruning and clustering first, then size.");}
  } else {
    if(p95M&&actualMs>budget)add(3,"p95 latency over budget","p95 = "+actualMs+" ms vs budget "+budget+" ms",
      "Optimise the tail, not the average: p95 is where retries, cold caches, GC and slow downstreams live. Split p95 by route, tenant and downstream dependency.");
    var payload=/(\d+(?:\.\d+)?)\s*(kb|mb)\b/i.exec(input);
    if(payload&&((payload[2].toLowerCase()==="mb"&&Number(payload[1])>=1)||(payload[2].toLowerCase()==="kb"&&Number(payload[1])>=500)))
      add(2,"Large response payload",payload[0],
        "Payload is latency on real networks. Paginate, trim fields (sparse fieldsets), compress, and check for accidental N+1 expansion of nested objects.");
    if(/n\+1|per[- ]row quer|queries:\s*\d{2,}|db calls:\s*\d{2,}/i.test(input))
      add(3,"N+1 query pattern",grab(/[^\n]*(n\+1|queries|db calls)[^\n]*/i)||"many queries per request",
        "Batch the lookups (IN clause / dataloader / join), or eager-load the relation. Count queries per request in logs so this cannot regress silently.");
    var down=/(\d+)\s*(downstream|external|http) calls/i.exec(input);
    if(down&&Number(down[1])>=3)add(2,"Multiple downstream calls ("+down[1]+")",down[0],
      "Serial downstream calls add up; parallelise independent ones, cache stable responses, and set per-call timeouts so one slow dependency cannot eat the whole budget.");
    if(/cache miss|no cache|uncached/i.test(input))
      add(1,"Cache misses in the path",grab(/[^\n]*cache[^\n]*/i)||"cache signal",
        "Check hit rate before adding more cache: a low hit rate means the key or TTL is wrong, and caching then only adds staleness.");
    if(/timeout|timed out|504|502/i.test(input))
      add(2,"Timeouts / gateway errors present",grab(/[^\n]*(timeout|504|502)[^\n]*/i)||"timeout signal",
        "Align timeouts across layers (client > gateway > service > DB) and add retries only where the operation is idempotent, with backoff and a budget.");
    if(!/p95|p99/i.test(input))
      add(1,"No tail latency in the paste","only averages or single timings",
        "Averages hide the users who suffer. Capture p50/p95/p99 per endpoint before and after every change, or you cannot prove a fix.");
  }
  findings.sort(function(a,b){return b.sev-a.sev;});
  var sevName=["INFO","LOW","MEDIUM","HIGH"];
  var out=["Slow-"+(kind==="sql"?"query":"API")+" checklist — budget "+budget+" ms"+(actualMs?", observed "+Math.round(actualMs)+" ms ("+(actualMs>budget?Math.round(actualMs/budget*10)/10+"x over budget":"inside budget")+")":"")+"",""];
  if(findings.length){out.push("=== Ranked findings (evidence from your paste) ===","");
    findings.forEach(function(f,i){out.push((i+1)+". ["+sevName[f.sev]+"] "+f.title,
      "   Evidence: "+String(f.evidence).slice(0,160),"   Fix: "+f.fix,"");});}
  else out.push("No specific signals detected in that paste. That usually means the plan/stats are incomplete — paste the full EXPLAIN (with ANALYZE) or p50/p95/p99 with payload and query counts, and re-run.","");
  out.push("=== Universal checklist (work top to bottom, change one thing at a time) ===",
    "1. Measure: reproduce with real parameters, capture the baseline ("+(kind==="sql"?"EXPLAIN ANALYZE":"p50/p95/p99")+") before changing anything.",
    "2. Rows: how many rows are read vs returned? The ratio is the diagnosis in most slow queries.",
    "3. Access path: index/partition pruning on filter + join + order-by columns — in that order of impact.",
    "4. Shape: remove SELECT *, leading-wildcard LIKE, functions on indexed columns, and per-row loops (N+1).",
    "5. Data: statistics fresh? Table bloated? Skewed key concentrating work on one partition/shard?",
    "6. Resources: memory spills, warehouse/instance size, queueing and locks during the slow window.",
    "7. Cache last: cache the result only after the underlying work is as cheap as it honestly gets; set TTL and invalidation deliberately.",
    "8. Prove it: re-measure the same metric, then add an alert or budget test so the regression is caught by a machine, not a user.",
    "","Cautions: never add an index blindly — each one taxes writes and storage; check existing indexes first. Never tune against a tiny dev dataset; plans flip at production row counts. Redact literals before sharing plans outside your team.");
  return out.join("\n");
 }});
