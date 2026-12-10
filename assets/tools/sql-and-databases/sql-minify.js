/* Stackpile tool: sql-minify (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-minify",{id:"sql-minify",cat:"SQL & Databases",name:"SQL Minifier",desc:"Collapse a formatted query to one line and strip comments — for embedding SQL in code and configs.",
 sample:"-- nightly rollup\nSELECT customer_id,\n       SUM(total) AS revenue\nFROM orders\nGROUP BY customer_id;",
 run:function(inp){
   /* strings and quoted identifiers are kept byte for byte; comments and whitespace runs collapse to one space */
   var out=inp.replace(/('(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\$\$[\s\S]*?\$\$)|(?:\s+|--[^\n]*|\/\*[\s\S]*?\*\/)+/g,function(m,keep){return keep||" ";}).trim();
   return out+"\n\n-- "+inp.length+" → "+out.length+" bytes";}});
