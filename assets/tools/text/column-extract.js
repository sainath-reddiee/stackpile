/* Stackpile tool: column-extract (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("column-extract",{id:"column-extract",cat:"Text",name:"Column Extractor (Text to Columns)",desc:"Pull one or more columns out of pasted delimited text — log lines, TSV dumps, pipe-separated exports, space-aligned tables — without opening a spreadsheet. Give the columns as 1, 3 or a range like 2-4; rows missing a column are reported, not silently mangled.",
 sample:"2026-12-09 02:14 INFO nightly_etl loaded 184203 rows\n2026-12-09 02:15 WARN nightly_etl retry 1 of 3\n2026-12-09 02:19 INFO nightly_etl finished OK",
 extras:'<div class="row"><div><label class="f" for="ceDelim">Delimiter</label><select id="ceDelim"><option value="space" selected>Whitespace runs (logs / aligned tables)</option><option value="tab">Tab</option><option value="comma">Comma</option><option value="semicolon">Semicolon</option><option value="pipe">Pipe |</option></select></div><div><label class="f" for="ceCols">Columns (e.g. 1, 3 or 2-4)</label><input type="text" id="ceCols" value="3,4"></div></div>',
 run:function(inp){
   var delim=($("ceDelim")&&$("ceDelim").value)||"space";
   var spec=(($("ceCols")&&$("ceCols").value)||"1").trim();
   var cols=[];spec.split(",").forEach(function(p){p=p.trim();if(!p)return;var m=p.match(/^(\d+)-(\d+)$/);if(m){for(var i=+m[1];i<=+m[2];i++)cols.push(i);}else if(/^\d+$/.test(p))cols.push(+p);});
   if(!cols.length||cols.some(function(c){return c<1;}))throw new Error("Give columns as numbers from 1 up — e.g. 1, 3 or 2-4.");
   var dmap={tab:"\t",comma:",",semicolon:";",pipe:"|"};
   var rows=inp.split(/\r?\n/).filter(function(l){return l.trim().length;});
   if(!rows.length)throw new Error("Paste some delimited text first.");
   var out=[],missing=0;
   rows.forEach(function(l){
     var parts=delim==="space"?l.trim().split(/\s+/):l.split(dmap[delim]);
     var picked=cols.map(function(c){return parts[c-1];});
     if(picked.some(function(x){return x===undefined;})){missing++;return;}
     out.push(picked.join(delim==="space"?" ":dmap[delim]));
   });
   if(!out.length)throw new Error("No row had all of those columns — check the delimiter and column numbers.");
   return out.join("\n")+"\n\n— "+out.length+" row(s) extracted · columns "+cols.join(", ")+(missing?" · "+missing+" row(s) skipped (missing a column)":"");
 }});
