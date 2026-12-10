/* Stackpile tool: tts (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("tts",{id:"tts",cat:"Media",name:"Text to Speech (Browser Voice)",desc:"Read text aloud with your device's built-in speech voice — zero download, works instantly, nothing uploaded. For real neural quality, use Kokoro Neural Text to Speech in AI Tools (Batch 10): Kokoro-82M running on-device via the GPL-free G2P-ONNX phonemizer. This browser-voice tool remains the lightweight fallback, and does not pretend to be neural.",
 sample:"All nightly pipelines completed. Warehouse spend is within budget.",
 run:function(inp){
   if(!inp.trim())throw new Error("Enter text to read aloud.");
   if(!("speechSynthesis" in window))return "Speech synthesis isn't available in this browser. Your text is "+inp.length+" characters, about "+Math.max(1,Math.round(inp.split(/\s+/).length/150))+" minute(s) spoken.";
   var u=new SpeechSynthesisUtterance(inp.slice(0,600));window.speechSynthesis.cancel();window.speechSynthesis.speak(u);
   return "Speaking now (first 600 characters)… use your device volume controls. Estimated spoken length: ~"+Math.max(1,Math.round(inp.split(/\s+/).length/150))+" min.";
 }});
