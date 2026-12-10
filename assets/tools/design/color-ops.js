/* Stackpile tool: color-ops (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("color-ops",{id:"color-ops",cat:"Design",name:"Colour Tints, Shades, Invert & Desaturate",desc:"One base colour, the operations palette tools split across pages: a 10-step tint ramp (towards white), a 10-step shade ramp (towards black), the inverted colour, a desaturated version, and the complement. Every step given as HEX and RGB so it drops straight into CSS.",
 sample:"#F2517C",
 extras:'<label class="f" for="coMode">Operation</label><select id="coMode"><option value="all">Everything</option><option value="tints">Tints only</option><option value="shades">Shades only</option><option value="invert">Invert only</option><option value="desat">Desaturate only</option><option value="comp">Complement only</option></select>',
 run:function(inp){
   var h=inp.trim().replace(/^#/,"");
   if(/^([0-9a-fA-F]{3})$/.test(h))h=h.split("").map(function(c){return c+c;}).join("");
   if(!/^[0-9a-fA-F]{6}$/.test(h))throw new Error("Enter a HEX colour like #F2517C.");
   var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
   function hexOf(R,G,B){return "#"+[R,G,B].map(function(x){return Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,"0").toUpperCase();}).join("");}
   function line(label,R,G,B){return label.padEnd(16," ")+hexOf(R,G,B)+"   rgb("+Math.round(R)+", "+Math.round(G)+", "+Math.round(B)+")";}
   var mode=($("coMode")&&$("coMode").value)||"all";
   var out=[line("Base",r,g,b),""];
   if(mode==="all"||mode==="tints"){
     out.push("— Tints (towards white) —");
     for(var i=1;i<=10;i++){var f=i/10;out.push(line("Tint "+(i*10)+"%",r+(255-r)*f,g+(255-g)*f,b+(255-b)*f));}
     out.push("");
   }
   if(mode==="all"||mode==="shades"){
     out.push("— Shades (towards black) —");
     for(var j=1;j<=10;j++){var f2=1-j/10;out.push(line("Shade "+(j*10)+"%",r*f2,g*f2,b*f2));}
     out.push("");
   }
   if(mode==="all"||mode==="invert")out.push(line("Inverted",255-r,255-g,255-b));
   if(mode==="all"||mode==="desat"){
     var grey=0.2126*r+0.7152*g+0.0722*b;
     out.push(line("Desaturated",grey,grey,grey));
   }
   if(mode==="all"||mode==="comp"){
     var mx=Math.max(r,g,b),mn=Math.min(r,g,b),rr,gg,bb;
     if(mx===mn){rr=255-r;gg=255-g;bb=255-b;}
     else{rr=mx+mn-r;gg=mx+mn-g;bb=mx+mn-b;}
     out.push(line("Complement",rr,gg,bb));
   }
   return out.join("\n").trim();
 }});
