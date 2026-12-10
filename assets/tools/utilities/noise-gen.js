/* Stackpile tool: noise-gen (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("noise-gen",{id:"noise-gen",cat:"Utilities",name:"Noise Generator (White · Pink · Brown)",desc:"Focus, sleep and test noise, generated locally and saved as WAV: white (equal energy per Hz), pink (equal per octave — the natural one), brown (deep rumble). Pick a type and a length; the file renders on this device.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="ngType">Noise type</label><select id="ngType"><option value="white">White — hiss, fans, masking</option><option value="pink">Pink — rain-like, sleep &amp; focus</option><option value="brown">Brown — deep rumble, storms</option></select></div><div><label class="f" for="ngSecs">Length (seconds)</label><input type="number" id="ngSecs" value="30" min="1" max="300"></div></div>',
 run:function(){
   var type=($("ngType")&&$("ngType").value)||"white";
   var secs=Math.max(1,Math.min(300,parseFloat(($("ngSecs")&&$("ngSecs").value)||"30")||30));
   var sr=44100,off=new OfflineAudioContext(1,Math.floor(secs*sr),sr),src=off.createBufferSource(),g=off.createGain();
   var buf=off.createBuffer(1,Math.floor(secs*sr),sr),d=buf.getChannelData(0);
   if(type==="white"){for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
   else if(type==="pink"){var b0=0,b1=0,b2=0;for(var j=0;j<d.length;j++){var w=Math.random()*2-1;b0=0.997*b0+0.029*w;b1=0.985*b1+0.032*w;b2=0.95*b2+0.048*w;d[j]=(b0+b1+b2+w*0.05)*3.2;}}
   else{var last=0;for(var k=0;k<d.length;k++){var w2=Math.random()*2-1;last=(last+0.02*w2)/1.02;d[k]=last*3.5;}}
   var fade=Math.min(sr,Math.floor(secs*sr/2));for(var fI=0;fI<fade;fI++){var t=fI/fade;d[fI]*=t;d[d.length-1-fI]*=t;}
   src.buffer=buf;g.gain.value=0.6;src.connect(g);g.connect(off.destination);src.start();
   off.startRendering().then(function(r){dlBlob(wavBlobFromBuffer(r),type+"-noise-"+secs+"s.wav");});
   return "Rendering "+secs+" s of "+type+" noise ("+(secs*44100*2/1048576).toFixed(1)+" MB as WAV). It lands on the green Download bar when rendering finishes — loop it in your player for all-night use.";
 }});
