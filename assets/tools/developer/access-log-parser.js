/* Stackpile tool: access-log-parser (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("access-log-parser",{id:"access-log-parser",cat:"Developer",name:"Access Log Parser (Apache / Nginx)",desc:"Turn raw access-log lines into answers: requests by status class, the top paths and IPs, methods, bytes served, the busiest minutes, and the lines that did not parse — or export every line as JSON or CSV records for your own analysis. Common and combined log formats are recognised; the request line is split into method, path and protocol for you.",
 sample:'127.0.0.1 - - [09/Dec/2026:10:15:01 +0530] "GET /api/orders HTTP/1.1" 200 2314 "-" "Mozilla/5.0"\n10.0.0.8 - asha [09/Dec/2026:10:15:03 +0530] "POST /api/orders HTTP/1.1" 201 512 "https://app.example.com/cart" "Mozilla/5.0"\n10.0.0.9 - - [09/Dec/2026:10:15:20 +0530] "GET /api/orders/991 HTTP/1.1" 404 153 "-" "curl/8.0"\n127.0.0.1 - - [09/Dec/2026:10:16:02 +0530] "GET /health HTTP/1.1" 200 12 "-" "kube-probe/1.28"\n10.0.0.8 - asha [09/Dec/2026:10:16:40 +0530] "GET /api/orders HTTP/1.1" 500 0 "-" "Mozilla/5.0"',
 extras:'<label class="f" for="alpMode">Output</label><select id="alpMode"><option value="summary">Summary report</option><option value="json">JSON records</option><option value="csv">CSV records</option></select>',
 run:function(inp){
   var mode=($("alpMode")&&$("alpMode").value)||"summary";
   var re=/^(\S+)\s+(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+"([^"]*)"\s+(\d{3})\s+(\S+)(?:\s+"([^"]*)"\s+"([^"]*)")?/;
   var recs=[],bad=[];
   inp.split("\n").forEach(function(line,idx){
     var L=line.trim();if(!L)return;
     var m=re.exec(L);
     if(!m){bad.push(idx+1);return;}
     var req=m[5].split(/\s+/);
     recs.push({ip:m[1],user:m[3]==="-"?null:m[3],time:m[4],method:req[0]||null,path:req[1]||null,protocol:req[2]||null,status:+m[6],bytes:m[7]==="-"?0:(parseInt(m[7],10)||0),referer:m[8]||null,agent:m[9]||null});
   });
   if(!recs.length)throw new Error("No lines parsed as access-log entries — expected the common/combined format: host ident user [time] \"request\" status bytes.");
   if(mode==="json")return JSON.stringify(recs,null,2);
   if(mode==="csv"){
     var keys=["ip","user","time","method","path","protocol","status","bytes","referer","agent"];
     return [keys.join(",")].concat(recs.map(function(r){return keys.map(function(k){return csvEscape(r[k]===null?"":r[k]);}).join(",");})).join("\n");
   }
   function top(map,n){return Object.keys(map).map(function(k){return [k,map[k]];}).sort(function(a,b){return b[1]-a[1];}).slice(0,n);}
   var byStatus={},byClass={},byPath={},byIp={},byMethod={},byMinute={},bytes=0;
   recs.forEach(function(r){
     byStatus[r.status]=(byStatus[r.status]||0)+1;
     var cls=Math.floor(r.status/100)+"xx";byClass[cls]=(byClass[cls]||0)+1;
     if(r.path)byPath[r.path]=(byPath[r.path]||0)+1;
     byIp[r.ip]=(byIp[r.ip]||0)+1;
     if(r.method)byMethod[r.method]=(byMethod[r.method]||0)+1;
     var min=r.time.slice(0,17);byMinute[min]=(byMinute[min]||0)+1;
     bytes+=r.bytes;
   });
   var errRate=((byClass["4xx"]||0)+(byClass["5xx"]||0))/recs.length*100;
   var out=["Requests parsed: "+recs.length+" · Bytes served: "+bytes.toLocaleString()+" · Error rate (4xx+5xx): "+errRate.toFixed(1)+"%"];
   if(bad.length)out.push("Unparsed lines: "+bad.length+" (lines "+bad.slice(0,10).join(", ")+(bad.length>10?", …":"")+") — a custom log_format is the usual cause.");
   out.push("","By status class: "+Object.keys(byClass).sort().map(function(k){return k+" "+byClass[k];}).join(" · "));
   out.push("By status: "+Object.keys(byStatus).sort().map(function(k){return k+" ×"+byStatus[k];}).join(" · "));
   out.push("By method: "+Object.keys(byMethod).map(function(k){return k+" "+byMethod[k];}).join(" · "));
   out.push("","Top paths:");
   top(byPath,10).forEach(function(p){out.push("  "+p[1]+"×  "+p[0]);});
   out.push("","Top client IPs:");
   top(byIp,10).forEach(function(p){out.push("  "+p[1]+"×  "+p[0]);});
   var mins=top(byMinute,5);
   if(mins.length){out.push("","Busiest minutes:");mins.forEach(function(p){out.push("  "+p[1]+"×  "+p[0]);});}
   out.push("","Time span: "+recs[0].time+" → "+recs[recs.length-1].time);
   return out.join("\n");
 }});
