/* Stackpile tool: awg-converter (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("awg-converter",{id:"awg-converter",cat:"Utilities",name:"AWG Wire Gauge Converter",desc:"Convert American Wire Gauge sizes to the numbers the rest of the world uses: diameter in mm and inches, cross-section in mm², and DC resistance per kilometre for copper and aluminium. One size per line — 12, 4/0, 000 and -3 all work.",
 sample:"12",
 run:function(inp){
  var toks=(inp||"").split(/[\n,]+/).map(function(x){return x.trim().toUpperCase();}).filter(Boolean);
  if(!toks.length)throw new Error("Enter at least one AWG size, e.g. 12 or 4/0.");
  var metric=[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240];
  var out=["AWG → diameter · area · DC resistance at 20 °C",""];
  toks.forEach(function(t){
    var n;
    var mm=t.match(/^(\d)\/0$/);var zeros=t.match(/^0{2,4}$/);
    if(mm)n=-(parseInt(mm[1],10)-1);
    else if(zeros)n=-(t.length-1);
    else if(/^-?\d+$/.test(t))n=parseInt(t,10);
    else{out.push(t+" — not an AWG size I recognise (try 12, 0, 00, 1/0 or 4/0).");return;}
    if(n<-3||n>40){out.push(t+" — outside the AWG range (4/0 to 40).");return;}
    var din=0.005*Math.pow(92,(36-n)/39),dmm=din*25.4,area=Math.PI/4*dmm*dmm;
    var rcu=0.01724*1000/area,ral=0.02826*1000/area;
    var near=metric.reduce(function(b,x){return Math.abs(x-area)<Math.abs(b-area)?x:b;},metric[0]);
    var label=n<0?((-n+1)+"/0"):String(n);
    out.push("AWG "+label+": diameter "+dmm.toFixed(2)+" mm ("+din.toFixed(4)+" in) · area "+area.toFixed(2)+" mm² · copper "+rcu.toFixed(2)+" Ω/km · aluminium "+ral.toFixed(2)+" Ω/km · nearest metric size "+near+" mm²");
  });
  out.push("","Resistance is the plain DC figure for solid conductor at 20 °C; stranding, temperature and AC skin effect raise the working value. Ampacity is deliberately not printed: it depends on the insulation rating, bundling and your electrical code — read it from the code table for your installation, not from a converter.");
  return out.join("\n");
 }});
