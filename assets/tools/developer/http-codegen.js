/* Stackpile tool: http-codegen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("http-codegen",{id:"http-codegen",cat:"Developer",name:"HTTP Request Code Generator (fetch · Axios · HTTPie · cURL)",desc:"Write a request once — method and URL on the first line, headers below, a blank line, then the body — and get the same call as fetch(), Axios, HTTPie and cURL code, ready to paste. The converter sibling of the cURL Generator.",
 sample:"POST https://api.example.com/v1/users\nContent-Type: application/json\nX-Api-Key: demo-key\n\n{\"name\": \"Asha\", \"role\": \"data-engineer\"}",
 run:function(inp){
   var lines=inp.replace(/\r\n/g,"\n").split("\n");
   var first=(lines[0]||"").trim();var m=first.match(/^([A-Za-z]+)\s+(https?:\/\/\S+)$/);
   if(!m)throw new Error("First line must look like: POST https://api.example.com/path");
   var method=m[1].toUpperCase(),url=m[2],headers={},bodyLines=[],inBody=false;
   for(var i=1;i<lines.length;i++){
     var ln=lines[i];
     if(!ln.trim()){inBody=true;continue;}
     if(!inBody){var hm=ln.match(/^([^:]+):\s*(.*)$/);if(hm)headers[hm[1].trim()]=hm[2].trim();else throw new Error("Header line not understood: "+ln);}
     else bodyLines.push(ln);
   }
   var body=bodyLines.join("\n").trim();
   var hkeys=Object.keys(headers);
   var hObj=hkeys.length?"{"+hkeys.map(function(k){return JSON.stringify(k)+": "+JSON.stringify(headers[k]);}).join(", ")+"}":null;
   var fetchParts=["method: "+JSON.stringify(method)];if(hObj)fetchParts.push("headers: "+hObj);if(body)fetchParts.push("body: "+(headers["Content-Type"]&&headers["Content-Type"].indexOf("json")>=0?"JSON.stringify("+body+")":JSON.stringify(body)));
   var fetchCode="const res = await fetch("+JSON.stringify(url)+", {\n  "+fetchParts.join(",\n  ")+"\n});\nconst data = await res.json();";
   var axiosCfg=["method: "+JSON.stringify(method),"url: "+JSON.stringify(url)];if(hObj)axiosCfg.push("headers: "+hObj);if(body)axiosCfg.push("data: "+body);
   var axiosCode="const { data } = await axios({\n  "+axiosCfg.join(",\n  ")+"\n});";
   var httpie="http "+method+" "+url+hkeys.map(function(k){return " "+k+":"+JSON.stringify(headers[k]);}).join("")+(body?" "+body.replace(/\n/g," "):"");
   var curl="curl -X "+method+" "+JSON.stringify(url)+hkeys.map(function(k){return " \\\n  -H "+JSON.stringify(k+": "+headers[k]);}).join("")+(body?" \\\n  -d "+JSON.stringify(body):"");
   return ["--- fetch() ---",fetchCode,"","--- Axios ---",axiosCode,"","--- HTTPie ---",httpie,"","--- cURL ---",curl].join("\n");
 }});
