/* Stackpile tool: sql-anti-pattern-linter (Data Engineering). */
"use strict";
__lazyFill("sql-anti-pattern-linter",{id:"sql-anti-pattern-linter",cat:"Data Engineering",name:"SQL Anti-Pattern Linter",desc:"Lint SQL for anti-patterns — SELECT *, NOT IN, function-wrapped filters, cartesian joins — with severity and rewrite per finding.",
 sample:"SELECT * FROM orders o, customers c WHERE upper(o.status) = 'PAID' AND o.customer_id NOT IN (SELECT id FROM blacklist) ORDER BY rand() LIMIT 10",
 run:function(inp){
  var sql=String(inp==null?"":inp).trim();
  if(!sql)throw new Error("Paste SQL to lint — e.g. SELECT * FROM orders WHERE upper(status)='PAID'.");
  if(!/\b(select|insert|update|delete|merge|create|with)\b/i.test(sql))throw new Error("No SQL statement detected. Paste a SELECT/INSERT/UPDATE/DELETE/MERGE statement.");
  var lines=sql.split(/\r?\n/);
  /* Mask string literals + comments (length/newlines preserved) so rules
     never fire inside them; keep '%..' and date literals recognisable. */
  sql=(function(src){var out="",i=0;while(i<src.length){var c=src[i];
    if(c==="-"&&src[i+1]==="-"){while(i<src.length&&src[i]!=="\n"){out+=" ";i++;}continue;}
    if(c==="/"&&src[i+1]==="*"){out+="  ";i+=2;while(i<src.length&&!(src[i]==="*"&&src[i+1]==="/")){out+=src[i]==="\n"?"\n":" ";i++;}if(i<src.length){out+="  ";i+=2;}continue;}
    if(c==="'"){var j=i+1,body="";while(j<src.length){if(src[j]==="'"){if(src[j+1]==="'"){body+="'";j+=2;continue;}break;}body+=src[j];j++;}
      var keep=/^%/.test(body)?"'%'":/^\d{4}-\d{2}-\d{2}/.test(body)?"'2026-01-01'":"''";
      out+=keep+" ".repeat(Math.max(0,(j-i+1)-keep.length));i=j+1;continue;}
    out+=c;i++;}return out;})(sql);
  function lineOf(idx){return sql.slice(0,idx).split(/\r?\n/).length;}
  var F=[];
  function add(sev,rule,idx,msg,fix){F.push({sev:sev,rule:rule,line:lineOf(idx||0),msg:msg,fix:fix});}
  function scan(re,sev,rule,msg,fix){var m;re.lastIndex=0;while((m=re.exec(sql))!==null){add(sev,rule,m.index,typeof msg==="function"?msg(m):msg,typeof fix==="function"?fix(m):fix);if(m.index===re.lastIndex)re.lastIndex++;}}
  scan(/\bselect\s+(distinct\s+)?\*/gi,"major","select-star","SELECT * pulls every column: breaks on schema change, defeats column pruning, inflates scan cost.","List needed columns explicitly.");
  scan(/\bnot\s+in\s*\(\s*select\b/gi,"critical","not-in-subquery","NOT IN with a subquery returns zero rows if the subquery yields any NULL (three-valued logic).","Use NOT EXISTS (correlated) or LEFT JOIN ... IS NULL.");
  scan(/(!=|<>)\s*null\b|=\s*null\b/gi,"critical","null-comparison","Comparison to NULL with =/!= is never true.","Use IS NULL / IS NOT NULL.");
  scan(/\b(upper|lower|trim|date_trunc|trunc|cast|to_date|to_char|year|month|day|abs|coalesce)\s*\(\s*[a-z_][\w.]*\s*\)\s*(=|>|<|>=|<=|<>|!=|\blike\b)/gi,"major","function-on-column",function(m){return "Function "+m[1].toLowerCase()+"() wraps a filtered column: prevents partition/cluster pruning and index use.";},"Filter on the raw column with a range, e.g. placed_at >= '2026-01-01' AND placed_at < '2026-02-01'.");
  scan(/\blike\s+'%/gi,"major","leading-wildcard","Leading-wildcard LIKE '%...' cannot use prefix pruning/indexes; full scan.","Use a search index / contains() service, or anchor the pattern if possible.");
  scan(/\border\s+by\s+(rand|random|newid)\s*\(/gi,"major","order-by-random","ORDER BY RAND() sorts the whole result to pick a few rows.","Sample with TABLESAMPLE / SAMPLE, or filter on a random key range.");
  scan(/\bfrom\s+[a-z_][\w.]*(\s+\w+)?\s*,\s*[a-z_][\w.]*/gi,"critical","comma-join","Comma join risks an accidental cartesian product and hides join intent.","Use explicit JOIN ... ON with the join key.");
  scan(/\bcross\s+join\b/gi,"major","cross-join","CROSS JOIN multiplies row counts (fan-out). Intentional only for calendars/parameter grids.","Confirm row multiplication is intended; otherwise add ON condition.");
  scan(/\bjoin\s+[a-z_][\w.]*(\s+\w+)?\s+(where|group|order|limit)\b/gi,"critical","join-no-on","JOIN without ON is a cartesian product.","Add ON <left.key> = <right.key>.");
  scan(/\bunion\b(?!\s+all)/gi,"minor","union-distinct","UNION deduplicates (sort/hash) — often unintended and expensive.","Use UNION ALL unless duplicates must be removed.");
  scan(/\bselect\s+distinct\b[\s\S]{0,200}?\bgroup\s+by\b/gi,"minor","distinct-groupby","DISTINCT with GROUP BY is usually redundant; may mask a fan-out join.","Drop DISTINCT; if rows duplicate, fix the join grain.");
  scan(/\bhaving\b[^;]*?\b(?!count|sum|avg|min|max)[a-z_][\w.]*\s*(=|>|<)/gi,"minor","having-vs-where","HAVING filters after aggregation; non-aggregate predicates belong in WHERE (earlier pruning).","Move row-level predicates to WHERE.");
  scan(/\(\s*select\b[^)]*\)\s+as\s+[a-z_]/gi,"minor","scalar-subquery","Scalar subquery in SELECT can run per row.","Join to a pre-aggregated CTE instead.");
  scan(/\bcount\s*\(\s*distinct\b/gi,"minor","count-distinct","COUNT(DISTINCT) is expensive at scale (distinct aggregation / spill).","Pre-dedupe in a CTE, or use APPROX_COUNT_DISTINCT if approximate is acceptable.");
  scan(/\bor\b[^;]*?\bjoin\b|\bjoin\b[^;]*?\bon\b[^;]*?\bor\b/gi,"major","or-join","OR in join condition prevents hash join / pruning and can duplicate rows.","Split into UNION ALL of equi-joins, or normalize keys first.");
  scan(/\b(delete\s+from|update)\s+[a-z_][\w.]*\s*(;|$)/gi,"critical","dml-no-where","DELETE/UPDATE without WHERE rewrites the whole table.","Add WHERE with the intended predicate; run a SELECT count first.");
  scan(/\bon\s+(1\s*=\s*1|true)\b/gi,"critical","cartesian-on","ON 1=1 / ON TRUE is a cartesian product in join clothing.","Join on the real key, or use CROSS JOIN explicitly if multiplication is intended.");
  scan(/\btruncate\s+table\b/gi,"major","truncate","TRUNCATE is irreversible and bypasses row-level audit/retention.","Confirm intent; consider DELETE with predicate or partition drop with backup.");
  scan(/\bselect\b(?![\s\S]*\border\s+by\b)[\s\S]*?\blimit\s+\d+/gi,"minor","limit-no-order","LIMIT without ORDER BY returns arbitrary rows — non-deterministic.","Add ORDER BY on a stable key.");
  scan(/\bgroup\s+by\s+\d/gi,"minor","group-by-ordinal","GROUP BY ordinal (position) breaks silently when SELECT list changes.","Group by column names.");
  scan(/\bbetween\b[^;]*?\band\b[^;]*?(\d{4}-\d{2}-\d{2})/gi,"minor","between-timestamp","BETWEEN on timestamps/dates is inclusive both ends — end-of-day rows are a classic off-by-one.","Use >= start AND < next_day.");
  scan(/\bnolock\b/gi,"major","nolock","NOLOCK reads uncommitted/dirty data and can miss or double rows.","Use snapshot isolation / read committed; accept the locking cost.");
  scan(/\bdistinct\s+\*/gi,"major","distinct-star","DISTINCT * dedupes whole rows — usually masking a fan-out join.","Fix join grain; dedupe on the business key with ROW_NUMBER.");
  scan(/\bcast\s*\([^)]*\)\s*=\s*[a-z_]/gi,"minor","cast-in-join","CAST in a join/filter predicate can block pruning and hide type mismatches.","Align column types upstream; cast the literal side only.");
  scan(/'[^']*'\s*=\s*[a-z_][\w.]*\s*(and|or|where)/gi,"minor","implicit-cast-risk","String literal compared to a column may force implicit casts per row.","Match literal type to column type.");
  sql.split(";").forEach(function(stmt){if(/^\s*(delete\s+from|update)\s+[a-z_]/i.test(stmt)&&!/\bwhere\b/i.test(stmt)&&!/^\s*(delete\s+from|update)\s+[a-z_][\w.]*\s*$/i.test(stmt))add("critical","dml-no-where",sql.indexOf(stmt),"DELETE/UPDATE without WHERE rewrites the whole table.","Add WHERE with the intended predicate; run a SELECT count first.");});
  if(/\bmerge\b/i.test(sql)&&!/\bon\b/i.test(sql))add("critical","merge-no-on",sql.search(/\bmerge\b/i),"MERGE without ON matches every row pair.","Add ON target.key = source.key.");
  if(/\bselect\b/i.test(sql)&&!/\bwhere\b/i.test(sql)&&!/\blimit\b/i.test(sql)&&/\bfrom\s+(?!\(|values)/i.test(sql))add("minor","no-filter",0,"Full-table SELECT with no WHERE/LIMIT — fine for a mart build, costly interactively.","Add a partition/date filter for exploration.");
  var order={critical:0,major:1,minor:2};
  F.sort(function(a,b){return order[a.sev]-order[b.sev]||a.line-b.line;});
  var counts={critical:0,major:0,minor:0};F.forEach(function(f){counts[f.sev]++;});
  var out=["Detected: SQL statement ("+lines.length+" line(s)) — anti-pattern lint, deterministic rules, no execution.",
   "Findings: "+F.length+" (critical "+counts.critical+", major "+counts.major+", minor "+counts.minor+")"];
  if(!F.length)out.push("","No anti-patterns found by these rules. Still verify: join grain/fan-out, NULL handling, partition pruning on the real table.");
  F.forEach(function(f,i){out.push("","["+f.sev.toUpperCase()+"] line "+f.line+" · "+f.rule,"  "+f.msg,"  Rewrite: "+f.fix);});
  return out.join("\n");
 }});
