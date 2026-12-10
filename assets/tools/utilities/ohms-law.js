/* Stackpile tool: ohms-law (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ohms-law",{id:"ohms-law",cat:"Utilities",name:"Ohm's Law & Power Calculator",desc:"Give any two of voltage, current, resistance and power — get the other two, from V = I × R and P = V × I. The electrician's and electronics hobbyist's first calculation.",
 sample:"V=12, I=2",
 run:function(inp){
  var v={};inp.split(/[,\n;]+/).forEach(function(p){var m=p.trim().match(/^([VIRP])\s*=\s*([\d.]+)$/i);if(m)v[m[1].toUpperCase()]=parseFloat(m[2]);});
  if(Object.keys(v).length<2)throw new Error("Give any two of V, I, R, P — e.g. \"V=12, I=2\" or \"R=100, P=25\".");
  var V=v.V,I=v.I,R=v.R,P=v.P;
  if(V===undefined&&I!==undefined&&R!==undefined)V=I*R;
  if(I===undefined&&V!==undefined&&R!==undefined)I=V/R;
  if(R===undefined&&V!==undefined&&I!==undefined)R=V/I;
  if(P===undefined&&V!==undefined&&I!==undefined)P=V*I;
  if(V===undefined&&P!==undefined&&I!==undefined)V=P/I;
  if(I===undefined&&P!==undefined&&V!==undefined)I=P/V;
  if(R===undefined&&P!==undefined&&I!==undefined)R=P/(I*I);
  if(R===undefined&&V!==undefined&&P!==undefined)R=V*V/P;
  if(V===undefined&&P!==undefined&&R!==undefined)V=Math.sqrt(P*R);
  if(I===undefined&&P!==undefined&&R!==undefined)I=Math.sqrt(P/R);
  if(P===undefined&&I!==undefined&&R!==undefined)P=I*I*R;
  function f(x){return x===undefined||!isFinite(x)?"—":(Math.round(x*1000)/1000).toLocaleString("en-US");}
  return ["Voltage  V = "+f(V)+" volts","Current  I = "+f(I)+" amps","Resistance R = "+f(R)+" Ω","Power    P = "+f(P)+" watts","","From V = I × R and P = V × I. Check the power figure against your resistor / fuse / wire rating — that is the number that decides what gets hot."].join("\n");
 }});
