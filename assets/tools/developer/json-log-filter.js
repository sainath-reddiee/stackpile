/* Stackpile tool: json-log-filter (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-log-filter",{id:"json-log-filter",cat:"Developer",name:"JSON Log Filter (JSONL)",desc:"Filter a JSON-lines log the way you actually triage one: by level, by a field value, and by free text — and get the matching lines back as readable JSON plus the counts that tell you whether the filter is the story (400 ERRORs) or a footnote (2). Non-JSON lines are counted, not silently dropped.",
 sample:'{"ts":"2026-12-09T10:15:01Z","level":"INFO","service":"etl","msg":"run started","run_id":"r-118"}\n{"ts":"2026-12-09T10:15:04Z","level":"ERROR","service":"etl","msg":"orders extract failed: timeout","run_id":"r-118"}\n{"ts":"2026-12-09T10:15:05Z","level":"WARN","service":"etl","msg":"retrying extract","run_id":"r-118"}\n{"ts":"2026-12-09T10:15:09Z","level":"ERROR","service":"billing","msg":"invoice job failed: timeout","run_id":"r-119"}\nnot json at all\n{"ts":"2026-12-09T10:16:01Z","level":"INFO","service":"etl","msg":"run finished","run_id":"r-118"}',
 extras:'<div class="row"><div><label class="f" for="jlfField">Level field name</label><input type="text" id="jlfField" value="level"></div><div><label class="f" for="jlfLevel">Level equals (blank = any)</label><input type="text" id="jlfLevel" value="ERROR"></div><div><label class="f" for="jlfContains">Line contains</label><input type="text" id="jlfContains" placeholder="e.g. timeout"></div><div><label class="f" for="jlfKeyVal">Field = value (e.g. service=etl)</label><input type="text" id="jlfKeyVal" placeholder="optional"></div></div>',
 run:function(inp){
   var lf=($("jlfField")&&$("jlfField").value.trim())||"level";
   var lv=($("jlfLevel")&&$("jlfLevel").value.trim())||"";
   var contains=($("jlfContains")&&$("jlfContains").value)||"";
   var kv=($("jlfKeyVal")&&$("jlfKeyVal").value.trim())||"";
   var kvK=null,kvV=null;
   if(kv){var ix=kv.indexOf("=");if(ix<1)throw new Error("Field filter must look like service=etl");kvK=kv.slice(0,ix).trim();kvV=kv.slice(ix+1).trim();}
   var total=0,bad=0,matched=[],byLevel={};
   inp.split("\n").forEach(function(line){
     var L=line.trim();if(!L)return;total++;
     var o;try{o=JSON.parse(L);}catch(e){bad++;return;}
     var lvl=o[lf]!==undefined?String(o[lf]):"(no "+lf+")";
     byLevel[lvl]=(byLevel[lvl]||0)+1;
     if(lv&&lvl.toLowerCase()!==lv.toLowerCase())return;
     if(contains&&L.indexOf(contains)<0)return;
     if(kvK&&String(o[kvK])!==kvV)return;
     matched.push(o);
   });
   if(!total)throw new Error("Paste some JSON-lines first (one JSON object per line).");
   var head=["Lines: "+total+" · Parsed: "+(total-bad)+" · Not JSON: "+bad+" · Matched: "+matched.length,
     "By "+lf+": "+Object.keys(byLevel).map(function(k){return k+" "+byLevel[k];}).join(" · "),
     ""];
   var body=matched.slice(0,200).map(function(o){return JSON.stringify(o,null,1).replace(/\n/g," ");});
   if(matched.length>200)body.push("… and "+(matched.length-200)+" more matches (first 200 shown) — narrow the filter to see the rest.");
   if(!matched.length)body.push("No lines matched — loosen one filter at a time; the counts above show what the log actually contains.");
   return head.concat(body).join("\n");
 }});
