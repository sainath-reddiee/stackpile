/* Stackpile tool: thumbmark (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
(function(){
function tmEsc(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
var INKS={black:"#161616",blue:"#1d3fae",red:"#b91c1c",violet:"#6d28d9"};
function tmInk(){
 var sel=($("tmInk")&&$("tmInk").value)||"black";
 if(sel==="custom"){var c=($("tmInkCustom")&&$("tmInkCustom").value)||"#161616";
  return /^#[0-9a-f]{6}$/i.test(c)?c:"#161616";}
 return INKS[sel]||INKS.black;
}
function tmSensitivity(){
 var v=parseFloat(($("tmSensitivity")&&$("tmSensitivity").value)||"60");
 return Math.max(10,Math.min(100,isNaN(v)?60:v));
}
function tmSvg(name,transparent){
 var n=Math.min(6,Math.max(1,parseInt(($("tmCount")&&$("tmCount").value)||"3",10)||3));
 var ink=tmInk(),sens=tmSensitivity();
 var guideOpacity=(0.25+sens/100*0.75).toFixed(2);
 var guideWidth=(1+sens/50).toFixed(1);
 var boxes="";
 for(var i=0;i<n;i++){
  boxes+='<rect x="'+(30+i*180)+'" y="70" width="150" height="170" fill="none" stroke="'+ink+'" stroke-opacity="'+guideOpacity+'" stroke-width="'+guideWidth+'" rx="8"/>'
   +'<text x="'+(105+i*180)+'" y="265" font-size="12" text-anchor="middle" fill="'+ink+'">Thumb impression '+(i+1)+'</text>';
 }
 var w=60+n*180;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="300" viewBox="0 0 '+w+' 300">'
  +(transparent?"":'<rect x="0" y="0" width="'+w+'" height="300" fill="#ffffff"/>')
  +'<text x="30" y="35" font-size="18" font-weight="700" fill="'+ink+'">Thumb Impression — '+tmEsc(name)+'</text>'
  +'<text x="30" y="55" font-size="12" fill="'+ink+'">Date: '+new Date().toLocaleDateString("en-IN")
  +' · Press inked thumb fully inside each box, do not roll. Ink-pad sensitivity guide: '+sens+'%.</text>'
  +boxes+'</svg>';
}
if(typeof window!=="undefined"){
 window.__thumbmarkTest={INKS:INKS,svg:tmSvg,esc:tmEsc};
 window.__tmDownloadPng=function(){
  var inp=document.querySelector("[data-tool-input]")||document.getElementById("toolInput");
  var name=((inp&&inp.value)||"").trim()||"Name";
  var svg=tmSvg(name,true);
  var img=new Image();
  img.onload=function(){
   var scale=3,cv=document.createElement("canvas");
   cv.width=img.width*scale;cv.height=img.height*scale;
   var ctx=cv.getContext("2d");
   ctx.clearRect(0,0,cv.width,cv.height); /* transparent background */
   ctx.drawImage(img,0,0,cv.width,cv.height);
   cv.toBlob(function(blob){
    if(blob&&typeof dlBlob==="function")dlBlob(blob,"thumbmark-transparent.png");
   },"image/png");
  };
  img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
 };
}
__lazyFill("thumbmark",{id:"thumbmark",cat:"Business & Finance",name:"Thumbmark Maker (SVG Sheet)",
 desc:"Generate a printable thumb-impression sheet as SVG — name, date and bordered impression boxes for forms and agreements, in black, blue, red, violet or a custom ink colour, with an ink-pad sensitivity guide. Download the sheet as SVG text or as a transparent-background PNG.",
 sample:"Asha Verma",
 extras:'<label class="f" for="tmCount">Impression boxes</label><input type="number" id="tmCount" value="3" min="1" max="6">'
 +'<label class="f" for="tmInk">Ink colour</label><select id="tmInk"><option value="black" selected>Black</option><option value="blue">Blue</option><option value="red">Red</option><option value="violet">Violet</option><option value="custom">Custom…</option></select>'
 +'<label class="f" for="tmInkCustom">Custom ink colour</label><input type="color" id="tmInkCustom" value="#161616">'
 +'<label class="f" for="tmSensitivity">Ink-pad sensitivity guide (%) — firmer press, bolder guide</label><input type="range" id="tmSensitivity" min="10" max="100" value="60">'
 +'<div class="w-row"><button type="button" class="act2" onclick="window.__tmDownloadPng&&window.__tmDownloadPng()">Download transparent PNG</button></div>'
 +'<p class="mono" style="font-size:.85rem;margin:8px 0">The PNG has a transparent background (no white page) so it drops onto a form scan cleanly. Run the tool for the printable SVG sheet.</p>',
 run:function(inp){var name=inp.trim()||"Name";
  return tmSvg(name,false)+'\n\n-- Save as thumbmark.svg and print at 100% scale, or use Download transparent PNG above.';}});
})();
