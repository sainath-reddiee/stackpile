/* Stackpile tool: viewport-units (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("viewport-units",{id:"viewport-units",cat:"Design",name:"Viewport Unit Calculator",desc:"Convert a pixel size into vw, vh, vmin and vmax for a given screen — responsive-design arithmetic.",sample:"",
 extras:'<div class="row"><div><label class="f" for="vuW">Viewport width (px)</label><input type="number" id="vuW" value="1440"></div><div><label class="f" for="vuH">Viewport height (px)</label><input type="number" id="vuH" value="900"></div><div><label class="f" for="vuPx">Size to convert (px)</label><input type="number" id="vuPx" value="72"></div></div>',
 noInput:true,
 run:function(){var w=parseFloat($("vuW").value)||0,h=parseFloat($("vuH").value)||0,px=parseFloat($("vuPx").value)||0;if(!(w>0&&h>0))throw new Error("Viewport dimensions must be positive.");function f(x){return (Math.round(x*100)/100).toString();}return [px+"px on a "+w+"×"+h+" viewport:","  = "+f(px/w*100)+"vw","  = "+f(px/h*100)+"vh","  = "+f(px/Math.min(w,h)*100)+"vmin","  = "+f(px/Math.max(w,h)*100)+"vmax","And back: 1vw = "+f(w/100)+"px · 1vh = "+f(h/100)+"px"].join("\n");}});
