/* Stackpile tool: json-to-env (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-to-env",{id:"json-to-env",cat:"Developer",name:"JSON → .env Converter",desc:"The reverse of the .env → JSON tool: paste a JSON object and get .env lines back. Nested objects flatten to PREFIX_KEY names, arrays join with commas, and values that need quoting (spaces, #, quotes, newlines) are double-quoted and escaped — the format shells and dotenv parsers actually read.",
 sample:"{\n  \"APP_NAME\": \"billing-etl\",\n  \"DEBUG\": true,\n  \"RETRIES\": 3,\n  \"snowflake\": { \"warehouse\": \"ETL_WH\", \"role\": \"LOADER\" },\n  \"TAGS\": [\"nightly\", \"finance\"]\n}",
 run:function(inp){
   var obj;try{obj=JSON.parse(inp);}catch(e){throw new Error("Not valid JSON: "+e.message);}
   if(!obj||typeof obj!=="object"||Array.isArray(obj))throw new Error("Paste a JSON object at the top level, e.g. {\"KEY\": \"value\"}.");
   var lines=[];
   function key(s){return s.replace(/[^A-Za-z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase()||"KEY";}
   function emit(k,v,path){
     var name=path?path+"_"+key(k):key(k);
     if(v===null||v===undefined){lines.push(name+"=");return;}
     if(Array.isArray(v)){lines.push(name+"="+quote(v.map(function(x){return String(x);}).join(",")));return;}
     if(typeof v==="object"){Object.keys(v).forEach(function(kk){emit(kk,v[kk],name);});return;}
     lines.push(name+"="+quote(String(v)));
   }
   function quote(s){
     if(s===""||/[\s#"'\\]/.test(s)||s.indexOf("\n")>=0)return "\""+s.replace(/\\/g,"\\\\").replace(/"/g,"\\\"").replace(/\n/g,"\\n")+"\"";
     return s;
   }
   Object.keys(obj).forEach(function(k){emit(k,obj[k],"");});
   if(!lines.length)throw new Error("That object has no keys to convert.");
   return lines.join("\n")+"\n\n# "+lines.length+" variable(s) — save as .env; never commit real secrets to git.";
 }});
