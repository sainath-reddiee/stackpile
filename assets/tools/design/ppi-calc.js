/* Stackpile tool: ppi-calc (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ppi-calc",{id:"ppi-calc",cat:"Design",name:"Screen PPI Calculator",desc:"Pixels per inch and the physical size of a screen from its resolution and diagonal — the sharpness number behind every monitor and phone comparison. Type “1920x1080, 27”.",
 sample:"1920x1080, 27",
 run:function(inp){
  var m=(inp||"").match(/(\d+)\s*[x×]\s*(\d+)[,\s]+(\d+(?:\.\d+)?)/i);
  if(!m)throw new Error("Type resolution and diagonal inches, e.g. 1920x1080, 27.");
  var w=+m[1],h=+m[2],d=+m[3];
  var ppi=Math.sqrt(w*w+h*h)/d,pitch=25.4/ppi;
  var pw=d*(w/Math.sqrt(w*w+h*h))*2.54,ph=d*(h/Math.sqrt(w*w+h*h))*2.54;
  var scale=ppi>=400?"Phone-class sharpness — individual pixels invisible at normal distance":ppi>=220?"Retina-class at desktop distance":ppi>=110?"Standard desktop density":ppi>=80?"Low density — pixels visible up close":"Very low — a TV at distance, or a large-format display";
  return Math.round(ppi)+" PPI\nPixel pitch: "+pitch.toFixed(3)+" mm\nPhysical size: "+pw.toFixed(1)+" × "+ph.toFixed(1)+" cm ("+(pw/2.54).toFixed(1)+" × "+(ph/2.54).toFixed(1)+" in)\n"+scale+"\n\nFor reference: a 27″ 1440p monitor is ~109 PPI, a 27″ 4K is ~163 PPI, and most flagship phones sit between 400 and 500 PPI.";
 }});
