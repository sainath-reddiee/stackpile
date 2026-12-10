/* Stackpile tool: css-bg-gen (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-bg-gen",{id:"css-bg-gen",cat:"Design",name:"CSS Background Generator",desc:"Build a background declaration the visual way: solid colour, a two-stop linear or radial gradient, or a dot / grid pattern made from layered gradients — with size, angle and repeat controls. The CSS comes out ready to paste; the pattern modes use the classic gradient-layer technique, no images involved.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bgType">Type</label><select id="bgType"><option value="solid">Solid colour</option><option value="linear">Linear gradient</option><option value="radial">Radial gradient</option><option value="dots">Dot pattern</option><option value="grid">Grid pattern</option></select></div><div><label class="f" for="bgC1">Colour 1</label><input type="color" id="bgC1" value="#0f766e"></div><div><label class="f" for="bgC2">Colour 2 / background</label><input type="color" id="bgC2" value="#f2517c"></div></div><div class="row"><div><label class="f" for="bgAngle">Gradient angle (deg)</label><input type="number" id="bgAngle" value="135"></div><div><label class="f" for="bgSize">Pattern size (px)</label><input type="number" id="bgSize" value="24"></div></div>',
 noInput:true,
 run:function(){
   var type=($("bgType")&&$("bgType").value)||"solid";
   var c1=($("bgC1")&&$("bgC1").value)||"#0f766e";
   var c2=($("bgC2")&&$("bgC2").value)||"#f2517c";
   var angle=parseInt(($("bgAngle")&&$("bgAngle").value)||"135",10)||0;
   var size=Math.max(4,parseInt(($("bgSize")&&$("bgSize").value)||"24",10)||24);
   if(type==="solid")return ".box {\n  background-color: "+c1+";\n}";
   if(type==="linear")return ".box {\n  background: linear-gradient("+angle+"deg, "+c1+", "+c2+");\n}";
   if(type==="radial")return ".box {\n  background: radial-gradient(circle at center, "+c1+", "+c2+");\n}";
   if(type==="dots")return ".box {\n  background-color: "+c2+";\n  background-image: radial-gradient("+c1+" 1.5px, transparent 1.6px);\n  background-size: "+size+"px "+size+"px;\n}";
   return ".box {\n  background-color: "+c2+";\n  background-image:\n    linear-gradient("+c1+" 1px, transparent 1px),\n    linear-gradient(90deg, "+c1+" 1px, transparent 1px);\n  background-size: "+size+"px "+size+"px;\n}";
 }});
