/* Stackpile tool: url-codec (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("url-codec",{id:"url-codec",cat:"Developer",name:"URL Encode / Decode",desc:"Percent-encode query strings, connection URLs and redirect parameters — or decode them back.",
 sample:"https://example.com/search?q=data engineering & tools",
 extras:'<label class="check"><input type="checkbox" id="optDecode2"> Decode instead of encode</label>',
 run:function(inp){
   if($("optDecode2")&&$("optDecode2").checked){ try{ return decodeURIComponent(inp); }catch(e){ throw new Error("That text is not valid percent-encoding — every % must be followed by two hex digits (for example %20 for a space)."); } }
   return encodeURIComponent(inp);
 }});
