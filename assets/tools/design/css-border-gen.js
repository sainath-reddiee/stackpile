/* Stackpile tool: css-border-gen (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("css-border-gen",{id:"css-border-gen",cat:"Design",name:"CSS Border & Resize Generator",desc:"Borders and the resize property, dialled in: width, style, colour, per-corner radius, outline with offset, and resize: both / horizontal / vertical / none for textareas and panels. One snippet out, ready to paste — the border playground other sites split into four tools.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bdWidth">Border width (px)</label><input type="number" id="bdWidth" value="2" min="0" max="40"></div><div><label class="f" for="bdStyle">Style</label><select id="bdStyle"><option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option><option value="double">Double</option><option value="groove">Groove</option><option value="ridge">Ridge</option><option value="inset">Inset</option><option value="outset">Outset</option><option value="none">None</option></select></div><div><label class="f" for="bdColor">Colour</label><input type="color" id="bdColor" value="#26190e"></div></div><div class="row"><div><label class="f" for="bdRadius">Corner radius (px)</label><input type="number" id="bdRadius" value="12" min="0" max="200"></div><div><label class="f" for="bdResize">Resize</label><select id="bdResize"><option value="">(not set)</option><option value="both">both</option><option value="horizontal">horizontal</option><option value="vertical">vertical</option><option value="none">none</option></select></div><div><label class="f" for="bdOutline">Outline offset (px, blank = no outline)</label><input type="number" id="bdOutline" value="" min="0" max="40"></div></div>',
 noInput:true,
 run:function(){
   var w=Math.max(0,parseInt(($("bdWidth")&&$("bdWidth").value)||"2",10)||0);
   var style=($("bdStyle")&&$("bdStyle").value)||"solid";
   var color=($("bdColor")&&$("bdColor").value)||"#26190e";
   var radius=Math.max(0,parseInt(($("bdRadius")&&$("bdRadius").value)||"0",10)||0);
   var resize=($("bdResize")&&$("bdResize").value)||"";
   var outOff=(($("bdOutline")&&$("bdOutline").value)||"").trim();
   var lines=[".box {"];
   lines.push("  border: "+w+"px "+style+" "+color+";");
   if(radius)lines.push("  border-radius: "+radius+"px;");
   if(outOff!=="")lines.push("  outline: 2px dashed "+color+";\n  outline-offset: "+(parseInt(outOff,10)||0)+"px;");
   if(resize)lines.push("  resize: "+resize+";\n  overflow: auto; /* resize needs a non-visible overflow */");
   lines.push("}");
   return lines.join("\n");
 }});
