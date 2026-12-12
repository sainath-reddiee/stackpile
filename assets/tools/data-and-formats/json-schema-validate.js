/* Stackpile tool: json-schema-validate (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-schema-validate",{id:"json-schema-validate",cat:"Data & Formats",name:"JSON Schema Validator (basic)",desc:"Validate JSON data against a simple JSON Schema (type, required, properties, items, enum). Paste {\"schema\":{…},\"data\":{…}}.",
 sample:'{"schema":{"type":"object","required":["id","name"],"properties":{"id":{"type":"number"},"name":{"type":"string"},"active":{"type":"boolean"}}},"data":{"id":7,"name":"orders","active":true}}',
 run:function(inp){
   var o;try{o=JSON.parse(inp);}catch(e){throw new Error("Input must be JSON like {\"schema\":{…},\"data\":…} — "+e.message);}
   if(!o||typeof o!=="object"||!o.schema||o.data===undefined)throw new Error('Input must be {"schema":{…},"data":…}');
   var errs=[],notChecked={};
   ["minimum","maximum","exclusiveMinimum","exclusiveMaximum","minLength","maxLength","pattern","format","additionalProperties","minItems","maxItems","uniqueItems","allOf","anyOf","oneOf","not","$ref","contains"].forEach(function(k){notChecked[k]=1;});
   var skipped={};
   function chk(s,v,p){
     if(!s||typeof s!=="object")return;
     Object.keys(s).forEach(function(k){if(notChecked[k])skipped[k]=1;});
     if(s.enum!==undefined){
       var ok=s.enum.some(function(e){return JSON.stringify(e)===JSON.stringify(v);});
       if(!ok)errs.push(p+": value "+JSON.stringify(v)+" is not one of "+JSON.stringify(s.enum));
     }
     if(s.const!==undefined&&JSON.stringify(s.const)!==JSON.stringify(v))errs.push(p+": expected constant "+JSON.stringify(s.const)+", got "+JSON.stringify(v));
     if(!s.type)return;
     var types=Array.isArray(s.type)?s.type:[s.type];
     var t=Array.isArray(v)?"array":(v===null?"null":typeof v);
     var match=types.some(function(st){return st===t||(st==="integer"&&t==="number"&&Number.isInteger(v))||(st==="number"&&t==="number");});
     if(!match){errs.push(p+": expected "+types.join(" or ")+", got "+t);return;}
     if(t==="object"){
       if(s.required)s.required.forEach(function(r){if(!(r in v))errs.push(p+": missing required property \""+r+"\"");});
       if(s.properties)Object.keys(s.properties).forEach(function(k){if(k in v)chk(s.properties[k],v[k],p+"."+k);});
     }
     if(t==="array"&&s.items){
       if(Array.isArray(s.items))s.items.forEach(function(is,ix){if(ix<v.length)chk(is,v[ix],p+"["+ix+"]");});
       else v.forEach(function(item,ix){chk(s.items,item,p+"["+ix+"]");});
     }
   }
   chk(o.schema,o.data,"$");
   var skipNote=Object.keys(skipped).length?"\nNot checked by this basic validator: "+Object.keys(skipped).join(", ")+" — a VALID here does not cover those keywords.":"";
   return errs.length?("INVALID — "+errs.length+" problem(s):\n"+errs.map(function(e){return "• "+e;}).join("\n")+skipNote):("VALID ✓\nThe data matches the schema (basic checks: type, required, properties, items, enum, const)."+skipNote);
 }});
