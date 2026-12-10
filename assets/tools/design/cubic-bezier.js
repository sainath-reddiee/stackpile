/* Stackpile tool: cubic-bezier (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cubic-bezier",{id:"cubic-bezier",cat:"Design",name:"CSS Cubic-Bézier Generator",desc:"Design an easing curve by its two control points: get the cubic-bezier() value, the CSS to paste, a progress table (how far along the animation is at each moment) and the curve as SVG.",
 sample:"0.25, 0.1, 0.25, 1",
 run:function(inp){
  var p=inp.split(/[,\s]+/).map(function(x){return parseFloat(x);}).filter(function(x){return !isNaN(x);});
  if(p.length!==4)throw new Error("Enter four numbers: x1, y1, x2, y2 — e.g. 0.25, 0.1, 0.25, 1 (the CSS 'ease' curve).");
  var x1=p[0],y1=p[1],x2=p[2],y2=p[3];
  if(x1<0||x1>1||x2<0||x2>1)throw new Error("x1 and x2 must be between 0 and 1 (CSS requires it); y values may overshoot for bounce effects.");
  function B(t,a,b){var u=1-t;return 3*u*u*t*a+3*u*t*t*b+t*t*t;}
  function solve(x){var lo=0,hi=1,t=x;for(var i=0;i<40;i++){t=(lo+hi)/2;if(B(t,x1,x2)<x)lo=t;else hi=t;}return B(t,y1,y2);}
  var rows=[];for(var tt=0;tt<=1.0001;tt+=0.1)rows.push("  "+Math.round(tt*100)+"% of the time → "+(solve(tt)*100).toFixed(1)+"% of the distance");
  var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="none" stroke="#999"/><path d="M0,100 C'+(x1*100)+','+((1-y1)*100)+' '+(x2*100)+','+((1-y2)*100)+' 100,0" fill="none" stroke="#E4572E" stroke-width="2"/></svg>';
  return ["cubic-bezier("+x1+", "+y1+", "+x2+", "+y2+")","","CSS:",".your-element {","  transition-timing-function: cubic-bezier("+x1+", "+y1+", "+x2+", "+y2+");","  /* or: animation-timing-function: cubic-bezier("+x1+", "+y1+", "+x2+", "+y2+"); */","}","","Progress along the curve:"].concat(rows).concat(["","Curve (SVG):",svg]).join("\n");
 }});
