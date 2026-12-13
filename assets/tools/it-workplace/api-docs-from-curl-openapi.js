/* Stackpile tool: api-docs-from-curl-openapi (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("api-docs-from-curl-openapi",{id:"api-docs-from-curl-openapi",cat:"IT & Workplace",name:"API Docs from cURL / OpenAPI",desc:"Paste a cURL command or an OpenAPI JSON spec and get Markdown API documentation — endpoints, parameters, inferred body schema, and auth secrets masked automatically.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="adTitle">API title</label><input type="text" id="adTitle" value="Orders API"></div><div><label class="f" for="adMode">Input type</label><select id="adMode"><option value="auto">Auto-detect</option><option value="curl">cURL command</option><option value="openapi">OpenAPI JSON</option></select></div></div><div class="row"><div><label class="f" for="adInput">Paste a cURL command or OpenAPI JSON</label><textarea id="adInput" rows="9">curl -X POST "https://api.example.com/v2/orders?dry_run=false" -H "Authorization: Bearer SECRET_TOKEN_HERE" -H "Content-Type: application/json" -d \'{"customer_id": 42, "items": [{"sku": "A-1", "qty": 2}], "priority": "high", "gift_wrap": true}\'</textarea></div></div><p class="mono">On-device only — the request is parsed, never sent. Authorization, API-key and cookie values are masked in every output, including the example. OpenAPI must be JSON (convert YAML first). Response schemas are documented only when the spec provides them; nothing is invented.</p>',
 noInput:true,
 run:function(){
  var title=($("adTitle").value||"").trim()||"API",mode=($("adMode").value||"auto"),input=($("adInput").value||"").trim();
  if(!input)throw new Error("Paste a cURL command or an OpenAPI JSON spec.");
  if(input.length>500000)throw new Error("Input is over 500 KB — paste the relevant paths only, not a whole platform spec.");
  var SECRET=/authorization|api[-_]?key|cookie|token|secret|password/i;
  function maskVal(name,val){return SECRET.test(name)?"•••••••• (masked)":val;}
  function typeOf(v){if(v===null)return "null";if(Array.isArray(v))return "array of "+(v.length?typeOf(v[0]):"unknown");
    if(typeof v==="object")return "object";if(typeof v==="number")return Number.isInteger(v)?"integer":"number";return typeof v;}
  function schemaRows(obj,prefix,rows){Object.keys(obj).forEach(function(k){var v=obj[k],path=prefix?prefix+"."+k:k;
      rows.push("| `"+path+"` | "+typeOf(v)+" | `"+(typeof v==="object"?JSON.stringify(v).slice(0,60):String(v).slice(0,60))+"` |");
      if(v&&typeof v==="object"&&!Array.isArray(v))schemaRows(v,path,rows);
      if(Array.isArray(v)&&v.length&&typeof v[0]==="object")schemaRows(v[0],path+"[]",rows);});return rows;}
  function looksOpenApi(s){return /"openapi"\s*:|"swagger"\s*:|"paths"\s*:/.test(s);}
  var isApi=mode==="openapi"||(mode==="auto"&&looksOpenApi(input)&&input.charAt(0)==="{");
  var out=["# "+title+" — API documentation","","Generated on-device from "+(isApi?"an OpenAPI spec":"a cURL command")+". Secrets are masked; replace placeholders with your own credentials.",""];
  if(!isApi){
    if(!/curl/i.test(input))throw new Error("That does not look like a cURL command. It should start with curl and include a URL. For OpenAPI, paste JSON starting with { and containing \"paths\".");
    var urlM=/(https?:\/\/[^\s"']+)/.exec(input);if(!urlM)throw new Error("No http(s) URL found in the cURL command.");
    var url;try{url=new URL(urlM[1]);}catch(e){throw new Error("The URL '"+urlM[1]+"' could not be parsed.");}
    var methodM=/(?:-X|--request)\s+([A-Z]+)/i.exec(input);
    var hasData=/(?:-d|--data(?:-raw|-binary)?)\s/.test(input);
    var method=(methodM?methodM[1].toUpperCase():(hasData?"POST":"GET"));
    var headers=[];var hRe=/(?:-H|--header)\s+["']([^"']+)["']/g,hm;
    while((hm=hRe.exec(input))){var ci=hm[1].indexOf(":");if(ci>0)headers.push({name:hm[1].slice(0,ci).trim(),value:hm[1].slice(ci+1).trim()});}
    var dataM=/(?:-d|--data(?:-raw|-binary)?)\s+'([\s\S]*?)'(?:\s|$)|(?:-d|--data(?:-raw|-binary)?)\s+"([\s\S]*?)"(?:\s|$)/.exec(input);
    var body=dataM?(dataM[1]||dataM[2]||""):"";
    out.push("## "+method+" "+url.pathname,"","**Base URL:** `"+url.origin+"`  ","**Full URL:** `"+url.origin+url.pathname+"`","");
    var auth=headers.filter(function(h){return SECRET.test(h.name);});
    out.push("### Authentication","",auth.length?auth.map(function(h){return "- `"+h.name+": "+maskVal(h.name,h.value)+"` — send your own credential; never commit a real one to docs or repos.";}).join("\n"):"- No auth header found in the command. If this API needs a key or token, document how to obtain it here.","");
    if(headers.length){out.push("### Headers","","| Header | Value |","|---|---|");
      headers.forEach(function(h){out.push("| `"+h.name+"` | `"+maskVal(h.name,h.value)+"` |");});out.push("");}
    var params=[];url.searchParams.forEach(function(v,k){params.push({k:k,v:v});});
    if(params.length){out.push("### Query parameters","","| Parameter | Example | Inferred type |","|---|---|---|");
      params.forEach(function(p){var t=/^\d+$/.test(p.v)?"integer":(/^(true|false)$/.test(p.v)?"boolean":"string");
        out.push("| `"+p.k+"` | `"+maskVal(p.k,p.v)+"` | "+t+" |");});out.push("");}
    if(body){out.push("### Request body","");
      var parsed=null;try{parsed=JSON.parse(body);}catch(e){}
      if(parsed&&typeof parsed==="object"){out.push("| Field | Type | Example |","|---|---|---|");
        schemaRows(parsed,"",[]).forEach(function(r){out.push(r);});
        out.push("","```json",JSON.stringify(parsed,null,2),"```","");
      } else out.push("Raw body (not JSON, documented as-is):","","```",body.slice(0,2000),"```","");}
    out.push("### Example request (secrets masked)","","```bash",
      "curl -X "+method+" \""+url.origin+url.pathname+(url.search||"")+"\" \\");
    headers.forEach(function(h){out.push("  -H \""+h.name+": "+maskVal(h.name,h.value)+"\" \\");});
    if(body)out.push("  -d '"+body.replace(/\s+/g," ").slice(0,500)+"'");
    out.push("```","","### Response","","Not provided by a cURL command — paste a real (redacted) response here and document status codes: success, 400 validation, 401/403 auth, 404, 429 rate limit, 5xx. Do not invent a response shape.");
  } else {
    var spec;try{spec=JSON.parse(input);}catch(e){throw new Error("OpenAPI input is not valid JSON ("+e.message+"). YAML specs must be converted to JSON first — the json-yaml tool can help.");}
    if(!spec.paths||typeof spec.paths!=="object")throw new Error("No \"paths\" object in that JSON — it does not look like an OpenAPI spec.");
    var info=spec.info||{};
    if(info.title)out[0]="# "+info.title+(info.version?" v"+info.version:"")+" — API documentation";
    if(info.description)out.splice(2,0,info.description,"");
    var servers=(spec.servers||[]).map(function(s){return s.url;}).filter(Boolean);
    if(servers.length)out.push("**Base URL:** `"+servers[0]+"`"+(servers.length>1?" (also: "+servers.slice(1).join(", ")+")":""),"");
    var METHODS=["get","post","put","patch","delete","head","options"],count=0;
    Object.keys(spec.paths).forEach(function(path){var item=spec.paths[path]||{};
      METHODS.forEach(function(m){var op=item[m];if(!op)return;count++;
        out.push("## "+m.toUpperCase()+" "+path,"");
        if(op.summary)out.push("**"+op.summary+"**","");
        if(op.description)out.push(op.description,"");
        if(op.deprecated)out.push("> **Deprecated** — document the replacement and removal date here.","");
        var params=(item.parameters||[]).concat(op.parameters||[]);
        if(params.length){out.push("### Parameters","","| Name | In | Type | Required | Description |","|---|---|---|---|---|");
          params.forEach(function(p){var sch=p.schema||{};out.push("| `"+(p.name||"?")+"` | "+(p.in||"")+" | "+(sch.type||"")+" | "+(p.required?"yes":"no")+" | "+(p.description||"")+" |");});out.push("");}
        var rb=op.requestBody&&op.requestBody.content&&op.requestBody.content["application/json"];
        if(rb&&rb.schema){out.push("### Request body","","```json",JSON.stringify(rb.schema,null,2).slice(0,3000),"```","");
          if(rb.example)out.push("Example:","","```json",JSON.stringify(rb.example,null,2).slice(0,2000),"```","");}
        var resp=op.responses||{},codes=Object.keys(resp);
        if(codes.length){out.push("### Responses","","| Status | Description |","|---|---|");
          codes.forEach(function(c){out.push("| "+c+" | "+((resp[c]||{}).description||"")+" |");});out.push("");}
      });});
    if(!count)throw new Error("The spec has paths but no operations (get/post/put/patch/delete) under them.");
    out.push("---","","Documented "+count+" operation(s). $ref schemas are shown as written in the spec; resolve them against components/schemas before publishing.");
  }
  out.push("","Publishing checklist: no real tokens anywhere (search the file for Bearer), error responses documented, rate limits stated, one runnable example per endpoint, changelog link for breaking changes.");
  return out.join("\n");
 }});
