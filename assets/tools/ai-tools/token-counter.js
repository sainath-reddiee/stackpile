/* Stackpile tool: token-counter (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("token-counter",{id:"token-counter",cat:"AI Tools",name:"LLM Token Counter (Estimate)",desc:"Estimate token count and cost for a prompt — ~4 characters per token for English, shown with the maths so you can sanity-check it.",
 sample:"Paste your prompt here to estimate its tokens and what it costs to send to a model.",
 extras:'<label class="f" for="tkPrice">Price per 1M input tokens ($)</label><input type="number" id="tkPrice" value="3" step="0.5">',
 run:function(inp){var words=(inp.match(/\S+/g)||[]).length;var estChars=Math.ceil(inp.length/4);var estWords=Math.ceil(words*1.33);var est=Math.round((estChars+estWords)/2);var price=parseFloat(($("tkPrice")&&$("tkPrice").value)||"3");return ["Characters: "+inp.length,"Words:      "+words,"Est. tokens: ~"+est.toLocaleString()+" (average of char/4 and words×1.33 heuristics)","","Est. input cost at $"+price+"/1M tokens: $"+(est/1e6*price).toFixed(4),"","Estimates only — code, JSON and non-English text tokenise differently. Count exactly with the model's own tokenizer before budgeting."].join("\n");}});
