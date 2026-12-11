/* Stackpile tool: wallpaper-gen (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("wallpaper-gen",{id:"wallpaper-gen",cat:"Images",name:"Wallpaper & Background Generator",desc:"Generate a background image at preset or custom sizes — preview and download always match: mesh gradients, linear gradients, noise grain, dots, grids, stripes, waves and checks in your two colours — for slides, posts, stream overlays and phone wallpapers. Drawn on a local canvas and downloaded as PNG.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="wpSize">Size</label><select id="wpSize"><option value="1920x1080">1920 × 1080 — desktop / slide</option><option value="1080x1920">1080 × 1920 — phone</option><option value="2560x1440">2560 × 1440 — QHD desktop</option><option value="1200x630">1200 × 630 — link preview</option><option value="1080x1080">1080 × 1080 — square post</option></select></div><div><label class="f" for="wpStyle">Style</label><select id="wpStyle"><option value="mesh">Mesh gradient</option><option value="linear">Linear gradient</option><option value="noise">Noise texture</option><option value="dots">Dots pattern</option><option value="grid">Grid pattern</option><option value="stripes">Stripes</option><option value="waves">Waves</option><option value="checks">Checks</option></select></div><div><label class="f" for="wpC1">Colour 1</label><input type="color" id="wpC1" value="#f2517c"></div><div><label class="f" for="wpC2">Colour 2</label><input type="color" id="wpC2" value="#ffd9a0"></div></div><canvas id="wpCanvas" width="480" height="270" style="width:100%;border-radius:12px;border:2px solid var(--ink)"></canvas>',
 run:function(){
   var sizeSel=($("wpSize")&&$("wpSize").value)||"1920x1080";
   var size=sizeSel==="custom"
     ? [Math.max(16,Math.min(8000,parseInt(($("wpCustomW")&&$("wpCustomW").value)||"1600",10)||1600)),
        Math.max(16,Math.min(8000,parseInt(($("wpCustomH")&&$("wpCustomH").value)||"900",10)||900))]
     : sizeSel.split("x").map(Number),W=size[0],H=size[1];
   var style=($("wpStyle")&&$("wpStyle").value)||"mesh";
   var c1=($("wpC1")&&$("wpC1").value)||"#f2517c",c2=($("wpC2")&&$("wpC2").value)||"#ffd9a0";
   var cv=document.createElement("canvas");cv.width=W;cv.height=H;var ctx=cv.getContext("2d");
   function hx(c){var n=parseInt(c.slice(1),16);return [n>>16&255,n>>8&255,n&255];}
   function mix(a,b,t){var A=hx(a),B=hx(b);return "rgb("+Math.round(A[0]+(B[0]-A[0])*t)+","+Math.round(A[1]+(B[1]-A[1])*t)+","+Math.round(A[2]+(B[2]-A[2])*t)+")";}
   if(style==="linear"||style==="mesh"){
     ctx.fillStyle=mix(c1,c2,0.5);ctx.fillRect(0,0,W,H);
     if(style==="linear"){var g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
     else{
       var blobs=[[0.2,0.25,0.55,c1],[0.8,0.2,0.5,c2],[0.65,0.85,0.55,mix(c1,c2,0.25)],[0.25,0.8,0.45,mix(c1,c2,0.75)],[0.5,0.5,0.4,c2]];
       blobs.forEach(function(b){var rg=ctx.createRadialGradient(b[0]*W,b[1]*H,0,b[0]*W,b[1]*H,b[2]*Math.max(W,H));var col=hx(b[3]);rg.addColorStop(0,"rgba("+col[0]+","+col[1]+","+col[2]+",0.85)");rg.addColorStop(1,"rgba("+col[0]+","+col[1]+","+col[2]+",0)");ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);});
     }
   }else if(style==="noise"){
     ctx.fillStyle=mix(c1,c2,0.5);ctx.fillRect(0,0,W,H);
     var id=ctx.getImageData(0,0,W,H),d=id.data;
     for(var i=0;i<d.length;i+=4){var n=(Math.random()-0.5)*46;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}
     ctx.putImageData(id,0,0);
   }else{
     ctx.fillStyle=c2;ctx.fillRect(0,0,W,H);ctx.fillStyle=c1;
     var step=Math.max(18,Math.round(W/36));
     if(style==="dots"){var r=step*0.16;for(var y=step/2;y<H;y+=step)for(var x=step/2;x<W;x+=step){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}}
     else if(style==="grid"){ctx.fillRect(0,0,W,2);for(var gx=0;gx<W;gx+=step)ctx.fillRect(gx,0,2,H);for(var gy=0;gy<H;gy+=step)ctx.fillRect(0,gy,W,2);}
     else if(style==="stripes"){for(var sx=-H;sx<W;sx+=step*2){ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx+H,H);ctx.lineTo(sx+H+step,H);ctx.lineTo(sx+step,0);ctx.fill();}}
     else if(style==="waves"){ctx.lineWidth=step*0.32;ctx.strokeStyle=c1;for(var wy=-step;wy<H+step;wy+=step){ctx.beginPath();for(var wx=0;wx<=W;wx+=8){var yy=wy+Math.sin(wx/W*Math.PI*4+wy)*step*0.3;if(wx===0)ctx.moveTo(wx,yy);else ctx.lineTo(wx,yy);}ctx.stroke();}}
     else if(style==="checks"){for(var cy=0;cy<H;cy+=step)for(var cx=0;cx<W;cx+=step){if(((cx+cy)/step)%2===0)ctx.fillRect(cx,cy,step,step);}}
   }
   var prev=$("wpCanvas");
   if(prev){prev.width=480;prev.height=Math.round(480*H/W);var pctx=prev.getContext("2d");pctx.drawImage(cv,0,0,prev.width,prev.height);}
   var self=this;
   cv.toBlob(function(b){if(b)dlBlob(b,"background-"+style+"-"+W+"x"+H+".png");},"image/png");
   return "Background generated: "+style+" · "+W+" × "+H+" · colours "+c1+" → "+c2+". The full-size PNG is staged on the Download bar below; the canvas above is the preview.";
 }});
