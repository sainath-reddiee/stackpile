/* Stackpile tool: stack-trace-explainer (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("stack-trace-explainer",{id:"stack-trace-explainer",cat:"IT & Workplace",name:"Stack Trace Explainer",desc:"Paste a Java, Python, JS, Go or .NET stack trace: root-cause line, your frames separated from library frames, likely cause and a search-ready summary.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="stIn">Stack trace — paste the whole thing, including Caused by lines</label><textarea id="stIn" rows="11">java.lang.NullPointerException: Cannot invoke "String.length()" because "customerName" is null\n    at com.example.orders.OrderService.validate(OrderService.java:84)\n    at com.example.orders.OrderController.create(OrderController.java:41)\n    at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)\n    at java.base/java.lang.Thread.run(Thread.java:1583)\nCaused by: java.sql.SQLTimeoutException: query timed out after 30000 ms\n    at com.example.db.CustomerRepository.find(CustomerRepository.java:57)</textarea></div></div><div class="row"><div><label class="f" for="stPkg">Your code prefix (optional, e.g. com.example or src/)</label><input type="text" id="stPkg" value="com.example"></div></div><p class="mono">On-device rules only — no trace is uploaded. Likely-cause notes are starting points, not a diagnosis.</p>',
 noInput:true,
 run:function(){
  var raw=($("stIn").value||"").trim();
  if(!raw)throw new Error("Paste a stack trace first — Java, Python, JavaScript/Node, Go or .NET.");
  var pkg=($("stPkg").value||"").trim();
  var lines=raw.split(/\r?\n/);
  function mask(s){return s.replace(/\bBearer\s+\S+/gi,"Bearer [MASKED]").replace(/\b(password|secret|token)\s*[:=]\s*\S+/gi,"$1=[MASKED]").replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,"[MASKED-EMAIL]");}
  var lang="unknown";
  if(/Traceback \(most recent call last\)/.test(raw))lang="Python";
  else if(/^\s*at\s+[\w.$]+\([\w.$]+\.java:\d+\)/m.test(raw)||/Caused by:/.test(raw))lang="Java / JVM";
  else if(/goroutine \d+ \[/.test(raw))lang="Go";
  else if(/^\s*at\s+[\w.]+\(.*\)\s+in\s+.+:\d+/m.test(raw)||/System\.\w+Exception/.test(raw))lang=".NET";
  else if(/^\s*at\s+.+\(.+:\d+:\d+\)/m.test(raw)||/\b(TypeError|ReferenceError|RangeError)\b/.test(raw))lang="JavaScript / Node";
  var causes=lines.filter(function(l){return /Caused by:|^\s*[\w.]*(Exception|Error)\b/.test(l);}).map(function(l){return mask(l.trim());});
  var rootCause=causes.length?causes[causes.length-1]:"";
  if(lang==="Python"){var pl=lines.filter(function(l){return l.trim();});rootCause=mask(pl[pl.length-1].trim());}
  var frames=[];
  lines.forEach(function(l){
    var m;
    if((m=l.match(/^\s*at\s+([\w.$<>\/]+)\(([^)]*)\)/)))frames.push({fn:m[1],loc:m[2]});
    else if((m=l.match(/^\s*File "([^"]+)", line (\d+), in (\S+)/)))frames.push({fn:m[3],loc:m[1]+":"+m[2]});
    else if((m=l.match(/^\s*([\w./-]+\.go:\d+)/)))frames.push({fn:"(go frame)",loc:m[1]});
    else if((m=l.match(/^\s*at\s+([\w.]+)\(.*\)\s+in\s+(.+:\d+)/)))frames.push({fn:m[1],loc:m[2]});
  });
  if(!frames.length&&lang==="unknown")throw new Error("No recognisable stack frames found. Paste the full trace including the at/File lines — a lone error message has no frames to explain. Try Log Triage Studio for plain log lines.");
  var LIB=/^(java\.|javax\.|jdk\.|sun\.|org\.springframework|org\.apache|com\.sun|node:|internal\/|System\.|Microsoft\.)|node_modules|site-packages|\/usr\/lib\/python/;
  function isOwn(f){ if(pkg)return (f.fn+" "+f.loc).indexOf(pkg)>=0; return !LIB.test(f.fn)&&!LIB.test(f.loc); }
  var own=frames.filter(isOwn), lib=frames.filter(function(f){return !isOwn(f);});
  var repeated={}; lines.forEach(function(l){var t=l.trim();if(t)repeated[t]=(repeated[t]||0)+1;});
  var dupLines=Object.keys(repeated).filter(function(k){return repeated[k]>1;});
  var CAUSES=[
    [/NullPointerException|Cannot read propert|NoneType|object reference not set/i,"Something expected to exist was null/None/undefined. Find where that value is produced — a missing DB row, an absent config key, or an API field that stopped arriving — and guard or fix it there, not just at the crash line."],
    [/OutOfMemory|Java heap space|Killed|exit code 137|MemoryError/i,"Memory exhaustion. Look for unbounded collections, loading a whole file/table into memory, or a leak; check container memory limits before raising them."],
    [/SQLTimeout|timed out|TimeoutException|deadline exceeded/i,"A call exceeded its time budget. Check the downstream (DB query plan, lock waits, slow API) and whether the timeout is shorter than real p99 latency."],
    [/Connection refused|ECONNREFUSED|ConnectException/i,"Nothing accepted the connection: service down, wrong host/port, or not yet started. Verify the target is up and the address/config is the one you think it is."],
    [/KeyError|NoSuchElement|IndexOutOfBounds|IndexError|ArgumentOutOfRange/i,"Code assumed a key/index exists that does not. Log the actual keys/length at that point; the data shape probably changed upstream."],
    [/ClassNotFound|NoClassDefFound|ModuleNotFound|ImportError|Cannot find module/i,"A dependency is missing at runtime though it compiled/imported in dev. Check packaging, versions and environment parity."],
    [/SQLException|deadlock|duplicate key|constraint/i,"The database rejected the operation. Read the SQL state/constraint name; check transaction boundaries and concurrent writers."],
    [/StackOverflow|maximum call stack|RecursionError/i,"Unbounded recursion. Find the cycle or the missing base case; check self-referencing data."],
    [/Permission|AccessDenied|403|Unauthorized|401/i,"Auth/permission failure. Confirm which identity the process runs as and what it is allowed to do — do not just widen permissions."]];
  var hints=CAUSES.filter(function(c){return c[0].test(raw);}).map(function(c){return c[1];});
  var excMatch=raw.match(/\b([A-Za-z_][\w.]*(?:Exception|Error))\b/);
  var searchQ=((excMatch?excMatch[1].split(".").pop():"error")+" "+(own.length?own[0].fn.split(".").slice(-2).join("."):"")).trim();
  var out=["Stack trace explainer — detected: "+lang+". On-device only.","",
    "Step 1 — Root cause (deepest cause wins)",
    "  "+(rootCause||"(no exception line found — see frames below)"),
    causes.length>1?"  Cause chain, outermost first:\n"+causes.map(function(c){return "    - "+c;}).join("\n"):"  Single exception, no Caused by chain.",
    "","Step 2 — Your frames ("+own.length+" of "+frames.length+") — start debugging here"];
  if(!own.length)out.push("  None matched"+(pkg?" prefix '"+pkg+"'":" the own-code heuristic")+". Set your code prefix above (e.g. com.yourcompany) to separate your frames from library frames.");
  own.slice(0,15).forEach(function(f){out.push("  "+f.fn+"  ("+f.loc+")");});
  if(own.length)out.push("  First own frame is where your code met the failure: "+own[0].fn+" ("+own[0].loc+").");
  out.push("","Step 3 — Library/framework frames ("+lib.length+", collapsed)");
  lib.slice(0,8).forEach(function(f){out.push("  "+f.fn+"  ("+f.loc+")");});
  if(lib.length>8)out.push("  ... and "+(lib.length-8)+" more library frames.");
  out.push("","Step 4 — Likely cause");
  if(hints.length)hints.forEach(function(h){out.push("  - "+h);});
  else out.push("  No pattern matched. Read the root-cause message literally, check the first own frame inputs, and search the exact exception plus message.");
  if(dupLines.length)out.push("","Repeated lines (same trace logged more than once?): "+dupLines.length+" line(s) repeat, worst x "+Math.max.apply(null,dupLines.map(function(k){return repeated[k];}))+". Dedupe before filing — one trace plus a count beats five copies.");
  out.push("","Step 5 — Search-ready summary (paste into search or a ticket)",
    "  "+searchQ,
    "  "+mask((rootCause||"").slice(0,200))+(own.length?" at "+own[0].fn+" ("+own[0].loc+")":""),
    "","Limits: frame ownership is a prefix/heuristic split, and likely-cause notes match wording patterns. The trace shows where it failed, not why the data was wrong — that part needs logs around the first own frame.");
  return out.join("\n");
 }});
