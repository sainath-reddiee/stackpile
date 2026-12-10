/* Stackpile tool: css-noise (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-noise",{id:"css-noise",cat:"Design",name:"CSS Noise Generator",desc:"Film-grain texture as pure CSS: a tiny inline SVG turbulence tile, no image file to host. Set the opacity and tile size, copy the snippet onto any element.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="cnOpacity">Opacity (0–1)</label><input type="number" id="cnOpacity" value="0.5" min="0.05" max="1" step="0.05"></div><div><label class="f" for="cnSize">Tile size (px)</label><input type="number" id="cnSize" value="180" min="60" max="400"></div></div>',
 run:function(){
   var op=parseFloat(($("cnOpacity")&&$("cnOpacity").value)||"0.5")||0.5;
   var size=parseInt(($("cnSize")&&$("cnSize").value)||"180",10)||180;
   var svg="<svg xmlns='http://www.w3.org/2000/svg' width='"+size+"' height='"+size+"'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='"+op+"'/></svg>";
   var uri="url(\"data:image/svg+xml,"+encodeURIComponent(svg)+"\")";
   return [".noise { position: relative; }",
     ".noise::after {",
     "  content: \"\"; position: absolute; inset: 0; pointer-events: none;",
     "  background-image: "+uri+";",
     "  background-size: "+size+"px "+size+"px;",
     "}",
     "",
     "The tile is "+size+"×"+size+" px at opacity "+op+" — small enough to inline in a stylesheet, large enough that the repeat never shows. Raise numOctaves to 3–4 for a rougher grain."].join("\n");
 }});
