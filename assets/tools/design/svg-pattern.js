/* Stackpile tool: svg-pattern (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("svg-pattern",{id:"svg-pattern",cat:"Design",name:"SVG Pattern Generator",desc:"A repeating background pattern as inline SVG plus the CSS that tiles it — dots, grid or diagonal stripes, in your colours and size.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="spType">Pattern</label><select id="spType"><option value="dots">Dots</option><option value="grid">Grid</option><option value="diagonal">Diagonal stripes</option></select></div><div><label class="f" for="spSize">Tile size (px)</label><input type="number" id="spSize" value="24" min="6" max="120"></div><div><label class="f" for="spWidth">Line / dot size (px)</label><input type="number" id="spWidth" value="2" min="1" max="20"></div></div><div class="row"><div><label class="f" for="spFg">Pattern colour</label><input type="text" id="spFg" value="#26190E"></div><div><label class="f" for="spBg">Background colour</label><input type="text" id="spBg" value="#FFF6E9"></div></div>',
 noInput:true,
 run:function(){
  var type=($("spType")&&$("spType").value)||"dots";
  var S=Math.max(6,Math.min(120,parseInt(($("spSize")&&$("spSize").value)||"24",10)||24));
  var W=Math.max(1,Math.min(20,parseInt(($("spWidth")&&$("spWidth").value)||"2",10)||2));
  var fg=(($("spFg")&&$("spFg").value)||"").trim(),bg=(($("spBg")&&$("spBg").value)||"").trim();
  if(!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(fg)||!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(bg))throw new Error("Enter hex colours like #26190E.");
  var inner="";
  if(type==="dots")inner='<circle cx="'+(S/2)+'" cy="'+(S/2)+'" r="'+(W+0.5)+'" fill="'+fg+'"/>';
  else if(type==="grid")inner='<path d="M '+S+' 0 H 0 V '+S+'" fill="none" stroke="'+fg+'" stroke-width="'+W+'"/>';
  else inner='<rect x="'+(-S/2)+'" y="'+(S/2-W/2)+'" width="'+(2*S)+'" height="'+W+'" fill="'+fg+'" transform="rotate(-45 '+S/2+' '+S/2+')"/>';
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+S+'" height="'+S+'"><rect width="'+S+'" height="'+S+'" fill="'+bg+'"/>'+inner+'</svg>';
  var css='.pattern {\n  background-color: '+bg+';\n  background-image: url("data:image/svg+xml,'+encodeURIComponent(svg)+'");\n  background-size: '+S+'px '+S+'px;\n}';
  return ["SVG tile:",svg,"","CSS:",css,"","The tile repeats seamlessly — the grid draws only its top and left edges because the neighbouring tile supplies the other two."].join("\n");
 }});
