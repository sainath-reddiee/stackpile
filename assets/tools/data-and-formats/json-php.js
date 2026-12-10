/* Stackpile tool: json-php (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-php",{id:"json-php",cat:"Data & Formats",name:"JSON → PHP Array",desc:"Convert JSON to a PHP array literal — the format WordPress configs, Laravel seeds and legacy PHP services eat: array( 'key' => value ) with strings single-quoted and escaped, nested arrays indented, null as NULL.",
 sample:'{"name":"nightly","retries":2,"active":true,"tags":["etl","dbt"],"owner":{"team":"data"},"note":null}',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   function phpStr(s){return "'"+String(s).replace(/\\/g,"\\\\").replace(/'/g,"\\'")+"'";}
   function conv(v,ind){
     var pad=new Array(ind+1).join("  ");
     if(v===null)return "NULL";
     if(typeof v==="boolean")return v?"true":"false";
     if(typeof v==="number")return String(v);
     if(typeof v==="string")return phpStr(v);
     if(Array.isArray(v)){
       if(!v.length)return "array()";
       return "array(\n"+v.map(function(x){return pad+"  "+conv(x,ind+1)+",";}).join("\n")+"\n"+pad+")";
     }
     var keys=Object.keys(v);
     if(!keys.length)return "array()";
     return "array(\n"+keys.map(function(k){return pad+"  "+phpStr(k)+" => "+conv(v[k],ind+1)+",";}).join("\n")+"\n"+pad+")";
   }
   return conv(obj,0)+";";
 }});
