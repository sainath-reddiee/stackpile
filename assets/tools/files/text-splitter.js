/* Stackpile tool: text-splitter (Files). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-splitter",{id:"text-splitter",cat:"Files",name:"Text File Splitter (by size)",desc:"Split long text into numbered chunks of at most N characters, breaking at spaces — for pasting into tools with input limits, chunking documents for an LLM, or splitting a giant SQL script.",
 sample:"Data pipelines fail quietly and bad data reaches dashboards. Freshness checks catch the pipelines that never ran. Testing at each stage catches the rest.",
 extras:'<label class="f" for="tsChars">Max characters per chunk</label><input type="number" id="tsChars" value="2000" min="100" max="100000">',
 run:function(inp){
   var lim=Math.max(100,parseInt(($("tsChars")&&$("tsChars").value)||"2000",10)||2000);
   if(!inp.trim())throw new Error("Paste the text to split.");
   var chunks=[],rest=inp;
   while(rest.length>lim){
     var cut=rest.lastIndexOf(" ",lim); if(cut<lim*0.5)cut=lim;
     chunks.push(rest.slice(0,cut).trim()); rest=rest.slice(cut).trim();
   }
   if(rest)chunks.push(rest);
   return chunks.map(function(c,i){return "--- CHUNK "+(i+1)+"/"+chunks.length+" ("+c.length.toLocaleString()+" chars) ---\n"+c;}).join("\n\n")+"\n\n-- "+chunks.length+" chunk(s) from "+inp.length.toLocaleString()+" characters";
 }});
