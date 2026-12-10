/* Stackpile tool: regex-split (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("regex-split",{id:"regex-split",cat:"Developer",name:"Regex Splitter",desc:"Split text wherever a regular expression matches — the split() companion to the Regex Tester. Shows every part, its index, and what the separator was.",
 sample:"orders_2026-01-15, refunds/2026-02-01; archive 2026-03-30",
 extras:'<div class="sf-row"><div style="flex:1;min-width:200px"><label class="f" for="rsPattern">Split pattern (regex)</label><input type="text" id="rsPattern" value="[^a-z0-9]+"></div><div><label class="f" for="rsFlags">Flags</label><input type="text" id="rsFlags" value="gi" style="width:70px"></div></div>',
 run:function(inp){
   var pat=($("rsPattern")&&$("rsPattern").value)||"",flags=(($("rsFlags")&&$("rsFlags").value)||"").replace(/[^gimsuy]/g,"");
   if(!pat)throw new Error("Enter a split pattern first.");
   var re;try{re=new RegExp(pat,flags);}catch(e){throw new Error("Invalid regex: "+e.message);}
   var seps=inp.match(new RegExp(pat,flags.indexOf("g")>=0?flags:flags+"g"))||[];
   var parts=inp.split(re);
   return parts.length+" part(s), split on "+seps.length+" match(es) ["+seps.slice(0,6).join(" | ")+(seps.length>6?" …":"")+"]:\n\n"+parts.map(function(p,i){return (i+1)+". "+(p===""?"(empty)":p);}).join("\n");
 }});
