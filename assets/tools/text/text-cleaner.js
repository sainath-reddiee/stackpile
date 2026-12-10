/* Stackpile tool: text-cleaner (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-cleaner",{id:"text-cleaner",cat:"Text",name:"Text Cleaner",desc:"Strip HTML tags, collapse extra spaces and blank lines, and trim every line — paste in, clean text out.",
 sample:"<p>Hello   world</p>\n\n\n  Next   line  ",
 run:function(inp){
   var out=inp.replace(/<[^>]*>/g,"").split("\n").map(function(l){return l.replace(/[ \t]+/g," ").trim();}).filter(function(l,i,a){return l!==""||(a[i-1]!==""&&i>0);}).join("\n").trim();
   return out+"\n\n-- "+inp.length+" → "+out.length+" characters";
 }});
