/* Stackpile tool: thread-splitter (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("thread-splitter",{id:"thread-splitter",cat:"Social & Marketing",name:"Thread Splitter",desc:"Split a long post into numbered X/Threads-sized chunks at word boundaries — write long, post threaded.",
 sample:"Shipping a tools hub for data engineers today. It has a SQL formatter, a cron explainer, a Snowflake cost calculator, dbt and Airflow generators, a full PDF suite and a directory of the entire data stack — all running in the browser with nothing uploaded anywhere.",
 extras:'<label class="f" for="thLimit">Characters per post</label><input type="number" id="thLimit" value="280" min="50" max="3000">',
 run:function(inp){
   var limit=Math.max(50,parseInt(($("thLimit")&&$("thLimit").value)||"280",10)||280),reserve=8,words=inp.split(/\s+/),chunks=[],cur="";
   words.forEach(function(w){if((cur+" "+w).trim().length>limit-reserve){if(cur)chunks.push(cur.trim());cur=w;}else cur+=" "+w;});
   if(cur.trim())chunks.push(cur.trim());
   return chunks.map(function(c,i){return (i+1)+"/"+chunks.length+"  "+c;}).join("\n\n");
 }});
