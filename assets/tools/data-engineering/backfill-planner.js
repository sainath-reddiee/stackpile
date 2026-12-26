/* Stackpile tool: backfill-planner (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("backfill-planner",{id:"backfill-planner",cat:"Data Engineering",name:"Backfill Planner (Date Chunker)",desc:"Plan a historical backfill as idempotent date chunks — start, end and chunk size in; the chunk list and the safe run pattern out.",
 sample:"2026-01-01 | 2026-03-31 | 7",
 extras:'<div class="row"><div><label class="f" for="bfParallel">Parallelism (chunks at once)</label><input type="number" id="bfParallel" value="4" min="1" step="1"></div><div><label class="f" for="bfHours">Hours per full chunk</label><input type="number" id="bfHours" value="2" min="0" step="0.25"></div><div><label class="f" for="bfCost">Cost per worker-hour ($, optional)</label><input type="number" id="bfCost" placeholder="e.g. 10" min="0" step="0.01"></div></div>',
 run:function(inp){
  function extra(id){try{var e=(typeof $==="function")?$(id):null;return e&&e.value!=null?String(e.value).trim():"";}catch(_){return "";}}
  var rawIn=String(inp==null?"":inp),detectedNote="";
  if(rawIn.indexOf("|")<0){
    /* English / CLI paste -> native form, labelled. */
    var dates=rawIn.match(/\d{4}-\d{2}-\d{2}/g);
    var monthM=rawIn.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})\b/i);
    var chunkM=rawIn.match(/(\d+)\s*-?\s*(day|week|month)s?\s+chunks?/i)||rawIn.match(/in\s+(daily|weekly|monthly)\s+chunks?/i);
    var parM=rawIn.match(/parallelism\s*(?:=|of)?\s*(\d+)/i);
    var chunkE=null;
    if(chunkM)chunkE=chunkM[2]?chunkM[1]+chunkM[2].charAt(0):({daily:"1d",weekly:"1w",monthly:"1m"})[chunkM[1].toLowerCase()];
    if(dates&&dates.length>=2){
      detectedNote="Detected: date range read from paste"+(chunkE?"":"; no chunk size given — assuming 7-day chunks")+".\n";
      rawIn=dates[0]+" | "+dates[1]+" | "+(chunkE||"7")+(parM?" | parallelism="+parM[1]:"");
    }else if(monthM){
      var MON={january:0,february:1,march:2,april:3,may:4,june:5,july:6,august:7,september:8,october:9,november:10,december:11};
      var y=+monthM[2],mo=MON[monthM[1].toLowerCase()];
      var last=new Date(Date.UTC(y,mo+1,0)).getUTCDate();
      function iso(d){return y+"-"+String(mo+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");}
      detectedNote="Detected: '"+monthM[0]+"' read as "+iso(1)+" to "+iso(last)+(chunkE?"":"; no chunk size given — assuming 7-day chunks")+".\n";
      rawIn=iso(1)+" | "+iso(last)+" | "+(chunkE||"7")+(parM?" | parallelism="+parM[1]:"");
    }
  }
  var p=rawIn.split("|").map(function(x){return x.trim();});
  if(p.length<3)throw new Error("Use: start date | end date | chunk size [| key=value options] — e.g. 2026-01-01 | 2026-03-31 | 7 | parallelism=4 | unit=week | mode=delete. Or describe it: 'backfill January 2026 in weekly chunks'.");
  function parseDay(v,label){
    var m=String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!m)throw new Error(label+" date must be YYYY-MM-DD — got '"+v+"'.");
    var d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
    if(d.getUTCFullYear()!==+m[1]||d.getUTCMonth()!==+m[2]-1||d.getUTCDate()!==+m[3])
      throw new Error(label+" date '"+v+"' is not a real calendar date.");
    return d;
  }
  function fmt(d){return d.toISOString().slice(0,10);}
  function addDays(d,n){var x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;}
  function daysBetween(a,b){return Math.round((b-a)/86400000);} // b-a in days
  function addMonthsAnchored(start,months){
    var y=start.getUTCFullYear(),mo=start.getUTCMonth()+months;
    y+=Math.floor(mo/12);mo=((mo%12)+12)%12;
    var last=new Date(Date.UTC(y,mo+1,0)).getUTCDate();
    return new Date(Date.UTC(y,mo,Math.min(start.getUTCDate(),last)));
  }
  var s=parseDay(p[0],"Start"),e=parseDay(p[1],"End");
  if(e<s)throw new Error("End date "+fmt(e)+" is before start date "+fmt(s)+" — swap them (use reverse=true for newest-first execution, not a reversed range).");
  // chunk size: 7 | 7d | 2w | 1m | 7 days | 1 month
  var cm=p[2].match(/^(\d+(?:\.\d+)?)\s*(d|day|days|w|week|weeks|m|month|months)?$/i);
  if(!cm)throw new Error("Chunk size '"+p[2]+"' is not understood — use a number of days (7), or 2w / 1m / '1 month'.");
  var chunkN=parseFloat(cm[1]);
  if(!(chunkN>0)||chunkN!==Math.floor(chunkN))throw new Error("Chunk size must be a positive whole number — got '"+p[2]+"'.");
  var unitWord=(cm[2]||"d").toLowerCase();
  var unit=unitWord.charAt(0)==="w"?"week":unitWord.charAt(0)==="m"?"month":"day";
  // options
  var KNOWN={parallelism:1,hours_per_chunk:1,rows_per_day:1,rows_per_hour:1,cost_per_hour:1,unit:1,reverse:1,skip_weekends:1,mode:1,max_chunks:1};
  var opt={};
  p.slice(3).forEach(function(seg){
    if(!seg)return;
    seg.split(/[\s,]+/).filter(Boolean).forEach(function(kv){
      var m=kv.match(/^([a-z_]+)=(.+)$/i);
      if(!m)throw new Error("Option '"+kv+"' is not key=value. Known options: "+Object.keys(KNOWN).join(", ")+".");
      var k=m[1].toLowerCase();
      if(!KNOWN[k])throw new Error("Unknown option '"+k+"'. Known options: "+Object.keys(KNOWN).join(", ")+".");
      if(opt[k]!==undefined)throw new Error("Option '"+k+"' given twice ('"+opt[k]+"' and '"+m[2]+"') — keep one; silently keeping the last is how the wrong parallelism ships.");
      opt[k]=m[2];
    });
  });
  function numOpt(k,extraId,def){
    var raw=opt[k]!=null?opt[k]:(extraId?extra(extraId):"");
    if(raw===""||raw==null)return def;
    var v=Number(raw);
    if(!isFinite(v))throw new Error("Option "+k+"='"+raw+"' is not a number.");
    return v;
  }
  function boolOpt(k){
    if(opt[k]==null)return false;
    var v=String(opt[k]).toLowerCase();
    if(v==="true"||v==="yes"||v==="1")return true;
    if(v==="false"||v==="no"||v==="0")return false;
    throw new Error("Option "+k+"='"+opt[k]+"' — use true or false.");
  }
  if(opt.unit!=null){
    var u=String(opt.unit).toLowerCase();
    var unitOpt=(["day","days","d"].indexOf(u)>=0)?"day":(["week","weeks","w"].indexOf(u)>=0)?"week":(["month","months","m"].indexOf(u)>=0)?"month":null;
    if(cm[2]&&unitOpt&&unitOpt!==unit)
      throw new Error("Chunk size '"+p[2]+"' already says "+unit+" but unit="+opt.unit+" says "+unitOpt+" — they conflict. Drop one (e.g. '7 | unit=week' or just '1w').");
    if(["day","days","d"].indexOf(u)>=0)unit="day";
    else if(["week","weeks","w"].indexOf(u)>=0)unit="week";
    else if(["month","months","m"].indexOf(u)>=0)unit="month";
    else throw new Error("unit='"+opt.unit+"' — use day, week or month.");
  }
  var parallelism=numOpt("parallelism","bfParallel",1);
  if(parallelism!==Math.floor(parallelism)||parallelism<1)throw new Error("parallelism must be a whole number >= 1 — got "+parallelism+".");
  if(parallelism>1000)throw new Error("parallelism="+parallelism+" is not a plan, it is an outage — cap it at what the source/warehouse can absorb (<= 1000 here, realistically far less).");
  var hoursPerChunk=numOpt("hours_per_chunk","bfHours",null);
  if(hoursPerChunk!=null&&!(hoursPerChunk>0))throw new Error("hours_per_chunk must be > 0 — got "+hoursPerChunk+". Clear it if unknown.");
  var rowsPerDay=numOpt("rows_per_day",null,null);
  var rowsPerHour=numOpt("rows_per_hour",null,null);
  if(rowsPerDay!=null&&!(rowsPerDay>0))throw new Error("rows_per_day must be > 0 — got "+rowsPerDay+".");
  if(rowsPerHour!=null&&!(rowsPerHour>0))throw new Error("rows_per_hour must be > 0 — got "+rowsPerHour+".");
  if(rowsPerDay!=null&&rowsPerHour==null&&hoursPerChunk==null)
    throw new Error("rows_per_day alone cannot give a time estimate — add rows_per_hour=<processing rate> (hours = days × rows_per_day / rows_per_hour), or hours_per_chunk=<hours>.");
  if(rowsPerDay!=null&&rowsPerHour!=null&&hoursPerChunk!=null)
    throw new Error("Two time bases given (rows_per_day+rows_per_hour AND hours_per_chunk) — keep one so the estimate means one thing.");
  if(rowsPerDay!=null&&rowsPerHour==null&&hoursPerChunk!=null)
    throw new Error("rows_per_day without rows_per_hour cannot be used alongside hours_per_chunk — add rows_per_hour for a rows-based estimate, or drop rows_per_day.");
  if(rowsPerHour!=null&&rowsPerDay==null)
    throw new Error("rows_per_hour without rows_per_day cannot give a time estimate — add rows_per_day=<rows of data per day>.");
  var costPerHour=numOpt("cost_per_hour","bfCost",null);
  if(costPerHour!=null&&costPerHour<0)throw new Error("cost_per_hour cannot be negative — got "+costPerHour+".");
  var maxChunks=numOpt("max_chunks",null,366);
  if(maxChunks!==Math.floor(maxChunks)||maxChunks<1)throw new Error("max_chunks must be a whole number >= 1 — got "+maxChunks+".");
  var reverse=boolOpt("reverse"),skipWeekends=boolOpt("skip_weekends");
  var mode=String(opt.mode||"delete").toLowerCase();
  if(mode==="append-only"||mode==="append_only")mode="append";
  if(["delete","merge","append"].indexOf(mode)<0)
    throw new Error("mode='"+opt.mode+"' — use delete (delete-range + insert), merge (upsert on a key) or append (append-only, NOT idempotent).");
  // ---- build chunks (chronological first) ----
  var totalDays=daysBetween(s,e)+1;
  var chunks=[]; // {start,end,effDays,nominalDays}
  function effDays(a,b){
    if(!skipWeekends)return daysBetween(a,b)+1;
    var n=0;for(var d=new Date(a);d<=b;d=addDays(d,1)){var dow=d.getUTCDay();if(dow!==0&&dow!==6)n++;}
    return n;
  }
  if(unit==="day"&&skipWeekends){
    // chunk size counts business days; the calendar range may span a weekend
    var cur=null,count=0;
    for(var d=new Date(s);d<=e;d=addDays(d,1)){
      var dow=d.getUTCDay();if(dow===0||dow===6)continue;
      if(!cur){cur={start:new Date(d),end:new Date(d),effDays:0,nominalDays:chunkN};count=0;}
      cur.end=new Date(d);cur.effDays++;count++;
      if(count===chunkN){chunks.push(cur);cur=null;}
    }
    if(cur)chunks.push(cur);
    if(!chunks.length)throw new Error("skip_weekends=true leaves no business days in "+fmt(s)+" → "+fmt(e)+" — nothing to backfill.");
  }else{
    var i=0;
    while(true){
      var cs,ce,nominal;
      if(unit==="month"){
        cs=addMonthsAnchored(s,i*chunkN);
        if(cs>e)break;
        var nxt=addMonthsAnchored(s,(i+1)*chunkN);
        nominal=daysBetween(cs,nxt);
        ce=addDays(nxt,-1);if(ce>e)ce=new Date(e);
      }else{
        var span=unit==="week"?chunkN*7:chunkN;
        cs=addDays(s,i*span);
        if(cs>e)break;
        nominal=span;
        ce=addDays(cs,span-1);if(ce>e)ce=new Date(e);
      }
      var eff=effDays(cs,ce);
      if(eff>0)chunks.push({start:cs,end:ce,effDays:eff,nominalDays:skipWeekends?effDays(cs,addDays(cs,nominal-1)):nominal});
      i++;
      if(i>100000)throw new Error("Chunk count exploded — increase the chunk size.");
    }
  }
  if(!chunks.length)
    throw new Error("skip_weekends=true leaves no business days in "+fmt(s)+" → "+fmt(e)+" at this chunk size — nothing to backfill. Widen the range or drop skip_weekends.");
  if(chunks.length>maxChunks)
    throw new Error("⛔ MAX-CHUNKS GUARD: this plan needs "+chunks.length+" chunks, over max_chunks="+maxChunks+". That many separate loads is usually a mistake (wrong unit? days vs months?) and will hammer the source. Increase the chunk size, or pass max_chunks="+chunks.length+" explicitly if you really mean it.");
  var ordered=reverse?chunks.slice().reverse():chunks;
  ordered.forEach(function(c,idx){c.id=idx+1;});
  // ---- estimates (exact arithmetic; partial chunks scale by effective days) ----
  function chunkHours(c){
    if(rowsPerDay!=null&&rowsPerHour!=null)return c.effDays*rowsPerDay/rowsPerHour;
    if(hoursPerChunk!=null)return hoursPerChunk*c.effDays/c.nominalDays;
    return null;
  }
  var haveHours=chunkHours(ordered[0])!=null;
  ordered.forEach(function(c){c.hours=chunkHours(c);});
  function n2(x){return String(Math.round(x*100)/100);}
  function money(x){return "$"+x.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
  var waves=[];
  for(var w=0;w<ordered.length;w+=parallelism)waves.push(ordered.slice(w,w+parallelism));
  var totalWorkerHours=haveHours?ordered.reduce(function(a,c){return a+c.hours;},0):null;
  var makespan=haveHours?waves.reduce(function(a,wv){return a+Math.max.apply(null,wv.map(function(c){return c.hours;}));},0):null;
  var totalEff=ordered.reduce(function(a,c){return a+c.effDays;},0);
  var out=[];
  if(detectedNote)out.push(detectedNote.trim());
  out.push("Backfill plan: "+fmt(s)+" → "+fmt(e)+" inclusive ("+totalDays+" calendar days"+(skipWeekends?", "+totalEff+" business days processed":"")+")");
  out.push("Chunks: "+chunks.length+" × "+chunkN+"-"+unit+(chunkN>1?"s":"")+(unit==="week"?" (7-day blocks from the start date, not Monday-aligned)":unit==="month"?" (calendar months, anchored on day "+s.getUTCDate()+" with month-end clamp — Jan 31 → Feb 28 → Mar 31, no drift)":"")
    +(skipWeekends&&unit==="day"?" of business days":"")+", execution order: "+(reverse?"NEWEST FIRST (reverse=true)":"oldest first")
    +", parallelism: "+parallelism+", idempotency mode: "+mode.toUpperCase());
  if(reverse)out.push("⚠ reverse=true: newest data lands first (good for dashboards), but the watermark cannot advance contiguously and downstream aggregates stay wrong until the oldest chunk lands. Track completion per chunk, not by a single high-water mark.");
  if(mode==="append")out.push("⛔ mode=append is NOT idempotent: re-running or retrying a chunk DUPLICATES its rows. Only safe if the target dedupes on read or you truncate first. Strongly prefer mode=delete or mode=merge.");
  if(mode==="merge")out.push("Mode=merge: upsert on the natural key. It will NOT remove rows that were deleted at source inside the range — if source deletes matter, use mode=delete.");
  if(mode==="delete")out.push("Mode=delete: each chunk deletes its own range then inserts, in one transaction — a re-run is a no-op in effect.");
  out.push("");
  ordered.forEach(function(c){
    out.push("Chunk "+c.id+": "+fmt(c.start)+" → "+fmt(c.end)+"  ("+c.effDays+(skipWeekends?" business":"")+" day"+(c.effDays===1?"":"s")+")"
      +(haveHours?"  est. "+n2(c.hours)+" h":"")
      +(haveHours&&costPerHour!=null?"  est. "+money(c.hours*costPerHour):""));
  });
  out.push("");
  if(parallelism>1||waves.length>1){
    out.push("Waves at parallelism="+parallelism+" ("+waves.length+" wave"+(waves.length===1?"":"s")+"; a wave finishes when its slowest chunk does):");
    waves.forEach(function(wv,wi){
      out.push("  Wave "+(wi+1)+": chunks "+wv.map(function(c){return c.id;}).join(", ")
        +(haveHours?" — wave time "+n2(Math.max.apply(null,wv.map(function(c){return c.hours;})))+" h":""));
    });
  }
  if(haveHours){
    var basis=rowsPerDay!=null&&rowsPerHour!=null
      ?"rows basis: "+totalEff+" days × "+rowsPerDay.toLocaleString()+" rows/day = "+(totalEff*rowsPerDay).toLocaleString()+" rows ÷ "+rowsPerHour.toLocaleString()+" rows/hour"
      :"hours_per_chunk="+hoursPerChunk+" h per full chunk, partial chunks scaled by effective days";
    out.push("Estimates ("+basis+"):");
    out.push("  Total worker time: "+n2(totalWorkerHours)+" h across "+chunks.length+" chunks");
    out.push("  Makespan at parallelism="+parallelism+": "+n2(makespan)+" h"+(parallelism===1?" (serial)":" (vs "+n2(totalWorkerHours)+" h serial — speedup "+n2(totalWorkerHours/makespan)+"×; the last, partial wave is why it is not a clean "+parallelism+"×)"));
    if(costPerHour!=null)out.push("  Estimated cost: "+money(totalWorkerHours*costPerHour)+"  ("+n2(totalWorkerHours)+" worker-hours × "+money(costPerHour)+"/h — parallelism changes wall-clock, not worker-hours, so it does not change this bill)");
    else out.push("  Cost: add cost_per_hour=<$/worker-hour> for a cost estimate.");
  }else{
    out.push("Estimates: none — add hours_per_chunk=<hours per full chunk>, or rows_per_day=<rows> with rows_per_hour=<rate>, plus cost_per_hour=<$> for time/cost per chunk, makespan and total.");
    if(costPerHour!=null)out.push("⚠ cost_per_hour was given but there is no time basis to multiply it by — add hours_per_chunk or rows_per_day+rows_per_hour.");
  }
  // ---- commands ----
  var wkndFilter=skipWeekends?" AND EXTRACT(DOW FROM event_date) NOT IN (0,6) /* skip_weekends: 0=Sun,6=Sat in Postgres/Snowflake; adjust per dialect */":"";
  function chunkCmds(c){
    var endEx=fmt(addDays(c.end,1));
    var lines=["Chunk "+c.id+"  ["+fmt(c.start)+", "+endEx+"):"];
    lines.push("  Airflow: airflow dags backfill -s "+fmt(c.start)+" -e "+fmt(c.end)+" --max-active-runs 1 <dag_id>");
    lines.push("  dbt:     dbt build --select <model>+ --vars '{start_date: \""+fmt(c.start)+"\", end_date: \""+endEx+"\"}'");
    if(mode==="delete")lines.push("  SQL:     DELETE FROM <target> WHERE event_date >= DATE '"+fmt(c.start)+"' AND event_date < DATE '"+endEx+"'"+wkndFilter+";  -- then INSERT the chunk, same transaction");
    else if(mode==="merge")lines.push("  SQL:     MERGE INTO <target> USING (SELECT ... WHERE event_date >= DATE '"+fmt(c.start)+"' AND event_date < DATE '"+endEx+"'"+wkndFilter+") src ON <target>.<key> = src.<key> WHEN MATCHED THEN UPDATE ... WHEN NOT MATCHED THEN INSERT ...;");
    else lines.push("  SQL:     INSERT INTO <target> SELECT ... WHERE event_date >= DATE '"+fmt(c.start)+"' AND event_date < DATE '"+endEx+"'"+wkndFilter+";  -- ⛔ append-only: a retry duplicates this chunk");
    return lines;
  }
  out.push("");
  out.push("Per-chunk commands (dbt/SQL ranges are [start, end) — end_date is exclusive, so chunks never overlap or double-count the boundary day):");
  var CMD_CAP=60;
  ordered.slice(0,CMD_CAP).forEach(function(c){chunkCmds(c).forEach(function(l){out.push(l);});});
  if(ordered.length>CMD_CAP)out.push("  … "+(ordered.length-CMD_CAP)+" more chunks follow the identical pattern with their dates above (command list capped at "+CMD_CAP+" to keep this readable).");
  out.push("");
  out.push("Whole-range alternative (pick ONE execution style, do not stack both):");
  out.push("  Airflow: airflow dags backfill -s "+fmt(s)+" -e "+fmt(e)+" --max-active-runs "+parallelism+" <dag_id>");
  out.push("    That creates one DAG run per schedule interval in the range (not one per chunk above) and caps concurrency with --max-active-runs; the per-chunk commands instead run "+parallelism+" chunk(s) per wave, each --max-active-runs 1, so total concurrency stays "+parallelism+". Airflow 3 CLI equivalent: airflow backfill create --dag-id <dag_id> --from-date "+fmt(s)+" --to-date "+fmt(e)+" --max-active-runs "+parallelism+".");
  out.push("");
  out.push("Partial-failure resume:");
  out.push("  • Record each chunk id as it commits (a control table / checklist) — resume re-runs ONLY incomplete chunks; completed chunks are skipped, and because each chunk is "+(mode==="append"?"append-only (⛔ NOT safe to re-run — delete its rows manually first)":"idempotent ("+mode+")")+", re-running the failed chunk alone is safe.");
  out.push("  • In a wave, one failed chunk does not invalidate its wave-mates: let the wave finish, retry just the failed chunk, then start the next wave.");
  out.push("  • Advance the watermark only over a contiguous run of completed chunks"+(reverse?" — with reverse=true there is no contiguous prefix until the end, so report progress as chunks-done/"+chunks.length+", not a date":"")+"; never let it jump over a failed chunk, or that range will never be revisited.");
  out.push("  • Validate before declaring done: row counts per chunk vs source, min/max event_date = "+fmt(s)+"/"+fmt(e)+", and no duplicate keys in any chunk.");
  return out.join("\n");
 }});
