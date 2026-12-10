/* Stackpile tool: url-parse (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("url-parse",{id:"url-parse",cat:"Developer",name:"URL Parser",desc:"Break a URL into protocol, host, path and every query parameter — for debugging webhooks and redirects.",
 sample:"https://dataengineerhub.blog/tools/?utm_source=linkedin&page=2",
 run:function(inp){var u=new URL(inp.trim());var out=["Protocol: "+u.protocol,"Host:     "+u.host,"Path:     "+u.pathname,"Hash:     "+(u.hash||"(none)"),"","Query parameters:"];var any=false;u.searchParams.forEach(function(v,k){out.push("  "+k+" = "+v);any=true;});if(!any)out.push("  (none)");return out.join("\n");}});
