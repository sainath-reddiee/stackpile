/* Stackpile tool: freq-sweep (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("freq-sweep",{id:"freq-sweep",cat:"Media",name:"Frequency Sweep Generator",desc:"A tone that glides from a low frequency to a high one — for testing speakers and headphones, finding room rattles, and checking what your ears still catch. Rendered locally to a WAV file.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="fsStart">Start (Hz)</label><input type="number" id="fsStart" value="20" min="10" max="20000"></div><div><label class="f" for="fsEnd">End (Hz)</label><input type="number" id="fsEnd" value="16000" min="20" max="22050"></div><div><label class="f" for="fsSecs">Duration (seconds)</label><input type="number" id="fsSecs" value="10" min="1" max="60"></div><div><label class="f" for="fsType">Waveform</label><select id="fsType"><option value="sine">Sine (clean test tone)</option><option value="triangle">Triangle</option></select></div></div>',
 run:function(){
   var f0=parseFloat(($("fsStart")&&$("fsStart").value)||"20")||20,f1=parseFloat(($("fsEnd")&&$("fsEnd").value)||"16000")||16000;
   var secs=Math.max(1,Math.min(60,parseFloat(($("fsSecs")&&$("fsSecs").value)||"10")||10));
   var type=($("fsType")&&$("fsType").value)||"sine";
   var sr=44100,off=new OfflineAudioContext(1,Math.floor(secs*sr),sr),osc=off.createOscillator(),g=off.createGain();
   osc.type=type;osc.frequency.setValueAtTime(Math.max(10,f0),0);osc.frequency.exponentialRampToValueAtTime(Math.max(20,f1),secs);
   g.gain.setValueAtTime(0.0001,0);g.gain.exponentialRampToValueAtTime(0.5,0.3);g.gain.setValueAtTime(0.5,Math.max(0.3,secs-0.4));g.gain.exponentialRampToValueAtTime(0.0001,secs);
   osc.connect(g);g.connect(off.destination);osc.start();
   off.startRendering().then(function(r){dlBlob(wavBlobFromBuffer(r),"frequency-sweep.wav");});
   return "Rendering a "+secs+" s "+type+" sweep from "+f0+" Hz to "+f1+" Hz (logarithmic glide, short fades at both ends to avoid clicks). The WAV lands on the green Download bar when rendering finishes — play it quietly first: sweeps get loud in the midrange.";
 }});
