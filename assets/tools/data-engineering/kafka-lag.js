/* Stackpile tool: kafka-lag (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-lag",{id:"kafka-lag",cat:"Data Engineering",name:"Kafka Consumer Lag Calculator",desc:"Paste partition offsets (partition | current | end) and get per-partition and total lag, with the partitions breaching your threshold flagged — lag is the number that decides whether consumers keep up.",
 sample:"0 | 182340 | 182340\n1 | 171002 | 179550\n2 | 165430 | 181204\n3 | 180011 | 180050",
 extras:'<div class="row"><div><label class="f" for="klWarn">Lag warning threshold (messages)</label><input type="number" id="klWarn" value="10000"></div><div><label class="f" for="klProduce">Produce rate (msg/s, optional)</label><input type="number" id="klProduce" value=""></div><div><label class="f" for="klConsume">Consume rate (msg/s, optional)</label><input type="number" id="klConsume" value=""></div><div><label class="f" for="klTarget">Catch up within (minutes, optional)</label><input type="number" id="klTarget" value=""></div></div><p class="hint">Accepts: partition | current | end lines, CSV/TSV/semicolon with header, '-' for no committed offset,, kafka-consumer-groups.sh --describe output, or JSON [{partition,current,end}] (topic optional).</p>',
 run:function(inp){
   function optNum(id,label,minExclusive){
     var el=$(id),raw=el?String(el.value==null?"":el.value).trim():"";
     if(raw==="")return null;
     var v=Number(raw);
     if(!isFinite(v))throw new Error(label+" must be a number, got \""+raw+"\" — refusing to silently default it.");
     if(minExclusive?v<=0:v<0)throw new Error(label+" must be "+(minExclusive?"greater than 0":"0 or more")+", got "+v+".");
     return v;
   }
   var warn=optNum("klWarn","Lag warning threshold",false); if(warn===null)warn=10000;
   var produce=optNum("klProduce","Produce rate (msg/s)",false);
   var consume=optNum("klConsume","Consume rate (msg/s)",false);
   var targetMin=optNum("klTarget","Catch-up target (minutes)",true);
   var text=String(inp==null?"":inp).trim();
   if(!text)throw new Error("Paste partition offsets: partition | current | end, CSV with header, kafka-consumer-groups output, or JSON.");
   var rows=[];
   function intField(v,label,line){
     var s=String(v).trim().replace(/,/g,"");
     if(!/^-?\d+$/.test(s))throw new Error(label+" must be a whole number, got \""+v+"\" in: "+line);
     var n=Number(s);
     if(!Number.isSafeInteger(n))throw new Error(label+" "+s+" exceeds exact integer range (2^53) — offsets that large cannot be lag-checked exactly in a browser; split by topic or use broker-side tooling.");
     return n;
   }
   function addRow(topic,part,cur,end,line){
     var p=intField(part,"Partition",line);
     if(p<0)throw new Error("Partition must be 0 or more, got "+p+" in: "+line);
     var e=intField(end,"End offset",line);
     if(e<0)throw new Error("Offsets must be 0 or more in: "+line);
     if(String(cur).trim()==="-"){rows.push({topic:topic||"",p:p,cur:null,end:e,rawLag:e,lag:e,noCommit:true});return;}
     var c=intField(cur,"Current offset",line);
     if(c<0)throw new Error("Offsets must be 0 or more in: "+line);
     rows.push({topic:topic||"",p:p,cur:c,end:e,rawLag:e-c,lag:Math.max(0,e-c)});
   }
   if(text[0]==="["||text[0]==="{"){
     var data; try{data=JSON.parse(text);}catch(err){throw new Error("Input looks like JSON but does not parse: "+err.message);}
     var arr=Array.isArray(data)?data:(data.partitions||data.rows||null);
     if(!arr)throw new Error("JSON must be an array of {partition,current,end} (topic optional), or {partitions:[...]}.");
     arr.forEach(function(r,i){
       if(!r||typeof r!=="object")throw new Error("JSON row "+i+" is not an object.");
       var part=r.partition!=null?r.partition:r.p, cur=r.current!=null?r.current:(r.currentOffset!=null?r.currentOffset:r.offset),
           end=r.end!=null?r.end:(r.logEndOffset!=null?r.logEndOffset:r.endOffset);
       if(part==null||cur==null||end==null)throw new Error("JSON row "+i+" needs partition, current and end (aliases: p, currentOffset/offset, logEndOffset/endOffset).");
       addRow(r.topic||"",part,cur,end,JSON.stringify(r));
     });
   }else{
     var lines=text.split("\n").map(function(l){return l.trim();}).filter(Boolean);
     var header=null;
     lines.forEach(function(l){
       if(/^GROUP\s+TOPIC\s+PARTITION\b/i.test(l)){header="kcg";return;}
       if(header==="kcg"){
         var f=l.split(/\s+/);
         if(f.length<6)throw new Error("kafka-consumer-groups line has too few fields: "+l);
         addRow(f[1],f[2],f[3],f[4],l); return;
       }
       if(/partition/i.test(l)&&/(current|offset)/i.test(l)&&/(end|log)/i.test(l)&&!/^\d/.test(l)){header=l;return;}
       var parts=(l.indexOf("|")>=0?l.split("|"):l.split(/[,;\t]/)).map(function(x){return x.trim();});
       if(parts.length===3&&/^-?\d+$/.test(parts[0])){addRow("",parts[0],parts[1],parts[2],l);return;}
       if(parts.length===4&&/^\d+$/.test(parts[1])){addRow(parts[0],parts[1],parts[2],parts[3],l);return;}
       if(parts.length>=3&&header){
         var cols=(header.indexOf("|")>=0?header.split("|"):header.split(/[,;\t]/)).map(function(x){return x.trim().toLowerCase();});
         function pick(names){for(var i=0;i<cols.length;i++)if(names.indexOf(cols[i])>=0)return parts[i];return null;}
         var part=pick(["partition","p"]),cur=pick(["current","current-offset","current_offset","offset","committed"]),
             end=pick(["end","log-end-offset","log_end_offset","end_offset","logend"]),topic=pick(["topic"]);
         if(part==null||cur==null||end==null)throw new Error("CSV header must name partition, current and end columns (got: "+header+").");
         addRow(topic||"",part,cur,end,l); return;
       }
       throw new Error("Cannot parse line (want partition | current | end, topic | partition | current | end, CSV with header, kafka-consumer-groups output, or JSON): "+l);
     });
   }
   if(!rows.length)throw new Error("Add at least one partition line.");
   var seen={};
   rows.forEach(function(r){var k=r.topic+"#"+r.p;if(seen[k])throw new Error("Partition "+r.p+(r.topic?" of topic "+r.topic:"")+" is listed twice — duplicate rows double-count lag; keep one snapshot row per partition.");seen[k]=1;});
   rows.sort(function(a,b){return a.topic<b.topic?-1:a.topic>b.topic?1:a.p-b.p;});
   var total=rows.reduce(function(s,r){return s+r.lag;},0);
   var lags=rows.map(function(r){return r.lag;}).sort(function(a,b){return a-b;});
   var median=lags.length%2?lags[(lags.length-1)/2]:(lags[lags.length/2-1]+lags[lags.length/2])/2;
   var mean=total/rows.length;
   var max=rows.reduce(function(m,r){return r.lag>m.lag?r:m;},rows[0]);
   var ahead=rows.filter(function(r){return r.rawLag<0;});
   var fmt=function(n){return Math.round(n).toLocaleString("en-US");};
   var out=["Topic | Partition | Current | End | Lag | Share | Status"];
   rows.forEach(function(r){
     out.push("  "+(r.topic||"-")+" | "+r.p+" | "+(r.cur===null?"- (no commit)":fmt(r.cur))+" | "+fmt(r.end)+" | "+fmt(r.lag)+" | "+(total?(100*r.lag/total).toFixed(1)+"%":"-")+" | "+
       (r.noCommit?"⚠ NO COMMITTED OFFSET — lag shown is the full end offset (upper bound; true lag depends on where the group starts, earliest vs latest)":r.rawLag<0?"⚠ CURRENT AHEAD OF END by "+fmt(-r.rawLag)+" — offset reset, truncation or wrong topic/partition; lag is not really 0":
        r.lag>warn?"OVER THRESHOLD":(median>0&&r.lag>2*median&&r.lag>warn/2?"hot partition (>2x median)":"ok")));
   });
   out.push("","Total lag: "+fmt(total)+" messages across "+rows.length+" partition(s)"+
     (rows.some(function(r){return r.topic;})?" / "+Object.keys(rows.reduce(function(m,r){m[r.topic]=1;return m;},{})).length+" topic(s)":""));
   out.push("Mean "+fmt(mean)+" · median "+fmt(median)+" · worst partition "+max.p+(max.topic?" ("+max.topic+")":"")+" ("+fmt(max.lag)+", "+(total?(100*max.lag/total).toFixed(1):"0")+"% of total)");
   if(rows.length>2&&total>0){
     var sd=Math.sqrt(rows.reduce(function(s,r){return s+Math.pow(r.lag-mean,2);},0)/rows.length);
     var cv=mean?sd/mean:0;
     out.push("Skew: coefficient of variation "+cv.toFixed(2)+(cv>1?" — HIGH: lag is concentrated, suspect a hot key/partition or one stuck consumer, not fleet-wide slowness.":cv>0.5?" — moderate: check key distribution and per-partition consumer assignment.":" — even: lag is spread across partitions, suspect overall consumer throughput."));
     var hot=rows.filter(function(r){return median>0&&r.lag>2*median;});
     if(hot.length)out.push("Hot partitions (>2x median): "+hot.map(function(r){return (r.topic?r.topic+"/":"")+r.p+" ("+fmt(r.lag)+")";}).join(", "));
   }
   if(ahead.length)out.push("⚠ "+ahead.length+" partition(s) report current offset ahead of end offset. That state means offsets were reset, the topic was truncated/recreated, or these numbers come from different topics — investigate before trusting the total.");
   var noCommit=rows.filter(function(r){return r.noCommit;});
   if(noCommit.length)out.push("⚠ "+noCommit.length+" partition(s) have no committed offset ('-' in kafka-consumer-groups output): their lag is counted as the full end offset, so the total is an upper bound, not a measured backlog.");
   if(produce!==null||consume!==null||targetMin!==null){
     out.push("","Catch-up math (rates are whole-group msg/s):");
     if(produce!==null)out.push("  Produce rate: "+produce.toLocaleString("en-US")+" msg/s");
     if(consume!==null)out.push("  Consume rate: "+consume.toLocaleString("en-US")+" msg/s");
     if(produce!==null&&consume!==null){
       var net=consume-produce;
       if(total===0)out.push("  Already caught up; consume headroom is "+fmt(net)+" msg/s"+(net<0?" — NEGATIVE: lag will grow at "+fmt(-net)+" msg/s.":"."));
       else if(net<=0)out.push("  ⚠ NEVER catches up: consume ("+fmt(consume)+") <= produce ("+fmt(produce)+"), "+(net===0?"lag stays flat — it never shrinks.":"lag grows at "+fmt(-net)+" msg/s ("+fmt(-net*3600)+" msg/hour).")+" Scale consumers (max useful = partition count "+rows.length+"), speed up per-message work, or shed load.");
       else{
         var secs=total/net;
         out.push("  Net drain: "+fmt(net)+" msg/s → time to catch up: "+(secs<90?Math.ceil(secs)+" s":secs<5400?(secs/60).toFixed(1)+" min":(secs/3600).toFixed(2)+" h")+" (assumes rates hold; lag during catch-up still delays newest messages).");
       }
     }
     if(targetMin!==null){
       var need=total/(targetMin*60)+(produce||0);
       out.push("  To catch up within "+targetMin+" min: consume rate must be >= "+Math.ceil(need).toLocaleString("en-US")+" msg/s"+(produce!==null?" (incl. keeping up with produce "+fmt(produce)+")":" (produce rate not given — add it, real requirement is higher)")+".");
       if(consume!==null)out.push("  Current consume "+fmt(consume)+" msg/s is "+(consume>=need?"enough.":"SHORT by "+fmt(need-consume)+" msg/s ("+(need/consume).toFixed(2)+"x current)."));
     }
   }
   out.push("",total===0&&!ahead.length?"Consumers are fully caught up.":
     total===0?"Total lag reads 0 only because ahead-of-end partitions were clamped — see the warning above.":
     total>warn?"Action: lag is above threshold — scale consumers (up to the partition count), check for a poison message on the worst partition, and verify the consumer isn't stuck on one slow downstream call.":
     "Lag exists but is under threshold — watch the trend, not the snapshot.");
   return out.join("\n");
 }});
