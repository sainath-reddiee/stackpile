/* Stackpile tool: kafka-lag (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-lag",{id:"kafka-lag",cat:"Data Engineering",name:"Kafka Consumer Lag Calculator",desc:"Paste partition offsets (partition | current | end) and get per-partition and total lag, with the partitions breaching your threshold flagged — lag is the number that decides whether consumers keep up.",
 sample:"0 | 182340 | 182340\n1 | 171002 | 179550\n2 | 165430 | 181204\n3 | 180011 | 180050",
 extras:'<label class="f" for="klWarn">Lag warning threshold (messages)</label><input type="number" id="klWarn" value="10000">',
 run:function(inp){
   var warn=parseInt(($("klWarn")&&$("klWarn").value)||"10000",10)||10000;
   var rows=[],total=0,max={p:"-",lag:-1};
   inp.split("\n").forEach(function(l){
     if(!l.trim())return;
     var p=l.split("|").map(function(x){return x.trim();});
     if(p.length<3)throw new Error("Each line: partition | current offset | end offset");
     var cur=parseFloat(p[1]),end=parseFloat(p[2]);
     if(isNaN(cur)||isNaN(end))throw new Error("Offsets must be numbers: "+l);
     var rawLag=end-cur,lag=Math.max(0,rawLag); total+=lag;
     if(lag>max.lag)max={p:p[0],lag:lag};
     rows.push({p:p[0],cur:cur,end:end,lag:lag,rawLag:rawLag});
   });
   if(!rows.length)throw new Error("Add at least one partition line.");
   var out=["Partition | Current | End | Lag | Status"];
   rows.forEach(function(r){out.push("  "+r.p+" | "+r.cur.toLocaleString()+" | "+r.end.toLocaleString()+" | "+r.lag.toLocaleString()+" | "+(r.rawLag<0?"⚠ CURRENT AHEAD OF END by "+Math.abs(r.rawLag).toLocaleString()+" — offset reset, truncation or wrong topic/partition; lag is not really 0":r.lag>warn?"OVER THRESHOLD":"ok"));});
   out.push("","Total lag: "+total.toLocaleString()+" messages across "+rows.length+" partition(s)");
   out.push("Worst partition: "+max.p+" ("+max.lag.toLocaleString()+")");
   var ahead=rows.filter(function(r){return r.rawLag<0;});
   if(ahead.length)out.push("⚠ "+ahead.length+" partition(s) report current offset ahead of end offset. That state means offsets were reset, the topic was truncated/recreated, or these numbers come from different topics — investigate before trusting the total.");
   out.push(total===0&&!ahead.length?"Consumers are fully caught up.":total===0?"Total lag reads 0 only because ahead-of-end partitions were clamped — see the warning above.":total>warn?"Action: lag is above threshold — scale consumers (up to the partition count), check for a poison message on the worst partition, and verify the consumer isn't stuck on one slow downstream call.":"Lag exists but is under threshold — watch the trend, not the snapshot.");
   return out.join("\n");
 }});
