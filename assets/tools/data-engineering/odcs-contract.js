/* Stackpile tool: odcs-contract (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("odcs-contract",{id:"odcs-contract",cat:"Data Engineering",name:"Data Contract Generator (ODCS v3)",desc:"Generate an Open Data Contract Standard (ODCS) v3.1 contract — schema with logical types, freshness SLA and owner — from 'table: col type, …'. The contract format data products are standardising on, not a home-grown YAML.",
 sample:"orders: order_id bigint, customer_id bigint, customer_name varchar, total decimal(10,2), placed_on timestamp",
 extras:'<div class="row"><div><label class="f" for="odcsOwner">Owner / team</label><input type="text" id="odcsOwner" value="data-platform"></div><div><label class="f" for="odcsFresh">Freshness SLA (hours)</label><input type="number" id="odcsFresh" value="24"></div></div>',
 run:function(inp){
   var m=inp.trim().match(/^([^:]+):\s*(.+)$/);if(!m)throw new Error("Use: table: col1 type, col2 type, …");
   var table=m[1].trim();
   if(!/^[A-Za-z_][\w.]*$/.test(table))throw new Error("Table name '"+table+"' is not a plain identifier.");var owner=(($("odcsOwner")&&$("odcsOwner").value)||"data-platform").trim()||"data-platform",freshRaw=($("odcsFresh")&&$("odcsFresh").value),fresh=parseInt(freshRaw,10);
   if(freshRaw!==undefined&&freshRaw!==""&&!(fresh>0))throw new Error("Freshness SLA (hours) must be a positive number.");
   if(!(fresh>0))fresh=24;
   function logical(pt){var t=pt.toLowerCase().replace(/\(.*\)/,"").trim();if(/^(bigint|int|integer|smallint|tinyint|serial|bigserial)$/.test(t))return "integer";if(/^(decimal|numeric|number|double|float|real|money)$/.test(t))return "number";if(/^(bool|boolean)$/.test(t))return "boolean";if(/^(timestamp|datetime|timestamptz|timestamp_ntz|timestamp_tz)$/.test(t))return "timestamp";if(t==="date")return "date";if(t==="time")return "time";if(t==="array")return "array";if(/^(object|struct|variant|json|jsonb)$/.test(t))return "object";return "string";}
   function yamlStr(v){return "'"+String(v).replace(/'/g,"''")+"'";}
   var cols=(function(str){var out=[],depth=0,cur="";for(var i=0;i<str.length;i++){var ch=str[i];if(ch==="(")depth++;else if(ch===")")depth--;if(ch===","&&depth===0){out.push(cur);cur="";}else cur+=ch;}if(cur.trim())out.push(cur);return out;})(m[2]).map(function(c){var p=c.trim().split(/\s+/);return {name:p[0],phys:(p.slice(1).join(" ")||"string")};}).filter(function(c){return c.name;});
   var out=["apiVersion: v3.1.0","kind: DataContract","id: "+table,"name: "+table.replace(/_/g," "),"version: 1.0.0","status: draft  # TODO: proposed → active once consumers sign off","description:","  usage: TODO — who consumes "+table+", and for what decision","  limitations: TODO — what this table must NOT be used for","schema:","  - name: "+table,"    physicalType: table","    physicalName: "+table,"    description: TODO — one sentence on the grain of "+table,"    properties:"];
   cols.forEach(function(c,i){
     out.push("      - name: "+c.name,"        logicalType: "+logical(c.phys),"        physicalType: "+c.phys,"        required: true","        unique: "+(i===0?"true":"false"),"        primaryKey: "+(i===0?"true  # assumed: first column — verify against the real key":"false"));
   });
   out.push("    dataQuality: []  # TODO: attach the checks from the Data Quality Rule Generator here","slaProperties:","  - property: freshness","    value: "+fresh,"    unit: h","  - property: retention","    value: 365  # TODO: days — set from your retention policy, not from habit","    unit: d","team:","  - username: "+yamlStr(owner),"    role: owner","support: []  # TODO: the channel where consumers ask for help (Slack / email / tracker)","roles: []  # TODO: who may read "+table+" — pair with the Snowflake RBAC Grants Generator","","# ODCS v3.1 (Open Data Contract Standard, Bitol / LF AI & Data).","# A contract is a promise with a version number: bump the version and give","# consumers notice before any breaking change (dropped column, type change,","# tightened SLA) — the breaking_change_policy belongs in your review process.");
   return out.join("\n");
 }});
