/* Stackpile tool: neumorphism (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("neumorphism",{id:"neumorphism",cat:"Design",name:"Neumorphism CSS Generator",desc:"Soft-UI surfaces done properly: pick the background colour and get the flat, concave, convex and pressed variants as CSS — the two-shadow trick (dark bottom-right, light top-left) computed from your colour, with a live preview.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="nmColor">Surface colour</label><input type="color" id="nmColor" value="#e8e2d6"></div><div><label class="f" for="nmDist">Shadow distance (px)</label><input type="number" id="nmDist" value="8" min="2" max="30"></div><div><label class="f" for="nmRadius">Corner radius (px)</label><input type="number" id="nmRadius" value="18" min="0" max="60"></div></div><div id="nmPrev" style="border-radius:14px;padding:26px;display:flex;gap:18px;flex-wrap:wrap;align-items:center"></div>',
 run:function(){
   var col=($("nmColor")&&$("nmColor").value)||"#e8e2d6";
   var dist=parseInt(($("nmDist")&&$("nmDist").value)||"8",10)||8;
   var rad=parseInt(($("nmRadius")&&$("nmRadius").value)||"18",10)||18;
   function shade(hex,amt){var n=parseInt(hex.slice(1),16),r=Math.max(0,Math.min(255,(n>>16)+amt)),g=Math.max(0,Math.min(255,((n>>8)&255)+amt)),b=Math.max(0,Math.min(255,(n&255)+amt));return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
   var dark=shade(col,-28),light=shade(col,28);
   var blur=dist*2;
   var flat=dist+"px "+dist+"px "+blur+"px "+dark+", -"+dist+"px -"+dist+"px "+blur+"px "+light;
   var prev=$("nmPrev");
   if(prev){prev.style.background=col;prev.innerHTML=["flat","concave","convex","pressed"].map(function(k){
     var sh=k==="pressed"?"inset "+flat:(k==="concave"||k==="convex")?flat:flat;
     var bg=k==="concave"?"linear-gradient(145deg, "+shade(col,-10)+", "+shade(col,10)+")":k==="convex"?"linear-gradient(145deg, "+shade(col,10)+", "+shade(col,-10)+")":col;
     return '<div style="width:92px;height:92px;border-radius:'+rad+'px;background:'+bg+';box-shadow:'+sh+';display:flex;align-items:center;justify-content:center;font-size:.78rem;font-weight:700;color:'+shade(col,-70)+'">'+k+"</div>";
   }).join("");}
   return [".neu-flat    { background: "+col+"; border-radius: "+rad+"px; box-shadow: "+flat+"; }",
     ".neu-pressed { background: "+col+"; border-radius: "+rad+"px; box-shadow: inset "+flat+"; }",
     ".neu-concave { background: linear-gradient(145deg, "+shade(col,-10)+", "+shade(col,10)+"); border-radius: "+rad+"px; box-shadow: "+flat+"; }",
     ".neu-convex  { background: linear-gradient(145deg, "+shade(col,10)+", "+shade(col,-10)+"); border-radius: "+rad+"px; box-shadow: "+flat+"; }",
     "","Neumorphism only works when the surface and the page share one colour ("+col+" here) and the contrast stays low — it fails accessibility checks for text, so keep it to containers and controls, never body copy."].join("\n");
 }});
