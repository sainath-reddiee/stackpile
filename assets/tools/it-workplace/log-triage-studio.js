/* Stackpile tool: log-triage-studio (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("log-triage-studio",{id:"log-triage-studio",cat:"IT & Workplace",name:"Log Triage Studio",desc:"Paste any app, server, Airflow or Spark log: errors grouped and deduped, top exceptions, first/last seen, and a masked export safe for a ticket.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ltIn">Log text — paste as-is. Secrets are masked in every output line.</label><textarea id="ltIn" rows="11">2026-12-13 09:14:02 INFO  api started on port 8080\n2026-12-13 09:15:11 WARN  cache miss ratio high user=4821\n2026-12-13 09:16:03 ERROR OrderService failed order=99120 java.sql.SQLTimeoutException: query timed out after 30000 ms\n2026-12-13 09:16:04 ERROR OrderService failed order=99121 java.sql.SQLTimeoutException: query timed out after 30000 ms\n2026-12-13 09:17:40 ERROR AuthFilter rejected request Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig email=priya@example.com\n2026-12-13 09:18:02 FATAL Worker crashed password=hunter2 exit code 137\n2026-12-13 09:19:55 INFO  health check ok</textarea></div></div><div class="row"><div><label class="f" for="ltTop">Show top N error groups</label><input type="number" id="ltTop" value="10" min="1" max="50"></div><div><label class="f" for="ltMode">Output</label><select id="ltMode"><option value="both">Triage report + masked export</option><option value="report">Report only</option><option value="export">Masked export only</option></select></div></div><p class="mono">Grouping normalises numbers, UUIDs, IPs and hex ids, so the same failure with different order ids counts once. On-device only.</p>',
 noInput:true,
 run:function(){
  var raw=($("ltIn").value||"");
  if(!raw.trim())throw new Error("Paste some log lines first — app log, server log, Airflow task log, Spark driver log, anything line-based.");
  var topN=Number($("ltTop").value); if(!(topN>=1&&topN<=50))throw new Error("Top N must be between 1 and 50.");
  var mode=($("ltMode")&&$("ltMode").value)||"both";
  var lines=raw.split(/\r?\n/).filter(function(l){return l.trim().length;});
  if(lines.length>20000)throw new Error("That is "+lines.length+" lines. Paste the window around the incident (under 20,000 lines) so grouping stays meaningful.");
  function mask(s){return s
    .replace(/\bBearer\s+[A-Za-z0-9._\-]+/gi,"Bearer [MASKED]")
    .replace(/\b(password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key)\s*[:=]\s*\S+/gi,"$1=[MASKED]")
    .replace(/\bAKIA[0-9A-Z]{16}\b/g,"[MASKED-AWS-KEY]")
    .replace(/\beyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{4,}\.[A-Za-z0-9_\-]{4,}\b/g,"[MASKED-JWT]")
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,"[MASKED-EMAIL]")
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g,"[IP]");}
  function levelOf(l){var m=l.match(/\b(FATAL|CRITICAL|ERROR|ERR|WARN|WARNING|INFO|DEBUG|TRACE)\b/i);if(!m)return "OTHER";
    var v=m[1].toUpperCase();return v==="WARNING"?"WARN":v==="ERR"?"ERROR":v==="CRITICAL"?"FATAL":v;}
  function tsOf(l){var m=l.match(/\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/)||l.match(/\b\d{2}:\d{2}:\d{2}\b/);return m?m[0]:"";}
  function signature(l){return mask(l)
    .replace(/\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?/g,"<ts>")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,"<uuid>")
    .replace(/\b0x[0-9a-f]+\b/gi,"<hex>")
    .replace(/\b\d+(\.\d+)?\b/g,"#")
    .replace(/\s+/g," ").trim().slice(0,220);}
  var levels={},groups={},exceptions={},firstTs="",lastTs="";
  lines.forEach(function(l){
    var lv=levelOf(l);levels[lv]=(levels[lv]||0)+1;
    var ts=tsOf(l);if(ts){if(!firstTs)firstTs=ts;lastTs=ts;}
    var ex=l.match(/\b([A-Za-z_][\w.]*(?:Exception|Error|Timeout|Failure))\b/g);
    if(ex)ex.forEach(function(e){exceptions[e]=(exceptions[e]||0)+1;});
    if(lv==="ERROR"||lv==="FATAL"||lv==="WARN"){
      var sig=signature(l);
      if(!groups[sig])groups[sig]={sig:sig,count:0,level:lv,first:ts,last:ts,sample:mask(l).slice(0,300)};
      groups[sig].count++;if(ts)groups[sig].last=ts;
    }
  });
  var groupList=Object.keys(groups).map(function(k){return groups[k];}).sort(function(a,b){return b.count-a.count;});
  var errCount=(levels.ERROR||0)+(levels.FATAL||0);
  var out=[];
  if(mode!=="export"){
    out.push("Log triage — "+lines.length+" line(s), on-device only.","",
      "Step 1 — Shape of the log",
      "  Levels: "+Object.keys(levels).sort().map(function(k){return k+" x "+levels[k];}).join(", "),
      "  Error+fatal lines: "+errCount+" ("+(lines.length?Math.round(errCount/lines.length*100):0)+"% of lines)",
      firstTs?"  Time window seen: "+firstTs+"  to  "+lastTs:"  Time window: no timestamps recognised",
      "  Distinct error/warn signatures after dedupe: "+groupList.length,"",
      "Step 2 — Top "+Math.min(topN,groupList.length)+" problem groups (same failure, different ids = one group)");
    if(!groupList.length)out.push("  No ERROR, FATAL or WARN lines found. If the failure is there, check the level words your logger uses.");
    groupList.slice(0,topN).forEach(function(g,i){
      out.push("  "+(i+1)+". ["+g.level+" x "+g.count+"] first "+(g.first||"?")+" last "+(g.last||"?"));
      out.push("     "+g.sample);});
    out.push("","Step 3 — Exceptions named in the log");
    var exList=Object.keys(exceptions).sort(function(a,b){return exceptions[b]-exceptions[a];});
    if(!exList.length)out.push("  None matched the *Exception/*Error pattern.");
    exList.slice(0,15).forEach(function(e){out.push("  "+e+" x "+exceptions[e]);});
    out.push("","Step 4 — Where to look first",
      groupList.length?"  Start with group 1 ("+groupList[0].count+" occurrence(s)) — highest count usually means the root failure, and later groups are often fallout. Check what changed just before "+(groupList[0].first||"the first error")+": deploy, config, upstream, traffic.":"  Nothing to chase in this paste.",
      "  Exit code 137 = killed, usually OOM. Connection/timeout wording = downstream or network. Repeated auth rejections = expired token or clock skew.");
  }
  if(mode!=="report"){
    out.push("","=== Masked export (safe to paste into a ticket) ===");
    lines.forEach(function(l){out.push(mask(l));});
  }
  out.push("","Limits: masking covers bearer tokens, JWTs, AWS-style keys, password/token fields, emails and IPs — not free-text secrets with no label. Grouping is pattern-based; two different bugs with identical wording merge into one group.");
  return out.join("\n");
 }});
