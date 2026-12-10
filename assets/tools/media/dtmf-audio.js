/* Stackpile tool: dtmf-audio (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dtmf-audio",{id:"dtmf-audio",cat:"Media",name:"DTMF Tone Generator (Audio)",desc:"Hear the actual dual tones behind a phone number: type digits (0-9, *, #, A-D) and get a WAV of the keypad tones, 120 ms per digit with short gaps — the audible sibling of the DTMF Tone Chart.",
 sample:"1800555",
 run:function(inp){
   var rows={"1":[697,1209],"2":[697,1336],"3":[697,1477],"A":[697,1633],"4":[770,1209],"5":[770,1336],"6":[770,1477],"B":[770,1633],"7":[852,1209],"8":[852,1336],"9":[852,1477],"C":[852,1633],"*":[941,1209],"0":[941,1336],"#":[941,1477],"D":[941,1633]};
   var chars=inp.trim().toUpperCase().split("").filter(function(c){return c.trim();});
   if(!chars.length||chars.some(function(c){return !rows[c];}))throw new Error("Type keypad characters only: 0-9, *, #, A-D.");
   if(chars.length>64)throw new Error("Keep it to 64 digits or fewer.");
   var sr=44100,tone=0.12,gap=0.05,total=chars.length*(tone+gap);
   var off=new OfflineAudioContext(1,Math.ceil(total*sr),sr);
   chars.forEach(function(c,i){
     var t=i*(tone+gap),pair=rows[c];
     pair.forEach(function(fr){
       var o=off.createOscillator(),g=off.createGain();
       o.type="sine";o.frequency.value=fr;
       g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.22,t+0.012);g.gain.setValueAtTime(0.22,t+tone-0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+tone);
       o.connect(g);g.connect(off.destination);o.start(t);o.stop(t+tone+0.02);
     });
   });
   off.startRendering().then(function(r){dlBlob(wavBlobFromBuffer(r),"dtmf-tones.wav");});
   return "Rendering "+chars.length+" DTMF digit(s) — "+chars.join(" ")+" — as a WAV ("+total.toFixed(1)+" s). It lands on the green Download bar when rendering finishes.";
 }});
