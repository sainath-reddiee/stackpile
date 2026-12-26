/* Stackpile tool: transfer-time (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("transfer-time",{id:"transfer-time",cat:"Data Engineering",name:"Data Transfer Time Calculator",desc:"How long a copy, migration or replication job actually takes: enter the data size — or rows × average row size — and the real link speed, allow for protocol overhead, and see the transfer time plus the same job priced across common bandwidths.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="dtMode">Size given as</label><select id="dtMode"><option value="size" selected>Total data size</option><option value="rows">Rows × average row size</option></select></div>'
 +'<div><label class="f" for="dtEff">Efficiency % (100 = raw line rate; 70–85 is realistic once protocol overhead, TLS and small files bite)</label><input type="number" id="dtEff" value="80" min="1" max="100"></div></div>'
 +'<div class="row"><div><label class="f" for="dtSize">Data size</label><input type="number" id="dtSize" value="500" min="0" step="any"></div>'
 +'<div><label class="f" for="dtSizeUnit">Size unit</label><select id="dtSizeUnit"><option value="1000000">MB</option><option value="1000000000" selected>GB</option><option value="1000000000000">TB</option><option value="1000000000000000">PB</option></select></div></div>'
 +'<div class="row"><div><label class="f" for="dtRows">Rows</label><input type="number" id="dtRows" value="100000000" min="0" step="any"></div>'
 +'<div><label class="f" for="dtRowBytes">Average row size (bytes)</label><input type="number" id="dtRowBytes" value="1024" min="0" step="any"></div></div>'
 +'<div class="row"><div><label class="f" for="dtBw">Link speed</label><input type="number" id="dtBw" value="100" min="0" step="any"></div>'
 +'<div><label class="f" for="dtBwUnit">Speed unit</label><select id="dtBwUnit"><option value="1000000" selected>Mbps</option><option value="1000000000">Gbps</option><option value="8000000">MB/s</option><option value="8000000000">GB/s</option></select></div></div>'
 +'<div class="row"><div><label class="f" for="dtParallel">Parallel streams</label><input type="number" id="dtParallel" value="8"></div>'
 +'<div><label class="f" for="dtRtt">Round-trip latency (ms, 0 = ignore)</label><input type="number" id="dtRtt" value="20"></div>'
 +'<div><label class="f" for="dtWindowKB">TCP window per stream (KB)</label><input type="number" id="dtWindowKB" value="1024"></div></div>'
 +'<div class="row"><div><label class="f" for="dtFiles">File count</label><input type="number" id="dtFiles" value="1000"></div>'
 +'<div><label class="f" for="dtFileMs">Per-file overhead (ms: open/list/checksum)</label><input type="number" id="dtFileMs" value="5"></div>'
 +'<div><label class="f" for="dtCompression">Compression saving % (0 = none)</label><input type="number" id="dtCompression" value="0"></div></div>'
 +'<div class="row"><div><label class="f" for="dtSrcCap">Source read cap (Mbps, 0 = none)</label><input type="number" id="dtSrcCap" value="0"></div>'
 +'<div><label class="f" for="dtSinkCap">Sink write cap (Mbps, 0 = none)</label><input type="number" id="dtSinkCap" value="0"></div>'
 +'<div><label class="f" for="dtDeadlineHrs">Deadline (hours, 0 = none)</label><input type="number" id="dtDeadlineHrs" value="0"></div></div>'
 +'<div class="row"><div><label class="f" for="dtEgressRate">Egress $ / GB</label><input type="number" id="dtEgressRate" value="0.09" step="0.01"></div>'
 +'<div><label class="f" for="dtManagedRate">Managed transfer $ / GB (0 = n/a)</label><input type="number" id="dtManagedRate" value="0" step="0.01"></div>'
 +'<div><label class="f" for="dtDeviceDays">Offline device total days (ship+load, assumption)</label><input type="number" id="dtDeviceDays" value="7"></div></div>'
 +'<div class="row"><div><label class="f" for="dtDeviceCost">Offline device cost $ (assumption)</label><input type="number" id="dtDeviceCost" value="300"></div></div>',
 run:function(inp){
   function rawOf(id){var el=$(id);return el?String(el.value).trim():null;}
   function num(id,label,min,max,integer,def){
     var raw=rawOf(id);
     if(raw===null||raw===""){if(def!==undefined)return def;raw="";}
     if(!/^-?\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a plain number — got '"+(raw||"(empty)")+"'. Refusing to guess from garbage like '100junk'.");
     var v=parseFloat(raw);
     if(integer&&!Number.isInteger(v))throw new Error(label+" must be a whole number — got "+raw+".");
     if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+raw+".");
     return v;
   }
   function sel(id,def,allowed,label){var raw=rawOf(id);var v=(raw===null||raw==="")?def:raw;
     if(allowed.indexOf(v)<0)throw new Error(label+" '"+v+"' is not one of: "+allowed.join(", ")+".");return v;}
   function fmtDur(sec){if(!isFinite(sec))return "—";if(sec<1)return sec.toFixed(2)+" seconds";var d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=Math.floor(sec%60);var parts=[];if(d)parts.push(d+"d");if(h)parts.push(h+"h");if(m)parts.push(m+"m");if(s||!parts.length)parts.push(s+"s");return parts.join(" ")+"  ("+Math.round(sec).toLocaleString("en-US")+" seconds)";}
   function fmtBytes(b){var u=["B","KB","MB","GB","TB","PB"],i=0;while(b>=1000&&i<u.length-1){b/=1000;i++;}return b.toLocaleString("en-US",{maximumFractionDigits:2})+" "+u[i];}
   function fmt(x){return (Math.round(x*100)/100).toLocaleString("en-US");}
   var __note="",__ovBytes=null,__ovBps=null,__ovEff=null;
   var __raw=String(inp==null?"":inp).trim();
   if(__raw){
     var __kv={};__raw.split(/[\s,;]+/).forEach(function(tok){var m=tok.match(/^([a-z_]+)=(-?[\d.]+)$/i);if(m)__kv[m[1].toLowerCase()]=parseFloat(m[2]);});
     var __szM=__raw.match(/([\d,]+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|KB|MB|GB|TB|PB)\b/i);
     var __bwM=__raw.match(/([\d,]+(?:\.\d+)?)\s*(Mbps|Gbps|MB\/s|GB\/s|Mb\/s|Gb\/s)\b/i);
     if(__kv.size_gb!==undefined)__ovBytes=__kv.size_gb*1e9;
     else if(__kv.size_tb!==undefined)__ovBytes=__kv.size_tb*1e12;
     else if(__kv.size_mb!==undefined)__ovBytes=__kv.size_mb*1e6;
     else if(__szM)__ovBytes=parseFloat(__szM[1].replace(/,/g,""))*{KB:1e3,KIB:1024,MB:1e6,MIB:1048576,GB:1e9,GIB:1073741824,TB:1e12,TIB:1099511627776,PB:1e15,PIB:1125899906842624}[__szM[2].toUpperCase()];
     if(__kv.bandwidth_mbps!==undefined)__ovBps=__kv.bandwidth_mbps*1e6;
     else if(__kv.bandwidth_gbps!==undefined)__ovBps=__kv.bandwidth_gbps*1e9;
     else if(__bwM)__ovBps=parseFloat(__bwM[1].replace(/,/g,""))*({mbps:1e6,gbps:1e9,"mb/s":8e6,"gb/s":8e9,"mb/s2":0}[__bwM[2].toLowerCase()]||(/MB\/s/.test(__bwM[2])?8e6:/GB\/s/.test(__bwM[2])?8e9:1e6));
     if(__kv.efficiency_pct!==undefined)__ovEff=__kv.efficiency_pct;
     if(__ovBytes===null&&__ovBps===null)
       throw new Error("Could not read transfer figures from text input — it is NOT ignored. Use the form fields, or text like: 500 GB over 100 Mbps (or size_gb=500 bandwidth_mbps=100).");
     if(__ovBytes!==null&&!(__ovBytes>0))throw new Error("Data size from text input must be above zero.");
     if(__ovBps!==null&&!(__ovBps>0))throw new Error("Link speed from text input must be above zero.");
     __note="Detected: text input overrides form fields ("+(__ovBytes!==null?"size="+fmtBytes(__ovBytes):"")+(__ovBps!==null?(__ovBytes!==null?", ":"")+"link="+(Math.round(__ovBps/1e4)/100)+" Mbps":"")+").\n";
   }
   var mode=__ovBytes!==null?"size":sel("dtMode","size",["size","rows"],"Size given as");
   var eff=__ovEff!==null?__ovEff:num("dtEff","Efficiency %",0.01,100,false); if(eff<0.01||eff>100)throw new Error("Efficiency % must be between 0.01 and 100 — got "+eff+".");
   var bytes,rows=0,rowBytes=0;
   if(mode==="rows"){
     rows=num("dtRows","Rows",1,1e15,true);rowBytes=num("dtRowBytes","Average row size (bytes)",0.01,1e9,false);
     bytes=rows*rowBytes;
   }else{
     var sz=num("dtSize","Data size",0.000001,1e9,false);
     var su=num("dtSizeUnit","Size unit",1,1e15,false,1e9);
     if([1e6,1e9,1e12,1e15].indexOf(su)<0)throw new Error("Size unit must be MB, GB, TB or PB.");
     bytes=sz*su;
   }
   if(__ovBytes!==null)bytes=__ovBytes;
   var bw=num("dtBw","Link speed",0.000001,1e9,false);
   var bu=num("dtBwUnit","Speed unit",1,1e12,false,1e6);
   var bwLabels={"1000000":"Mbps","1000000000":"Gbps","8000000":"MB/s","8000000000":"GB/s"};
   if(!(String(bu) in bwLabels))throw new Error("Speed unit must be Mbps, Gbps, MB/s or GB/s.");
   var parallel=num("dtParallel","Parallel streams",1,10000,true,1);
   var rtt=num("dtRtt","Round-trip latency (ms)",0,100000,false,0);
   var windowKB=num("dtWindowKB","TCP window per stream (KB)",1,1048576,false,1024);
   var files=num("dtFiles","File count",1,1e12,true,1);
   var fileMs=num("dtFileMs","Per-file overhead (ms)",0,60000,false,0);
   var compression=num("dtCompression","Compression saving %",0,99.99,false,0);
   var srcCap=num("dtSrcCap","Source read cap (Mbps)",0,1e9,false,0);
   var sinkCap=num("dtSinkCap","Sink write cap (Mbps)",0,1e9,false,0);
   var deadlineHrs=num("dtDeadlineHrs","Deadline (hours)",0,1e6,false,0);
   var egressRate=num("dtEgressRate","Egress $ / GB",0,1000,false,0);
   var managedRate=num("dtManagedRate","Managed transfer $ / GB",0,1000,false,0);
   var deviceDays=num("dtDeviceDays","Offline device total days",0.01,3650,false,7);
   var deviceCost=num("dtDeviceCost","Offline device cost $",0,1e9,false,300);
   var wireBytes=bytes*(1-compression/100);
   var linkBps=__ovBps!==null?__ovBps:bw*bu;
   // Bandwidth-delay product: one stream cannot exceed window/RTT.
   var perStreamCap=rtt>0?(windowKB*1000*8)/(rtt/1000):Infinity;
   var caps=[["link",linkBps],["parallel streams × window/RTT",parallel*perStreamCap]];
   if(srcCap>0)caps.push(["source read cap",srcCap*1e6]);
   if(sinkCap>0)caps.push(["sink write cap",sinkCap*1e6]);
   caps.sort(function(a,b){return a[1]-b[1];});
   var bottleneck=caps[0],bps=bottleneck[1];
   var bits=wireBytes*8,raw=bits/bps,real=raw/(eff/100);
   var fileOverheadSec=files*fileMs/1000/parallel;
   var totalSec=real+fileOverheadSec;
   var done=new Date(Date.now()+totalSec*1000);
   var out=["Data to move: "+fmtBytes(bytes)+(mode==="rows"?"  ("+rows.toLocaleString("en-US")+" rows × "+rowBytes.toLocaleString("en-US")+" B each)":"")+(compression>0?" → "+fmtBytes(wireBytes)+" on the wire after "+compression+"% compression saving":""),
   "Link: "+(__ovBps!==null?fmt(__ovBps/1e6)+" Mbps":bw.toLocaleString("en-US")+" "+bwLabels[String(bu)])+" at "+eff+"% efficiency → effective "+fmtBytes(bps*(eff/100)/8)+"/s",
   "Bottleneck: "+bottleneck[0]+" at "+fmt(bps/1e6)+" Mbps"+(rtt>0?" (per-stream cap "+fmt(perStreamCap/1e6)+" Mbps = "+windowKB+" KB window ÷ "+rtt+" ms RTT; "+parallel+" stream(s) → "+fmt(parallel*perStreamCap/1e6)+" Mbps)":"")+".",
   "",
   "At raw line rate (100%):  "+fmtDur(raw),
   "At "+eff+"% efficiency:      "+fmtDur(real)];
   if(fileOverheadSec>0)out.push("Per-file overhead: "+files.toLocaleString("en-US")+" files × "+fileMs+" ms ÷ "+parallel+" streams = "+fmtDur(fileOverheadSec)+" (small files kill throughput — tar/compact first if this dominates).");
   out.push("Total estimated time: "+fmtDur(totalSec),
   isNaN(done.getTime())?"Starting now, it finishes around: beyond any representable date ("+fmtDur(totalSec)+" — check the size/link units)":"Starting now, it finishes around: "+done.toLocaleString("en-US",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}));
   if(mode==="rows")out.push("Effective rate: "+Math.round(rows/totalSec).toLocaleString("en-US")+" rows/second");
   if(deadlineHrs>0){
     var avail=deadlineHrs*3600-fileOverheadSec;
     if(avail<=0)out.push("⚠ Deadline "+deadlineHrs+" h is shorter than per-file overhead alone ("+fmtDur(fileOverheadSec)+") — reduce file count or parallelise metadata ops.");
     else{
       var needMbps=bits/(avail*(eff/100))/1e6;
       out.push("Deadline "+deadlineHrs+" h: needs ≥"+fmt(needMbps)+" Mbps effective bottleneck — "+(totalSec<=deadlineHrs*3600?"✓ met at current settings ("+fmtDur(totalSec)+").":"✗ MISSED at current settings ("+fmtDur(totalSec)+"); raise link/parallelism/compression or cut data."));
     }
   }
   var gbWire=wireBytes/1e9;
   out.push("",
     "Cost comparison (assumptions labelled, edit the rates):",
     "  Network egress: "+fmt(gbWire)+" GB × $"+egressRate+"/GB = $"+fmt(gbWire*egressRate)+" + your link already paid for. Time "+fmtDur(totalSec)+".");
   if(managedRate>0)out.push("  Managed transfer service: "+fmt(gbWire)+" GB × $"+managedRate+"/GB = $"+fmt(gbWire*managedRate)+" — buys operations/reliability, not physics: same bottleneck math applies.");
   var deviceSec=deviceDays*86400;
   var breakEvenBytes=(bps*(eff/100)*deviceSec/8)/Math.max(0.0001,(1-compression/100));
   out.push("  Offline device (Snowball-style): $"+fmt(deviceCost)+" and ~"+deviceDays+" days door-to-door (assumption) — "+(totalSec>deviceSec?"FASTER than network here.":"slower than network here.")+" Break-even ≈ "+fmtBytes(breakEvenBytes)+": above that, shipping disks beats this link on time; below it, network wins. Device cost vs egress: egress alone exceeds device cost above "+(egressRate>0?fmtBytes(deviceCost/egressRate*1e9):"— (egress rate is $0)")+".");
   out.push("","The same job at "+eff+"% efficiency on other links (ignoring caps/overhead):");
   [[10,"10 Mbps"],[50,"50 Mbps"],[100,"100 Mbps"],[500,"500 Mbps"],[1000,"1 Gbps"],[2500,"2.5 Gbps"],[5000,"5 Gbps"],[10000,"10 Gbps"],[25000,"25 Gbps"],[40000,"40 Gbps"],[100000,"100 Gbps"]].forEach(function(r){
     out.push("  "+r[1]+":  "+fmtDur(bits/(r[0]*1000000)/(eff/100)));
   });
   out.push("","Sizes and speeds use decimal units (1 GB = 1,000 MB, 1 Gbps = 1,000 Mbps), the way storage vendors and networks quote them. Efficiency, window/RTT, per-file overhead and device days/cost are stated assumptions — measure a 1% pilot transfer and calibrate before committing to a migration window.");
   return __note+out.join("\n");
 }});
