/* Stackpile tool: css-min (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-min",{id:"css-min",cat:"Developer",name:"CSS Minifier",desc:"Strip comments and whitespace from CSS for production — basic, fast, local.",
 sample:"/* header */\n.card {\n  color: #161616;\n  margin: 0 auto;\n}",
 run:function(inp){return inp.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ").replace(/\s*([{}:;,>])\s*/g,"$1").replace(/;}/g,"}").trim()+"\n\n-- "+inp.length+" → "+inp.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ").replace(/\s*([{}:;,>])\s*/g,"$1").replace(/;}/g,"}").trim().length+" bytes";}});
