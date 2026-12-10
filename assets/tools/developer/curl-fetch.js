/* Stackpile tool: curl-fetch (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("curl-fetch",{id:"curl-fetch",cat:"Developer",name:"cURL → fetch() Converter",desc:"Turn a cURL command into JavaScript fetch() code — API debugging without rewriting by hand.",
 sample:"curl -X POST https://api.example.com/orders -H \"Content-Type: application/json\" -d '{\"a\":1}'",
 run:function(inp){
   var s=inp.trim().replace(/^curl\s+/,"").replace(/\\\n/g," ");
   var urlM=s.match(/https?:\/\/[^\s'"]+/);if(!urlM)throw new Error("No URL found in that cURL command.");
   var method=(s.match(/-X\s+(\w+)/)||[])[1]||(/-d\s|--data/.test(s)?"POST":"GET");
   var headers={},hm,re=/(?:-H|--header)\s+(["'])(.*?)\1/g;while((hm=re.exec(s))!==null){var p=hm[2].split(":");headers[p[0].trim()]=p.slice(1).join(":").trim();}
   var dataM=s.match(/(?:-d|--data|--data-raw|--data-binary)\s+(["'])([\s\S]*?)\1/);
   var opts=["method: '"+method+"'"];
   if(Object.keys(headers).length)opts.push("headers: "+JSON.stringify(headers,null,2).replace(/\n/g,"\n    "));
   if(dataM){var raw=dataM[2],isJson=false;try{JSON.parse(raw);isJson=true;}catch(e){}opts.push(isJson?"body: JSON.stringify("+raw+")":"body: "+JSON.stringify(raw));}
   return "fetch('"+urlM[0]+"', {\n    "+opts.join(",\n    ")+"\n})\n  .then(r => r.json())\n  .then(console.log);";
 }});
