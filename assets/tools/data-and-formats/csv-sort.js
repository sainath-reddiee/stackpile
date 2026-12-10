/* Stackpile tool: csv-sort (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-sort",{id:"csv-sort",cat:"Data & Formats",name:"CSV Sort & Filter",desc:"Sort a CSV by any column (numeric-aware) — or keep only rows where a column contains a value.",
 sample:"id,name,total\n3,Ravi,120\n1,Asha,480\n2,Meera,250",
 extras:'<div class="row"><div><label class="f" for="csCol">Column number (1-based)</label><input type="number" id="csCol" value="3" min="1"></div><div><label class="f" for="csFilter">Filter: keep rows containing (optional)</label><input type="text" id="csFilter" value=""></div></div><label class="check"><input type="checkbox" id="csDesc"> Sort descending</label>',
 run:function(inp){
   var rows=parseCSV(inp);if(rows.length<2)return inp;
   var head=rows[0],body=rows.slice(1),col=Math.max(0,(parseInt(($("csCol")&&$("csCol").value)||"1",10)||1)-1);
   var filt=($("csFilter")&&$("csFilter").value)||"";
   if(filt)body=body.filter(function(r){return (r[col]||"").indexOf(filt)>=0;});
   var desc=$("csDesc")&&$("csDesc").checked;
   body.sort(function(a,b){var x=a[col]||"",y=b[col]||"";var nx=parseFloat(x),ny=parseFloat(y);var c=(!isNaN(nx)&&!isNaN(ny))?nx-ny:String(x).localeCompare(String(y));return desc?-c:c;});
   return [head].concat(body).map(function(r){return r.map(csvEscape).join(",");}).join("\n")+"\n\n-- "+body.length+" row(s)";
 }});
