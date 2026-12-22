/* Stackpile tool: avro-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("avro-schema",{id:"avro-schema",cat:"Data Engineering",name:"Avro Schema Generator",desc:"Infer an Apache Avro record schema from a JSON sample — Kafka payloads and schema-registry work.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"]}',
 run:function(inp){
   var data;
   try{data=JSON.parse(inp);}catch(e){throw new Error("Input is not valid JSON ("+e.message+"). Paste a JSON object or an array of objects.");}
   var records;
   if(Array.isArray(data)){
     if(!data.length)throw new Error("Empty array: nothing to infer from. Paste at least one record.");
     if(data.length>10000)throw new Error(data.length+" records is more than inference needs — paste a representative sample (up to 10,000).");
     data.forEach(function(r,i){
       if(!r||typeof r!=="object"||Array.isArray(r))throw new Error("Record "+(i+1)+" is "+(r===null?"null":Array.isArray(r)?"an array":typeof r)+", not an object — the top level must be records with named fields.");
     });
     records=data;
   }else if(data&&typeof data==="object"){
     records=[data];
   }else{
     throw new Error("Paste a JSON object (or an array of objects) to infer the schema from; got "+(data===null?"null":typeof data)+".");
   }
   if(records.every(function(r){return !Object.keys(r).length;}))
     throw new Error("Every record is an empty object {} — no fields to infer. Paste records with actual fields.");
   var caveats=[],badNames=[],recSeq=0,usedNames={};
   var NAME=/^[A-Za-z_][A-Za-z0-9_]*$/;
   function note(s){if(caveats.indexOf(s)<0)caveats.push(s);}
   function kind(v){
     if(v===null)return "null";
     if(Array.isArray(v))return "array";
     return typeof v; /* object | boolean | number | string */
   }
   /* schema for a set of values observed for the same field/element */
   function infer(values,hint){
     var byKind={};
     values.forEach(function(v){var k=kind(v);(byKind[k]=byKind[k]||[]).push(v);});
     var parts=[];
     Object.keys(byKind).forEach(function(k){
       if(k==="null")return; /* handled by caller ordering */
       var vs=byKind[k];
       if(k==="boolean")parts.push("boolean");
       else if(k==="number"){
         parts.push(vs.some(function(v){return v%1!==0;})?"double":"long");
       }
       else if(k==="string"){
         if(vs.every(function(v){return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(v);}))
           parts.push({type:"long",logicalType:"timestamp-millis"});
         else if(vs.every(function(v){return /^\d{4}-\d{2}-\d{2}$/.test(v);}))
           parts.push({type:"int",logicalType:"date"});
         else if(vs.every(function(v){return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(v);}))
           parts.push({type:"string",logicalType:"uuid"});
         else parts.push("string");
       }
       else if(k==="array"){
         var elems=[];
         vs.forEach(function(a){a.forEach(function(e){elems.push(e);});});
         if(!elems.length){
           note("Field '"+hint+"' was an empty array in every record; items assumed string — verify by hand.");
           parts.push({type:"array",items:"string"});
         }else{
           parts.push({type:"array",items:infer(elems,hint)});
         }
       }
       else if(k==="object"){
         parts.push(recordSchema(vs,hint));
       }
     });
     if(byKind["null"]){
       if(!parts.length)return ["null","string"];
       return ["null"].concat(parts);
     }
     if(parts.length===1)return parts[0];
     return parts;
   }
   function recordSchema(objs,hint){
     /* union of keys, first-seen order; missing in some => nullable */
     var keys=[],present={};
     objs.forEach(function(o){
       Object.keys(o).forEach(function(k){
         if(!NAME.test(k)&&badNames.indexOf(k)<0)badNames.push(k);
         if(keys.indexOf(k)<0)keys.push(k);
         present[k]=(present[k]||0)+1;
       });
     });
     var fields=keys.map(function(k){
       var vals=[],missing=false;
       objs.forEach(function(o){
         if(Object.prototype.hasOwnProperty.call(o,k))vals.push(o[k]);
         else missing=true;
       });
       var t=infer(vals,k);
       if(missing){
         note("Field '"+k+"' is absent from some records; made nullable with default null.");
         if(Array.isArray(t)){if(t[0]!=="null")t=["null"].concat(t);}
         else t=["null",t];
       }
       var f={name:k,type:t};
       if(Array.isArray(t)&&t[0]==="null")f.default=null;
       return f;
     });
     recSeq++;
     var base=String(hint||"Nested").replace(/[^A-Za-z0-9_]/g,"_");
     if(!/^[A-Za-z_]/.test(base))base="N_"+base;
     var nm=base.charAt(0).toUpperCase()+base.slice(1)+"Record";
     if(usedNames[nm])nm=nm+recSeq;
     usedNames[nm]=1;
     return {type:"record",name:nm,fields:fields};
   }
   var top=recordSchema(records,"Generated");
   if(badNames.length)
     throw new Error("Field name(s) "+badNames.map(function(n){return "'"+n+"'";}).join(", ")+" are not valid Avro names (must match [A-Za-z_][A-Za-z0-9_]*) — a schema registry would reject this schema. Rename them in the payload (e.g. order-id -> order_id) and re-run.");
   var out={type:"record",name:"GeneratedRecord",namespace:"com.example",fields:top.fields};
   if(records.length>1||caveats.length){
     out.doc="Inferred from "+records.length+" record(s); types merged across all of them (drift becomes unions, absent fields become nullable)."+
       (caveats.length?" Caveats: "+caveats.join(" "):"")+
       " Integer-valued floats (100.0) are indistinguishable from integers in JSON and infer as long.";
   }
   return JSON.stringify(out,null,2);
 }});
