/* Stackpile tool: mock-api-builder (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mock-api-builder",{id:"mock-api-builder",cat:"IT & Workplace",name:"Mock API from OpenAPI / JSON",desc:"Turn an OpenAPI spec or a sample JSON payload into mock routes with example responses, an Express stub, and Postman / Insomnia exports.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="maSpec">OpenAPI 3 / Swagger 2 JSON — or a plain sample JSON payload</label><textarea id="maSpec" rows="12">{\n  "openapi": "3.0.3",\n  "info": { "title": "Orders API", "version": "1.0.0" },\n  "servers": [{ "url": "https://api.example.com/v1" }],\n  "paths": {\n    "/orders": {\n      "get": { "summary": "List orders", "parameters": [{ "name": "status", "in": "query", "schema": { "type": "string", "enum": ["pending", "shipped"] } }],\n        "responses": { "200": { "description": "OK", "content": { "application/json": { "schema": { "type": "array", "items": { "$ref": "#/components/schemas/Order" } } } } } } },\n      "post": { "summary": "Create order", "requestBody": { "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Order" } } } },\n        "responses": { "201": { "description": "Created", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Order" } } } } } }\n    },\n    "/orders/{orderId}": {\n      "get": { "summary": "Get one order", "parameters": [{ "name": "orderId", "in": "path", "required": true, "schema": { "type": "integer" } }],\n        "responses": { "200": { "description": "OK", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Order" } } } },\n                       "404": { "description": "Not found" } } }\n    }\n  },\n  "components": { "schemas": { "Order": { "type": "object", "required": ["id", "status", "total"],\n    "properties": { "id": { "type": "integer", "example": 1001 }, "status": { "type": "string", "enum": ["pending", "shipped", "delivered"] },\n      "total": { "type": "number", "example": 499.5 }, "placedAt": { "type": "string", "format": "date-time" },\n      "customer": { "type": "object", "properties": { "name": { "type": "string", "example": "Asha Rao" }, "email": { "type": "string", "format": "email" } } } } } } }\n}</textarea></div></div><div class="row"><div><label class="f" for="maBase">Base URL override (blank = use spec server / localhost)</label><input type="text" id="maBase" value=""></div><div><label class="f" for="maFormat">Output</label><select id="maFormat"><option value="all">Routes + examples + stub + Postman + Insomnia</option><option value="routes">Routes + examples only</option><option value="postman">Postman collection only</option><option value="insomnia">Insomnia export only</option></select></div></div><p class="mono">JSON specs only (convert YAML first). Token-like example values are masked. Mocks are for development and contract discussion, not a substitute for the real API.</p>',
 noInput:true,
 run:function(){
  var raw=($("maSpec").value||"").trim();
  if(!raw)throw new Error("Paste an OpenAPI/Swagger JSON document, or a plain sample JSON payload to infer CRUD routes from.");
  var spec;try{spec=JSON.parse(raw);}catch(e){throw new Error("Input is not valid JSON ("+e.message+"). YAML specs must be converted to JSON first — most spec tools export JSON.");}
  var base=($("maBase").value||"").trim(),format=($("maFormat")&&$("maFormat").value)||"all";
  if(base&&!/^https?:\/\/[^\s]+$/.test(base))throw new Error("Base URL must look like https://api.example.com/v1 or http://localhost:3000");
  function scrub(o){if(o&&typeof o==="object"){if(Array.isArray(o))return o.map(scrub);
    var c={};Object.keys(o).forEach(function(k){c[k]=/password|secret|token|api[-_]?key/i.test(k)?"***":scrub(o[k]);});return c;}return o;}
  function resolveRef(ref){
    if(!/^#\//.test(ref))return null;
    var node=spec;ref.slice(2).split("/").forEach(function(part){node=node&&node[part.replace(/~1/g,"/").replace(/~0/g,"~")];});
    return node||null;
  }
  function example(schema,depth,seen){
    depth=depth||0;seen=seen||{};
    if(!schema||typeof schema!=="object")return null;
    if(schema.$ref){if(seen[schema.$ref]||depth>6)return {};var s2=Object.assign({},seen);s2[schema.$ref]=1;
      return example(resolveRef(schema.$ref),depth+1,s2);}
    if(schema.example!==undefined)return scrub(schema.example);
    if(schema.default!==undefined)return schema.default;
    if(Array.isArray(schema.enum)&&schema.enum.length)return schema.enum[0];
    var combo=schema.allOf||schema.oneOf||schema.anyOf;
    if(Array.isArray(combo)&&combo.length){
      if(schema.allOf){var merged={};combo.forEach(function(s){var ex=example(s,depth+1,seen);
        if(ex&&typeof ex==="object"&&!Array.isArray(ex))Object.assign(merged,ex);});return merged;}
      return example(combo[0],depth+1,seen);}
    var type=schema.type;
    if(!type&&schema.properties)type="object";
    if(!type&&schema.items)type="array";
    if(type==="object"||schema.properties){
      var obj={},props=schema.properties||{};
      Object.keys(props).forEach(function(k){obj[k]=/password|secret|token|api[-_]?key/i.test(k)?"***":example(props[k],depth+1,seen);});
      if(!Object.keys(obj).length&&schema.additionalProperties&&typeof schema.additionalProperties==="object")
        obj.key1=example(schema.additionalProperties,depth+1,seen);
      return obj;
    }
    if(type==="array")return [example(schema.items||{},depth+1,seen)];
    if(type==="integer")return schema.minimum!==undefined?schema.minimum:1;
    if(type==="number")return 9.99;
    if(type==="boolean")return true;
    if(type==="string"){
      switch(schema.format){
        case "date-time":return "2026-12-13T10:30:00Z";
        case "date":return "2026-12-13";
        case "email":return "user@example.com";
        case "uuid":return "3f6b2c1e-0000-4000-8000-000000000001";
        case "uri":case "url":return "https://example.com/resource";
        case "byte":return "base64-encoded-value";
        default:return schema.pattern?"(matches "+schema.pattern+")":"string";
      }
    }
    return null;
  }
  function schemaOf(container){
    if(!container)return null;
    if(container.content){var ct=container.content["application/json"]||container.content[Object.keys(container.content)[0]];
      return ct&&ct.schema;}
    return container.schema||null; // Swagger 2
  }
  var routes=[],title="Mock API",isSpec=!!(spec&&(spec.openapi||spec.swagger)&&spec.paths);
  if(isSpec){
    title=(spec.info&&spec.info.title)||title;
    if(!base){var srv=(spec.servers&&spec.servers[0]&&spec.servers[0].url)||(spec.host?("https://"+spec.host+(spec.basePath||"")):"");
      base=srv||"http://localhost:3000";}
    var METHODS=["get","post","put","patch","delete","head","options"];
    Object.keys(spec.paths).forEach(function(path){
      var item=spec.paths[path]||{};
      var pathParams=Array.isArray(item.parameters)?item.parameters:[];
      METHODS.forEach(function(m){
        var op=item[m];if(!op)return;
        var params=pathParams.concat(Array.isArray(op.parameters)?op.parameters:[]);
        var responses=op.responses||{},codes=Object.keys(responses);
        var success=codes.filter(function(c){return /^2/.test(c);})[0]||codes[0]||"200";
        var respSchema=schemaOf(responses[success]);
        var reqSchema=schemaOf(op.requestBody)||schemaOf(params.filter(function(p){return p.in==="body";})[0]);
        routes.push({method:m.toUpperCase(),path:path,summary:op.summary||op.operationId||"",
          params:params.map(function(p){return {name:p.name,in:p.in,required:!!p.required,
            example:p.example!==undefined?p.example:example(p.schema||{},0,{} )};}),
          status:parseInt(success,10)||200,response:respSchema?example(respSchema,0,{}):null,
          request:reqSchema?example(reqSchema,0,{}):null,allCodes:codes});
      });
    });
    if(!routes.length)throw new Error("Spec parsed but no operations found under paths — check the document has paths with get/post/... operations.");
  }else{
    // Plain JSON payload -> infer a resource
    if(!base)base="http://localhost:3000";
    var sample=scrub(spec);
    var isArr=Array.isArray(spec),item=isArr?(spec[0]||{}):spec;
    var resource="items";
    routes=[
      {method:"GET",path:"/"+resource,summary:"List (inferred)",params:[],status:200,response:isArr?sample:[sample],request:null,allCodes:["200"]},
      {method:"GET",path:"/"+resource+"/{id}",summary:"Get one (inferred)",params:[{name:"id",in:"path",required:true,example:1}],status:200,response:scrub(item),request:null,allCodes:["200","404"]},
      {method:"POST",path:"/"+resource,summary:"Create (inferred)",params:[],status:201,response:scrub(item),request:scrub(item),allCodes:["201"]},
      {method:"PUT",path:"/"+resource+"/{id}",summary:"Replace (inferred)",params:[{name:"id",in:"path",required:true,example:1}],status:200,response:scrub(item),request:scrub(item),allCodes:["200"]},
      {method:"DELETE",path:"/"+resource+"/{id}",summary:"Delete (inferred)",params:[{name:"id",in:"path",required:true,example:1}],status:204,response:null,request:null,allCodes:["204"]}
    ];
    title="Inferred CRUD mock";
  }
  base=base.replace(/\/$/,"");
  function fillPath(r){var p=r.path;r.params.filter(function(x){return x.in==="path";}).forEach(function(x){
    p=p.replace("{"+x.name+"}",encodeURIComponent(String(x.example==null?1:x.example)));});return p;}
  var out=[];
  if(format==="all"||format==="routes"){
    out.push("=== "+title+" — "+routes.length+" mock route(s) ===","Base URL: "+base,
      isSpec?"Source: OpenAPI/Swagger spec (examples from schema example/enum/default, else generated by type/format).":"Source: plain JSON payload — CRUD routes inferred; rename /items to your resource.", "");
    routes.forEach(function(r,i){
      out.push((i+1)+". "+r.method+" "+base+fillPath(r)+(r.summary?"  — "+r.summary:""));
      var qp=r.params.filter(function(p){return p.in==="query";});
      if(qp.length)out.push("   Query: "+qp.map(function(p){return p.name+"="+encodeURIComponent(String(p.example==null?"":p.example))+(p.required?" (required)":"");}).join("&"));
      if(r.request!==null&&r.request!==undefined)out.push("   Request example: "+JSON.stringify(r.request));
      out.push("   Response "+r.status+(r.allCodes.length>1?" (also documented: "+r.allCodes.join(", ")+")":"")+": "+
        (r.response===null?"(empty body)":JSON.stringify(r.response,null,2).split("\n").join("\n   ")));
    });
    out.push("","--- Express stub (save as mock.js, npm i express, node mock.js) ---",
      "const express = require('express');","const app = express();","app.use(express.json());");
    routes.forEach(function(r){
      var p=r.path.replace(/\{([^}]+)\}/g,":$1");
      out.push("app."+r.method.toLowerCase()+"('"+p+"', (req, res) => res.status("+r.status+").json("+JSON.stringify(r.response)+")); // "+r.summary);
    });
    out.push("app.listen(3000, () => console.log('Mock API on http://localhost:3000'));");
    out.push("Add latency/error simulation deliberately: setTimeout for slow paths, and a header switch (x-mock-error: 500) so frontend error states get tested too.");
  }
  if(format==="all"||format==="postman"){
    var collection={info:{name:title+" (mock)",schema:"https://schema.getpostman.com/json/collection/v2.1.0/collection.json"},
      item:routes.map(function(r){return {name:r.method+" "+r.path+(r.summary?" — "+r.summary:""),
        request:{method:r.method,header:[{key:"Content-Type",value:"application/json"}],
          url:{raw:base+fillPath(r)},
          body:r.request?{mode:"raw",raw:JSON.stringify(r.request,null,2),options:{raw:{language:"json"}}}:undefined}};})};
    out.push("","--- Postman collection v2.1 (import this JSON) ---",JSON.stringify(collection,null,2));
  }
  if(format==="all"||format==="insomnia"){
    var resources=[{_id:"wrk_mock",_type:"workspace",name:title+" (mock)"}];
    routes.forEach(function(r,i){resources.push({_id:"req_"+(i+1),_type:"request",parentId:"wrk_mock",
      name:r.method+" "+r.path,method:r.method,url:base+fillPath(r),
      headers:[{name:"Content-Type",value:"application/json"}],
      body:r.request?{mimeType:"application/json",text:JSON.stringify(r.request,null,2)}:{}});});
    out.push("","--- Insomnia export v4 (import this JSON) ---",
      JSON.stringify({_type:"export",__export_format:4,resources:resources},null,2));
  }
  out.push("","Limits: examples are generated, not real data — enums use the first value, patterns are noted not satisfied, and auth flows are not mocked. Keep the spec as the contract; regenerate mocks when it changes instead of editing them by hand.");
  return out.join("\n");
 }});