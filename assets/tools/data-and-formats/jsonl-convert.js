/* Stackpile tool: jsonl-convert (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("jsonl-convert",{id:"jsonl-convert",cat:"Data & Formats",name:"JSON Lines ⇄ JSON Array",desc:"Convert between JSON Lines (one JSON value per line — the log, streaming and LLM-dataset format) and a single JSON array.",
 sample:'{"id":1,"event":"login"}\n{"id":2,"event":"purchase"}\n{"id":3,"event":"logout"}',
 extras:'<label class="f" for="jlMode">Direction</label><select id="jlMode"><option value="toArray">JSON Lines → JSON array</option><option value="toLines">JSON array → JSON Lines</option></select>',
 run:function(inp){
  var mode=($("jlMode")&&$("jlMode").value)||"toArray";
  if(mode==="toLines"){var data=JSON.parse(inp);var arr=Array.isArray(data)?data:[data];return arr.map(function(x){return JSON.stringify(x);}).join("\n")+"\n\n-- "+arr.length+" line(s).";}
  var vals=[],lines=inp.split("\n");for(var i=0;i<lines.length;i++){var l=lines[i].trim();if(!l)continue;try{vals.push(JSON.parse(l));}catch(e){throw new Error("Line "+(i+1)+" is not valid JSON: "+e.message);}}
  if(!vals.length)throw new Error("No JSON Lines found — one JSON value per line.");
  return JSON.stringify(vals,null,2)+"\n\n-- "+vals.length+" value(s) collected into an array.";
 }});
