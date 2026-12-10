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
     var lag=Math.max(0,end-cur); total+=lag;
     if(lag>max.lag)max={p:p[0],lag:lag};
     rows.push({p:p[0],cur:cur,end:end,lag:lag});
   });
   if(!rows.length)throw new Error("Add at least one partition line.");
   var out=["Partition | Current | End | Lag | Status"];
   rows.forEach(function(r){out.push("  "+r.p+" | "+r.cur.toLocaleString()+" | "+r.end.toLocaleString()+" | "+r.lag.toLocaleString()+" | "+(r.lag>warn?"OVER THRESHOLD":"ok"));});
   out.push("","Total lag: "+total.toLocaleString()+" messages across "+rows.length+" partition(s)");
   out.push("Worst partition: "+max.p+" ("+max.lag.toLocaleString()+")");
   out.push(total===0?"Consumers are fully caught up.":total>warn?"Action: lag is above threshold — scale consumers (up to the partition count), check for a poison message on the worst partition, and verify the consumer isn't stuck on one slow downstream call.":"Lag exists but is under threshold — watch the trend, not the snapshot.");
   return out.join("\n");
 }});
