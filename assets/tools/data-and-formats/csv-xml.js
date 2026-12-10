/* Stackpile tool: csv-xml (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-xml",{id:"csv-xml",cat:"Data & Formats",name:"CSV → XML",desc:"Turn CSV into XML — one element per row, columns as child elements, with a root and row element name you choose. For feeding the legacy system that still only speaks XML.",
 sample:"id,name,role\n1,Asha,Data Engineer\n2,Ravi,Architect",
 extras:'<div class="row"><div><label class="f" for="cxRoot">Root element</label><input type="text" id="cxRoot" value="records"></div><div><label class="f" for="cxRow">Row element</label><input type="text" id="cxRow" value="record"></div></div>',
 run:function(inp){
  var rows=parseCSV(inp);if(rows.length<2)throw new Error("CSV needs a header row plus at least one data row.");
  function tag(s){s=String(s||"col").replace(/[^A-Za-z0-9_.-]/g,"_");if(/^[0-9]/.test(s))s="_"+s;return s;}
  function xe(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
  var root=tag(($("cxRoot")&&$("cxRoot").value)||"records"),rowEl=tag(($("cxRow")&&$("cxRow").value)||"record");
  var head=rows[0].map(tag),out=['<?xml version="1.0" encoding="UTF-8"?>',"<"+root+">"];
  for(var i=1;i<rows.length;i++){out.push("  <"+rowEl+">");head.forEach(function(h,j){out.push("    <"+h+">"+xe(rows[i][j])+"</"+h+">");});out.push("  </"+rowEl+">");}
  out.push("</"+root+">");return out.join("\n");
 }});
