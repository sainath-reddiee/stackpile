/* Stackpile tool: text-scrub (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-scrub",{id:"text-scrub",cat:"Text",name:"Remove Punctuation & Accents",desc:"Two cleanups other sites sell separately, one pass: strip punctuation marks out of text, and / or strip accents and diacritics (é → e, ñ → n, ü → u) by decomposing characters and dropping the combining marks. Smart quotes can be straightened in the same pass. What was removed is counted under the result.",
 sample:"Café — “naïve” résumé, señor! It's 100% ready…",
 extras:'<label class="check"><input type="checkbox" id="tsPunct" checked> Remove punctuation</label><label class="check"><input type="checkbox" id="tsAccents" checked> Remove accents / diacritics</label><label class="check"><input type="checkbox" id="tsSmart"> Straighten smart quotes</label>',
 run:function(inp){
   var s=inp,notes=[];
   if($("tsSmart")&&$("tsSmart").checked){
     s=s.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,"...");
     notes.push("smart quotes straightened");
   }
   if($("tsAccents")&&$("tsAccents").checked){
     var before=s.length;
     s=s.normalize("NFD").replace(/[̀-ͯ]/g,"");
     notes.push("accents stripped ("+(before-s.length)+" combining mark(s) dropped)");
   }
   if($("tsPunct")&&$("tsPunct").checked){
     var removed=(s.match(/[^\p{L}\p{N}\s]/gu)||[]).length;
     s=s.replace(/[^\p{L}\p{N}\s]/gu,"");
     notes.push(removed+" punctuation mark(s) removed");
   }
   if(!notes.length)throw new Error("Tick at least one cleanup first.");
   return s+"\n\n— "+notes.join(" · ");
 }});
