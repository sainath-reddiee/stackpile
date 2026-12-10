/* Stackpile tool: css-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-format",{id:"css-format",cat:"Developer",name:"CSS Formatter",desc:"Beautify minified CSS — one property per line, rules indented — the reverse of the CSS Minifier.",
 sample:".card{color:#161616;margin:0 auto;padding:12px}.card b{font-weight:700}",
 run:function(inp){
   var out=inp.replace(/\s+/g," ").replace(/\{\s*/g," {\n").replace(/;\s*/g,";\n").replace(/\}\s*/g,"\n}\n").split("\n").map(function(l){var t=l.trim();if(!t)return "";if(t==="}"||/\{$/.test(t))return t;return "  "+t;}).filter(Boolean).join("\n");
   return out;
 }});
