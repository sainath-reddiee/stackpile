/* Stackpile tool: openapi-viewer (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("openapi-viewer",{id:"openapi-viewer",cat:"Developer",name:"OpenAPI / Swagger Viewer",desc:"Paste an OpenAPI 3.x or Swagger 2.0 spec (JSON or YAML) and get the human view: title, version, servers and every endpoint with its parameters and response codes — no upload, no account, the spec is parsed in this tab.",
 sample:'{"openapi":"3.0.3","info":{"title":"Orders API","version":"1.4.0"},"servers":[{"url":"https://api.example.com/v1"}],"paths":{"/orders":{"get":{"summary":"List orders","parameters":[{"name":"status","in":"query","required":false,"schema":{"type":"string"}},{"name":"limit","in":"query","schema":{"type":"integer"}}],"responses":{"200":{"description":"OK"},"401":{"description":"Unauthorised"}}},"post":{"summary":"Create an order","requestBody":{"content":{"application/json":{}}},"responses":{"201":{"description":"Created"}}}},"/orders/{id}":{"get":{"summary":"Get one order","parameters":[{"name":"id","in":"path","required":true,"schema":{"type":"string"}}],"responses":{"200":{"description":"OK"},"404":{"description":"Not found"}}}}}}',
 run:function(inp){
   var spec=null;
   var s=inp.trim();if(!s)throw new Error("Paste an OpenAPI or Swagger spec first (JSON or YAML).");
   try{spec=JSON.parse(s);}catch(e){
     if(typeof SPX!=="undefined"&&SPX.parseYAML){try{spec=SPX.parseYAML(s);}catch(e2){throw new Error("Could not parse that as JSON or YAML: "+e2.message);}}
     else throw new Error("That is not valid JSON: "+e.message);
   }
   if(!spec||typeof spec!=="object"||!spec.paths)throw new Error("Parsed, but there is no 'paths' object — is this an OpenAPI / Swagger document?");
   var info=spec.info||{};
   var out=[(info.title||"Untitled API")+"  "+(info.version?"v"+info.version:""),"Spec: "+(spec.openapi?"OpenAPI "+spec.openapi:"Swagger "+(spec.swagger||"?"))];
   var servers=spec.servers||(spec.host?[{url:(spec.schemes?spec.schemes[0]:"https")+"://"+spec.host+(spec.basePath||"")}]:[]);
   if(servers.length)out.push("Servers: "+servers.map(function(x){return x.url;}).join(", "));
   if(info.description)out.push("",String(info.description).slice(0,300));
   var methods=["get","post","put","patch","delete","head","options"];
   var count=0;
   Object.keys(spec.paths).forEach(function(path){
     var item=spec.paths[path]||{};
     methods.forEach(function(m){
       var op=item[m];if(!op)return;count++;
       out.push("",m.toUpperCase()+" "+path+(op.summary?" — "+op.summary:""));
       if(op.operationId)out.push("   operationId: "+op.operationId);
       var params=(item.parameters||[]).concat(op.parameters||[]);
       params.forEach(function(p){
         var t=(p.schema&&p.schema.type)||p.type||"";
         out.push("   · "+p.name+" ("+p.in+(p.required?", required":"")+(t?", "+t:"")+")"+(p.description?" — "+p.description:""));
       });
       if(op.requestBody)out.push("   · request body: "+Object.keys((op.requestBody.content)||{}).join(", ")||"   · request body");
       var resps=op.responses||{};
       var codes=Object.keys(resps);
       if(codes.length)out.push("   → "+codes.map(function(c){return c+" "+((resps[c]&&resps[c].description)||"");}).join(" · "));
     });
   });
   out.push("",""+count+" endpoint(s) across "+Object.keys(spec.paths).length+" path(s).");
   return out.join("\n");
 }});
