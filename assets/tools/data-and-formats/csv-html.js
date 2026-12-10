/* Stackpile tool: csv-html (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-html",{id:"csv-html",cat:"Data & Formats",name:"CSV → HTML Table",desc:"Turn CSV into a clean, escaped HTML table you can paste into a page or email.",
 sample:"id,name\n1,Asha\n2,Ravi",
 run:function(inp){var rows=parseCSV(inp);if(!rows.length)return "";function e(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");}var out=["<table>","  <thead><tr>"+rows[0].map(function(h){return "<th>"+e(h)+"</th>";}).join("")+"</tr></thead>","  <tbody>"];rows.slice(1).forEach(function(r){out.push("    <tr>"+r.map(function(c){return "<td>"+e(c)+"</td>";}).join("")+"</tr>");});out.push("  </tbody>","</table>");return out.join("\n");}});
