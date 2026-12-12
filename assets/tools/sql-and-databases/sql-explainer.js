/* Stackpile tool: sql-explainer (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-explainer",{id:"sql-explainer",cat:"SQL & Databases",name:"SQL Explainer & Anti-Pattern Check",desc:"Paste a query and get two readings of it: a plain-English walk through what each clause does, and an anti-pattern pass that flags the habits that make queries slow or wrong — SELECT *, leading-wildcard LIKE, functions wrapped around filtered columns, NOT IN against a nullable column, JOINs with no ON, DISTINCT used as a dedupe band-aid, ORDER BY with no LIMIT, and writes with no WHERE. Static reading of the SQL text: it explains the query's shape and risks, never your data.",
 sample:"select * from orders o join customers c on c.id = o.customer_id where lower(c.email) like '%@gmail.com' and o.status not in (select status from excluded_statuses) order by o.placed_at desc",
 run:function(inp){
   var s=(inp||"").trim();
   if(!s)throw new Error("Paste a SQL query first.");
   var base=sqlExplainText(s);
   /* Mask string literals (keeping a leading % so the LIKE check still
      works) so 'select * from x' inside a string flags nothing. */
   s=s.replace(/'(?:[^']|'')*'/g,function(m){return m.charAt(1)==="%"?"'%…'":"'…'";})
      .replace(/--.*$/gm," ").replace(/\/\*[\s\S]*?\*\//g," ");
   var flags=[];
   if(/\bselect\s+\*/i.test(s))flags.push("SELECT * — pulls every column (cost, and a schema change upstream silently changes your result shape). Name the columns the query actually needs.");
   if(/\blike\s+'%/i.test(s))flags.push("LIKE '%…' with a leading wildcard — no index or clustering can prune that; the engine scans and tests every value. If this is a contains-search, it belongs in a search index, not a WHERE clause.");
   if(/\bwhere\b[\s\S]*?\b(lower|upper|trim|cast|date_trunc|date|to_char|substr|substring|coalesce|ifnull|nvl|abs|round)\s*\(\s*[\w."]+\s*\)/i.test(s))flags.push("A function wraps a column inside WHERE — the predicate is no longer sargable, so partition pruning / index seeks usually stop applying. Rewrite as a range on the raw column where you can (or precompute the transformed value).");
   if(/\bnot\s+in\s*\(\s*select/i.test(s))flags.push("NOT IN (SELECT …) — if the subquery can return even one NULL, the whole predicate is UNKNOWN and you get zero rows, silently. NOT EXISTS is the safe spelling.");
   if(/\bjoin\b(?![\s\S]{0,200}?\bon\b)/i.test(s)&&/\bjoin\b/i.test(s))flags.push("A JOIN with no ON nearby — that is a cross join (cartesian product) unless the ON is further away than usual. Check the row count math before running it on anything big.");
   if(/\bselect\s+distinct\b/i.test(s))flags.push("SELECT DISTINCT — often a band-aid over a join that fans out. If duplicates appear, the honest fix is usually the join condition or an aggregation, not DISTINCT.");
   if(/\border\s+by\b/i.test(s)&&!/\blimit\b|\bfetch\s+first\b|\btop\s+\d/i.test(s))flags.push("ORDER BY with no LIMIT — the engine must sort the entire result before returning row one. Add a LIMIT if only the top rows matter.");
   if(/\b(update|delete\s+from)\b/i.test(s)&&!/\bwhere\b/i.test(s))flags.push("A write with no WHERE — it touches every row in the table. If that is not the intent, stop.");
   if(/\binsert\s+into\b/i.test(s)&&!/\binsert\s+into\s+[\w."]+\s*\(/i.test(s))flags.push("INSERT without a column list — it breaks the day someone adds a column to the target table. Name the columns.");
   if((s.match(/\bselect\b/gi)||[]).length>1&&(s.match(/\bexists\s*\(\s*select/gi)||[]).length===0&&/\bwhere\b[\s\S]*?\(\s*select/i.test(s))flags.push("A subquery inside WHERE — fine at small scale; at large scale a JOIN or CTE is usually easier for the optimiser (and the reader) to handle.");
   if(/\bgroup\s+by\s+\d+\s*(,|\b)/i.test(s))flags.push("GROUP BY ordinal (GROUP BY 1, 2) — compact, but reordering the SELECT list silently regroups the query. Name the columns in anything that ships.");
   var out=[base,"","—— Anti-pattern pass ——"];
   if(!flags.length)out.push("✓ None of the patterns this check looks for were found. That is a statement about these specific habits, not a promise the query is fast — cost lives in your data and your warehouse's plan.");
   flags.forEach(function(f,i){out.push((i+1)+". "+f);});
   return out.join("\n");
 }});
