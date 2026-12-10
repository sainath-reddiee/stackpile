/* Stackpile tool: string-escape-multi (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("string-escape-multi",{id:"string-escape-multi",cat:"Developer",name:"String Escape / Unescape — JS · Java · C# · SQL · CSV · XML",desc:"Escape a raw string for the language you are pasting it into — JavaScript / JSON, Java, C# string literals, SQL quoted strings, CSV fields, XML/HTML text — or unescape one back to raw text. One tool, the six escapes CodeBeautify splits across six pages.",
 sample:"He said \"ship it\"\nit's a 'test', with, commas & <tags>",
 extras:'<label class="f" for="escLang">Language</label><select id="escLang"><option value="js">JavaScript / JSON string</option><option value="java">Java string</option><option value="csharp">C# string</option><option value="sql">SQL quoted string</option><option value="csv">CSV field</option><option value="xml">XML / HTML text</option></select><label class="check"><input type="checkbox" id="escUn"> Unescape instead (literal → raw text)</label>',
 run:function(inp){
   var lang=(($("escLang")&&$("escLang").value)||"js"),un=!!($("escUn")&&$("escUn").checked);
   function escCode(s){return s.replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\n/g,"\\n").replace(/\r/g,"\\r").replace(/\t/g,"\\t").replace(/\x08/g,"\\b").replace(/\f/g,"\\f");}
   function unescCode(s){
     var t=s.trim();
     if(t.charAt(0)==='"'&&lang==="js"){try{return JSON.parse(t);}catch(e){throw new Error("Not a valid string literal: "+e.message);}}
     return t.replace(/\\n/g,"\n").replace(/\\r/g,"\r").replace(/\\t/g,"\t").replace(/\\b/g,"\b").replace(/\\f/g,"\f").replace(/\\'/g,"'").replace(/\\"/g,'"').replace(/\\\\/g,"\\");
   }
   if(lang==="js"||lang==="java"||lang==="csharp"){
     if(un)return unescCode(inp);
     var body=escCode(inp);
     if(lang==="csharp")body=body.replace(/\\'/g,"'");
     return '"'+body+'"'+(lang==="csharp"?"\n\n-- regular C# string. For a verbatim string, prefix @ and double the quotes instead of escaping.":"");
   }
   if(lang==="sql"){
     if(un){var t2=inp.trim();if(t2.charAt(0)==="'"&&t2.charAt(t2.length-1)==="'")t2=t2.slice(1,-1);return t2.replace(/''/g,"'");}
     return "'"+inp.replace(/'/g,"''")+"'\n\n-- standard SQL quoting ('' escapes a quote). MySQL also accepts backslash escapes; Snowflake, Postgres and BigQuery use this form.";
   }
   if(lang==="csv"){
     if(un){var t3=inp.trim();if(t3.charAt(0)==='"'&&t3.charAt(t3.length-1)==='"')return t3.slice(1,-1).replace(/""/g,'"');return inp;}
     if(/["\n\r,]/.test(inp))return '"'+inp.replace(/"/g,'""')+'"';
     return inp+"\n\n-- no quoting needed: the field has no comma, quote or newline (RFC 4180).";
   }
   if(un)return inp.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,function(m,n){return String.fromCharCode(+n);}).replace(/&amp;/g,"&");
   return inp.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
 }});
