/* Stackpile tool: random-color (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("random-color",{id:"random-color",cat:"Design",name:"Random Color Generator",desc:"Random colours with hex, RGB and HSL values — palette starting points when the brief says “surprise me”.",sample:"",
 extras:'<div class="row"><div><label class="f" for="rcgN">How many</label><input type="number" id="rcgN" value="5"></div></div>',
 noInput:true,
 run:function(){var n=Math.min(50,Math.max(1,parseInt($("rcgN").value,10)||5));var buf=new Uint8Array(n*3);crypto.getRandomValues(buf);var out=[];for(var i=0;i<n;i++){var r=buf[i*3],g=buf[i*3+1],b=buf[i*3+2];var hex="#"+[r,g,b].map(function(x){return x.toString(16).padStart(2,"0");}).join("").toUpperCase();var mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255,l=(mx+mn)/2;var s2=mx===mn?0:(mx-mn)/(1-Math.abs(2*l-1));var h=0;if(mx!==mn){var d=mx-mn;var R=r/255,G=g/255,B=b/255;if(mx===R)h=((G-B)/d)%6;else if(mx===G)h=(B-R)/d+2;else h=(R-G)/d+4;h*=60;if(h<0)h+=360;}out.push(hex+"   rgb("+r+", "+g+", "+b+")   hsl("+Math.round(h)+", "+Math.round(s2*100)+"%, "+Math.round(l*100)+"%)");}return out.join("\n");}});
