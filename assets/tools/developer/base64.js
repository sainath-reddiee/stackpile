/* Stackpile tool: base64 (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("base64",{id:"base64",cat:"Developer",name:"Base64 Encode / Decode",desc:"UTF-8-safe Base64 for payloads, secrets in configs, and API debugging.",
 sample:"Snowflake + dbt = modern data stack",
 extras:'<label class="check"><input type="checkbox" id="optDecode"> Decode instead of encode</label>',
 run:function(inp){
   if($("optDecode")&&$("optDecode").checked){ try{ return decodeURIComponent(escape(atob(inp.replace(/\s+/g,"")))); }catch(e){ throw new Error("That is not valid Base64 — check for missing padding or characters outside A–Z, a–z, 0–9, + and /."); } }
   return btoa(unescape(encodeURIComponent(inp)));
 }});
