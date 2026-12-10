/* Stackpile tool: json-cleaner (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-cleaner",{id:"json-cleaner",cat:"Data & Formats",name:"JSON Cleaner",desc:"Strip the noise out of a JSON document: null values, empty strings, empty objects and empty arrays removed recursively (tick what counts as noise), and duplicate values dropped from arrays of scalars. The result reports how many entries each rule removed — handy before feeding API payloads to a schema generator or a diff.",
 sample:'{"id":1,"name":"Asha","nickname":"","team":null,"tags":["etl","etl","nightly"],"meta":{},"history":[],"address":{"city":"Hyd","line2":""}}',
 extras:'<label class="check"><input type="checkbox" id="jcNulls" checked> Remove nulls</label><label class="check"><input type="checkbox" id="jcEmptyStr" checked> Remove empty strings</label><label class="check"><input type="checkbox" id="jcEmptyObj" checked> Remove empty objects / arrays</label><label class="check"><input type="checkbox" id="jcDupes" checked> De-duplicate scalar arrays</label>',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   var counts={nulls:0,emptyStr:0,emptyObj:0,dupes:0};
   var dropNulls=$("jcNulls")&&$("jcNulls").checked,dropStr=$("jcEmptyStr")&&$("jcEmptyStr").checked,dropObj=$("jcEmptyObj")&&$("jcEmptyObj").checked,dropDup=$("jcDupes")&&$("jcDupes").checked;
   function isEmptyObj(v){return v&&typeof v==="object"&&Object.keys(v).length===0;}
   function clean(v){
     if(Array.isArray(v)){
       var arr=v.map(clean).filter(function(x){
         if(dropNulls&&x===null){counts.nulls++;return false;}
         if(dropStr&&x===""){counts.emptyStr++;return false;}
         if(dropObj&&isEmptyObj(x)){counts.emptyObj++;return false;}
         return true;
       });
       if(dropDup){
         var seen={},out=[];
         arr.forEach(function(x){
           if(x===null||typeof x!=="object"){var k=typeof x+":"+String(x);if(seen[k]){counts.dupes++;return;}seen[k]=1;}
           out.push(x);
         });
         arr=out;
       }
       return arr;
     }
     if(v&&typeof v==="object"){
       var o={};
       Object.keys(v).forEach(function(k){
         var cv=clean(v[k]);
         if(dropNulls&&cv===null){counts.nulls++;return;}
         if(dropStr&&cv===""){counts.emptyStr++;return;}
         if(dropObj&&isEmptyObj(cv)){counts.emptyObj++;return;}
         o[k]=cv;
       });
       return o;
     }
     return v;
   }
   var cleaned=clean(obj);
   var parts=[];
   if(dropNulls)parts.push(counts.nulls+" null(s)");
   if(dropStr)parts.push(counts.emptyStr+" empty string(s)");
   if(dropObj)parts.push(counts.emptyObj+" empty object/array entr(ies)");
   if(dropDup)parts.push(counts.dupes+" duplicate array value(s)");
   return JSON.stringify(cleaned,null,2)+"\n\n— Removed —\n"+parts.join(" · ");
 }});
