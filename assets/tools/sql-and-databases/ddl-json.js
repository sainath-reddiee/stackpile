/* Stackpile tool: ddl-json (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ddl-json",{id:"ddl-json",cat:"SQL & Databases",name:"CREATE TABLE → JSON Schema",desc:"Convert a SQL CREATE TABLE into a JSON Schema — for contracts, API payloads and validating records against the table you actually built.",
 sample:"CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_id BIGINT NOT NULL,\n  total DECIMAL(10,2),\n  status VARCHAR(20),\n  placed_on DATE,\n  payload JSON\n);",
 run:function(inp){
   var m=inp.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?["`\[]?([\w.]+)["`\]]?\s*\(([\s\S]*)\)\s*;?\s*$/i);
   if(!m)throw new Error("Paste a full CREATE TABLE statement ending with );");
   var body=m[2],parts=[],depth=0,cur="";
   for(var i=0;i<body.length;i++){var ch=body[i];if(ch==="(")depth++;if(ch===")")depth--;if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}
   if(cur.trim())parts.push(cur);
   var props={},required=[];
   parts.forEach(function(p){
     var line=p.trim(); if(!line)return;
     if(/^(primary|foreign|check|constraint)\b/i.test(line))return;
     if(/^(unique|key|index)\s*\(/i.test(line))return;
     var cm=line.match(/^["`\[]?([\w]+)["`\]]?\s+([A-Za-z]+(?:\s*\(\s*[\d,\s]+\))?)/);
     if(!cm)return;
     var col=cm[1],type=cm[2].toUpperCase(),js;
     if(/INT|SERIAL/.test(type))js={type:"integer"};
     else if(/NUMBER|NUMERIC|DECIMAL|DOUBLE|FLOAT|REAL|MONEY/.test(type))js={type:"number"};
     else if(/BOOL/.test(type))js={type:"boolean"};
     else if(/TIMESTAMP|DATETIME/.test(type))js={type:"string",format:"date-time"};
     else if(/DATE/.test(type))js={type:"string",format:"date"};
     else if(/ARRAY/.test(type))js={type:"array"};
     else if(/JSON|VARIANT|OBJECT/.test(type))js={type:"object"};
     else js={type:"string"};
     props[col]=js;
     if(/NOT\s+NULL/i.test(line)||/PRIMARY\s+KEY/i.test(line))required.push(col);
   });
   if(!Object.keys(props).length)throw new Error("No columns parsed — check the statement format.");
   var schema={title:m[1],type:"object",properties:props};
   if(required.length)schema.required=required;
   schema.additionalProperties=false;
   return JSON.stringify(schema,null,2);
 }});
