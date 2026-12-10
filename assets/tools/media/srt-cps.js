/* Stackpile tool: srt-cps (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("srt-cps",{id:"srt-cps",cat:"Media",name:"Subtitle Readability Checker (CPS)",desc:"Check an SRT subtitle file the way streaming platforms do: characters-per-second, line length and cue duration — the three numbers that decide whether viewers can actually read your captions.",
 sample:"1\n00:00:01,000 --> 00:00:04,000\nData pipelines fail quietly,\nand bad data reaches dashboards.\n\n2\n00:00:04,500 --> 00:00:05,200\nThis cue flashes past far too quickly for anyone to read it properly at all",
 run:function(inp){
   function ts(s){var m=s.match(/(\d+):(\d+):(\d+),(\d+)/);return m?((+m[1])*3600+(+m[2])*60+(+m[3]))+(+m[4])/1000:0;}
   var blocks=inp.split(/\n\s*\n/),issues=[],count=0;
   blocks.forEach(function(b){
     var lines=b.split("\n").map(function(x){return x.trim();}).filter(Boolean);
     var ti=lines.findIndex(function(l){return l.indexOf("-->")>0;});
     if(ti<0)return;
     count++;
     var parts=lines[ti].split("-->").map(function(x){return x.trim();});
     var dur=ts(parts[1])-ts(parts[0]);
     var text=lines.slice(ti+1).join(" ");
     var cps=dur>0?text.length/dur:999;
     var maxLine=lines.slice(ti+1).reduce(function(a,l){return Math.max(a,l.length);},0);
     var probs=[];
     if(cps>20)probs.push("CPS "+cps.toFixed(0)+" (over the ~20 limit)");
     if(maxLine>42)probs.push("line of "+maxLine+" chars (over ~42)");
     if(dur<0.8)probs.push("duration "+dur.toFixed(1)+"s (under ~0.8s minimum)");
     if(probs.length)issues.push("  Cue "+count+": "+probs.join("; "));
   });
   if(!count)throw new Error("No SRT cues found — check the format (number, timing line with -->, text).");
   return ["Cues checked: "+count,"Issues: "+issues.length,""].concat(issues.length?issues:["All cues pass the standard broadcast checks (≤20 CPS, ≤42 chars/line, ≥0.8s)."]).join("\n");
 }});
