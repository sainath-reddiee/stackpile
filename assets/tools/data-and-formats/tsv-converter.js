/* Stackpile tool: tsv-converter (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("tsv-converter",{id:"tsv-converter",cat:"Data & Formats",name:"TSV Converter — JSON · XML · HTML · CSV",desc:"The full TSV family in one tool: tab-separated data out to JSON, XML, an HTML table or CSV. (The TSV ⇄ CSV quick swap has its own tool; this one is the converter hub for TSV the way the CSV tools are for CSV.)",
 sample:"id\tname\trole\n1\tAsha\tData Engineer\n2\tRavi\tArchitect",
 extras:'<label class="f" for="tvTo">Convert to</label><select id="tvTo"><option value="json">JSON</option><option value="xml">XML</option><option value="html">HTML table</option><option value="csv">CSV</option></select>',
 run:function(inp){
   var lines=inp.replace(/\r\n?/g,"\n").split("\n").filter(function(l){return l.length;});
   if(lines.length<2)throw new Error("TSV needs a header row plus at least one data row (tab-separated).");
   var head=lines[0].split("\t"),rows=lines.slice(1).map(function(l){return l.split("\t");});
   var to=($("tvTo")&&$("tvTo").value)||"json";
   if(to==="csv")return [head.map(csvEscape).join(",")].concat(rows.map(function(r){return r.map(csvEscape).join(",");})).join("\n");
   if(to==="json"){
     return JSON.stringify(rows.map(function(r){var o={};head.forEach(function(h,j){o[h]=r[j]===undefined?"":r[j];});return o;}),null,2);
   }
   function escX(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
   function tag(k){var t=String(k).replace(/[^a-zA-Z0-9_.-]/g,"_");return /^[a-zA-Z_]/.test(t)?t:"_"+t;}
   if(to==="xml"){
     var out=["<rows>"];
     rows.forEach(function(r){
       out.push("  <row>");
       head.forEach(function(h,j){out.push("    <"+tag(h)+">"+escX(r[j]===undefined?"":r[j])+"</"+tag(h)+">");});
       out.push("  </row>");
     });
     out.push("</rows>");
     return out.join("\n");
   }
   var html=["<table>","  <thead>","    <tr>"+head.map(function(h){return "<th>"+escX(h)+"</th>";}).join("")+"</tr>","  </thead>","  <tbody>"];
   rows.forEach(function(r){html.push("    <tr>"+head.map(function(h,j){return "<td>"+escX(r[j]===undefined?"":r[j])+"</td>";}).join("")+"</tr>");});
   html.push("  </tbody>","</table>");
   return html.join("\n");
 }});
