/* Stackpile tool: caption-formatter (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("caption-formatter",{id:"caption-formatter",cat:"Social & Marketing",name:"Caption Formatter (Line Breaks & Hashtags)",desc:"Tidy a social caption the way the platforms demand: blank lines that survive Instagram and LinkedIn (a line of invisible filler where the apps would collapse yours), hashtags gathered into a clean block at the end, trailing spaces stripped — plus character counts for the caption as written.",
 sample:"Launch day for the new dashboard\n\nThree months of work, one very tired team.\n\n#DataEngineering #Snowflake #LaunchDay",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste a caption first.");
   var tags=[];var seen={};
   var body=inp.replace(/#[\p{L}\p{N}_]+/gu,function(t){var k=t.toLowerCase();if(!seen[k]){seen[k]=1;tags.push(t);}return "";});
   body=body.split("\n").map(function(l){return l.replace(/\s+$/,"");}).join("\n").replace(/\n{3,}/g,"\n\n").trim();
   var kept=body.split("\n").map(function(l){return l.trim()===""?"⠀":l;}).join("\n");
   var out=kept+(tags.length?"\n\n"+tags.join(" "):"");
   return ["--- Formatted caption (copy this) ---",out,"","--- Counts ---","Characters: "+out.length+" · words: "+(out.split(/\s+/).filter(Boolean).length)+" · hashtags: "+tags.length,"Blank lines carry an invisible braille-blank line (U+2800) — that is what stops Instagram and LinkedIn collapsing them. X and Threads keep real blank lines, so for those, paste the caption as you typed it."].join("\n");
 }});
