/* Stackpile tool: ai-chat (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-chat",{id:"ai-chat",cat:"AI Tools",name:"AI Local Chat (Qwen2.5-0.5B, desktop-first)",desc:"A real large language model running entirely in your tab: first use downloads ~488 MB (Qwen2.5-0.5B-Instruct, Apache-2.0), then chat runs on your device via ONNX Runtime Web — no server, no API key, nothing uploaded, works offline. Desktop-first: on phones it is very slow, so the tool declines to load there. A 0.5B model is a pocket assistant, not a frontier model — good for drafts, rewrites and quick questions; weak at hard reasoning. Type /reset to clear the conversation (kept only in this tab's memory).",
 sample:"Rewrite this to sound warmer: Your subscription payment failed and your account will be paused tomorrow.",
 extras:'<label class="f" for="chatTemp">Style</label><select id="chatTemp"><option value="0.7">Balanced</option><option value="0.3">Precise (factual, repetitive)</option><option value="1.0">Creative (varied, riskier)</option></select>',
 run:function(inp){
   var text=(inp||"").trim();
   if(!text)throw new Error("Type a message first.");
   if(aiIsMobileClass())return AI_DESKTOP_GATE;
   if(text==="/reset"){AI_CHAT_HIST=[];return "Conversation cleared. The model stays loaded — type your next message.";}
   if(typeof AI_CHAT_HIST==="undefined")AI_CHAT_HIST=[];
   return aiLLM("onnx-community/Qwen2.5-0.5B-Instruct","toolMsg").then(function(m){
     AI_CHAT_HIST.push({role:"user",text:text});
     while(AI_CHAT_HIST.length>10)AI_CHAT_HIST.splice(0,2);
     var prompt="<|im_start|>system\nYou are a helpful assistant. Answer concisely and honestly.<|im_end|>\n";
     AI_CHAT_HIST.forEach(function(turn){
       prompt+="<|im_start|>"+turn.role+"\n"+turn.text+"<|im_end|>\n";
     });
     prompt+="<|im_start|>assistant\n";
     var ids=m.tok.encode(prompt);
     var temp=parseFloat(($("chatTemp")&&$("chatTemp").value)||"0.7");
     aiSetMsg("toolMsg","Thinking on your device… (a 0.5B model on CPU — allow a while)");
     return aiLLMGenerate(m,ids,{maxNew:250,temperature:temp,topP:0.9,eosIds:[151645,151643]}).then(function(gen){
       var reply=m.tok.decode(gen,true).trim();
       AI_CHAT_HIST.push({role:"assistant",text:reply});
       return [reply,"","— Qwen2.5-0.5B-Instruct (Apache-2.0), running in this tab via ONNX Runtime Web. Conversation so far: "+AI_CHAT_HIST.length+" messages, held only in this tab's memory. Type /reset in the input to start over."].join("\n");
     });
   });
 }});
