/* Stackpile tool: ai-code (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-code",{id:"ai-code",cat:"AI Tools",name:"AI Code Helper (Qwen2.5-Coder-0.5B, desktop-first)",desc:"A small code-specialised language model running entirely in your tab: first use downloads ~610 MB (Qwen2.5-Coder-0.5B-Instruct, Apache-2.0), then it answers coding questions, explains errors and drafts functions on your device via ONNX Runtime Web — no server, no API key, nothing uploaded. Desktop-first (phones are declined, like Local Chat). Treat output as a junior pair-programmer's draft: check it before running it.",
 sample:"Write a Python function that reads a CSV and returns the count of rows per distinct value in a given column, using only the standard library.",
 extras:'<label class="f" for="codeTemp">Style</label><select id="codeTemp"><option value="0.3">Precise</option><option value="0.6">Balanced</option></select>',
 run:function(inp){
   var text=(inp||"").trim();
   if(!text)throw new Error("Describe the coding task or paste the code and your question.");
   if(aiIsMobileClass())return AI_DESKTOP_GATE;
   return aiLLM("onnx-community/Qwen2.5-Coder-0.5B-Instruct","toolMsg").then(function(m){
     var prompt="<|im_start|>system\nYou are an expert coding assistant. Answer with working code and a brief explanation. Prefer Python and SQL when the language is not specified.<|im_end|>\n<|im_start|>user\n"+text+"<|im_end|>\n<|im_start|>assistant\n";
     var ids=m.tok.encode(prompt);
     var temp=parseFloat(($("codeTemp")&&$("codeTemp").value)||"0.3");
     aiSetMsg("toolMsg","Thinking on your device… (a 0.5B model on CPU — allow a while)");
     return aiLLMGenerate(m,ids,{maxNew:400,temperature:temp,topP:0.9,eosIds:[151645,151643]}).then(function(gen){
       var reply=m.tok.decode(gen,true).trim();
       return [reply,"","— Qwen2.5-Coder-0.5B-Instruct (Apache-2.0), running in this tab via ONNX Runtime Web. Generated code is a draft: read it, test it, and never paste-run it blind — small models confidently produce plausible-looking bugs. Nothing was uploaded."].join("\n");
     });
   });
 }});
