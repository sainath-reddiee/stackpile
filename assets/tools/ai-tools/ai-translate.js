/* Stackpile tool: ai-translate (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-translate",{id:"ai-translate",cat:"AI Tools",name:"AI Translation (OPUS-MT, offline)",desc:"First use downloads ~100 MB for the language pair you pick (OPUS-MT, Apache-2.0); translation then runs fully on your device via ONNX Runtime Web — your text is never uploaded, works offline after the download, and no API key exists anywhere in the flow. The non-commercial NLLB-200 model is deliberately not used.",
 sample:"The pipeline finished at midnight and the warehouse bill doubled, so the team added auto-suspend and cut costs by a third.",
 extras:'<label class="f" for="trPair">Language pair</label><select id="trPair"><option value="en-es">English → Spanish (~107 MB)</option><option value="es-en">Spanish → English (~108 MB)</option><option value="en-de">English → German (~101 MB)</option><option value="en-fr">English → French (~102 MB)</option></select>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste the text to translate first.");
   var pair=(($("trPair")&&$("trPair").value)||"en-es");
   var repo="Xenova/opus-mt-"+pair;
   return aiSeq2Seq(repo,"toolMsg").then(function(m){
     var srcIds=m.tok.encode(inp.slice(0,4000));
     aiSetMsg("toolMsg","Translating on your device…");
     return aiS2SEncode(m,srcIds).then(function(enc){
       var startId=(m.gen&&m.gen.decoder_start_token_id!==undefined)?m.gen.decoder_start_token_id:((m.cfg&&m.cfg.decoder_start_token_id)!==undefined?m.cfg.decoder_start_token_id:65000);
       var eosId=(m.gen&&m.gen.eos_token_id!==undefined)?m.gen.eos_token_id:0;
       return aiS2SDecode(m,enc,{startId:startId,eosIds:[eosId],maxNew:220}).then(function(ids){
         var out=m.tok.decode(ids,true);
         return [out,"","— OPUS-MT "+pair+" (Apache-2.0), translated on your device via ONNX Runtime Web. Expect ~85% of big-cloud translation quality (research estimate): idioms, names and domain terms like “pipeline” can come out literal. Nothing was uploaded."].join("\n");
       });
     });
   });
 }});
