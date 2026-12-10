/* Stackpile tool: palette-gen (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("palette-gen",{id:"palette-gen",cat:"Design",name:"Colour Palette Generator",desc:"From one base colour: tints, shades, the complement and analogous colours — dashboard and brand palettes.",
 sample:"#0B7668",
 run:function(inp){
   var v=inp.trim().replace("#","");if(!/^[0-9a-fA-F]{6}$/.test(v))throw new Error("Enter a HEX colour like #0B7668.");
   var r=parseInt(v.slice(0,2),16),g=parseInt(v.slice(2,4),16),b=parseInt(v.slice(4,6),16);
   function hex(rr,gg,bb){return "#"+[rr,gg,bb].map(function(x){return Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,"0").toUpperCase();}).join("");}
   function mix(t,amt){return hex(r+(t-r)*amt,g+(t-g)*amt,b+(t-b)*amt);}
   var rn=r/255,gn=g/255,bn=b/255,mx=Math.max(rn,gn,bn),mn=Math.min(rn,gn,bn),l=(mx+mn)/2,s=mx===mn?0:(l>0.5?(mx-mn)/(2-mx-mn):(mx-mn)/(mx+mn)),h=0;
   if(mx!==mn){if(mx===rn)h=((gn-bn)/(mx-mn))%6;else if(mx===gn)h=(bn-rn)/(mx-mn)+2;else h=(rn-gn)/(mx-mn)+4;h*=60;if(h<0)h+=360;}
   function hsl(hh,ss,ll){hh=((hh%360)+360)%360;ss/=100;ll/=100;var c=(1-Math.abs(2*ll-1))*ss,x=c*(1-Math.abs((hh/60)%2-1)),m2=ll-c/2,r1=0,g1=0,b1=0;if(hh<60){r1=c;g1=x;}else if(hh<120){r1=x;g1=c;}else if(hh<180){g1=c;b1=x;}else if(hh<240){g1=x;b1=c;}else if(hh<300){r1=x;b1=c;}else{r1=c;b1=x;}return hex((r1+m2)*255,(g1+m2)*255,(b1+m2)*255);}
   return ["Base:        "+hex(r,g,b),"","Tints (→ white):  "+[0.25,0.5,0.75].map(function(a){return mix(255,a);}).join("  "),"Shades (→ black): "+[0.25,0.5,0.75].map(function(a){return mix(0,a);}).join("  "),"","Complementary: "+hsl(h+180,s*100,l*100),"Analogous:     "+hsl(h-30,s*100,l*100)+"  "+hsl(h+30,s*100,l*100),"Triadic:       "+hsl(h+120,s*100,l*100)+"  "+hsl(h+240,s*100,l*100)].join("\n");
 }});
