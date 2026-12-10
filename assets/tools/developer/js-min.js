/* Stackpile tool: js-min (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("js-min",{id:"js-min",cat:"Developer",name:"JavaScript Minifier (Basic)",desc:"Remove comments and collapse whitespace in JS — a basic local minifier for snippets and embeds.",
 sample:"// greet\nfunction greet(name) {\n  return 'Hello ' + name;\n}",
 run:function(inp){var out=inp.replace(/\/\*[\s\S]*?\*\//g,"").split("\n").map(function(l){var i=l.indexOf("//");return (i>=0&&!/https?:/.test(l))?l.slice(0,i):l;}).join("\n").replace(/\s+/g," ").replace(/\s*([{}();,:=])\s*/g,"$1").trim();return out+"\n\n-- "+inp.length+" → "+out.length+" bytes (basic minifier — test before production use)";}});
