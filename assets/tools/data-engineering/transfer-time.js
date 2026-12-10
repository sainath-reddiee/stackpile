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
 +'<div><label class="f" for="dtBwUnit">Speed unit</label><select id="dtBwUnit"><option value="1000000" selected>Mbps</option><option value="1000000000">Gbps</option><option value="8000000">MB/s</option><option value="8000000000">GB/s</option></select></div></div>',
 run:function(){
   function num(id,def){var el=$(id);var v=el?parseFloat(el.value):NaN;return isFinite(v)?v:def;}
   function fmtDur(sec){if(!isFinite(sec))return "—";if(sec<1)return sec.toFixed(2)+" seconds";var d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=Math.floor(sec%60);var parts=[];if(d)parts.push(d+"d");if(h)parts.push(h+"h");if(m)parts.push(m+"m");if(s||!parts.length)parts.push(s+"s");return parts.join(" ")+"  ("+Math.round(sec).toLocaleString("en-US")+" seconds)";}
   function fmtBytes(b){var u=["B","KB","MB","GB","TB","PB"],i=0;while(b>=1000&&i<u.length-1){b/=1000;i++;}return b.toLocaleString("en-US",{maximumFractionDigits:2})+" "+u[i];}
   var mode=($("dtMode")&&$("dtMode").value)||"size";
   var eff=num("dtEff",80);if(eff<=0||eff>100)throw new Error("Efficiency must be between 1 and 100%.");
   var bytes,rows=num("dtRows",0),rowBytes=num("dtRowBytes",0);
   if(mode==="rows"){if(rows<=0||rowBytes<=0)throw new Error("Enter the row count and the average row size in bytes.");bytes=rows*rowBytes;}
   else{var sz=num("dtSize",0),su=num("dtSizeUnit",1000000000);if(sz<=0)throw new Error("Enter the data size.");bytes=sz*su;}
   var bw=num("dtBw",0),bu=num("dtBwUnit",1000000);if(bw<=0)throw new Error("Enter the link speed.");
   var bwLabels={"1000000":"Mbps","1000000000":"Gbps","8000000":"MB/s","8000000000":"GB/s"};
   var bps=bw*bu,bits=bytes*8,raw=bits/bps,real=raw/(eff/100);
   var done=new Date(Date.now()+real*1000);
   var out=["Data to move: "+fmtBytes(bytes)+(mode==="rows"?"  ("+rows.toLocaleString("en-US")+" rows × "+rowBytes.toLocaleString("en-US")+" B each)":""),
   "Link: "+bw.toLocaleString("en-US")+" "+(bwLabels[String(bu)]||"bps")+" at "+eff+"% efficiency → effective "+fmtBytes(bps*(eff/100)/8)+"/s",
   "",
   "At raw line rate (100%):  "+fmtDur(raw),
   "At "+eff+"% efficiency:      "+fmtDur(real),
   "Starting now, it finishes around: "+done.toLocaleString("en-US",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})];
   if(mode==="rows")out.push("Effective rate: "+Math.round(rows/real).toLocaleString("en-US")+" rows/second");
   out.push("","The same job at "+eff+"% efficiency on other links:");
   [[10,"10 Mbps"],[50,"50 Mbps"],[100,"100 Mbps"],[500,"500 Mbps"],[1000,"1 Gbps"],[2500,"2.5 Gbps"],[5000,"5 Gbps"],[10000,"10 Gbps"],[25000,"25 Gbps"],[40000,"40 Gbps"],[100000,"100 Gbps"]].forEach(function(r){
     out.push("  "+r[1]+":  "+fmtDur(bits/(r[0]*1000000)/(eff/100)));
   });
   out.push("","Sizes and speeds use decimal units (1 GB = 1,000 MB, 1 Gbps = 1,000 Mbps), the way storage vendors and networks quote them. Parallel streams, compression and per-file overhead move the real number — that is what the efficiency setting is for.");
   return out.join("\n");
 }});
