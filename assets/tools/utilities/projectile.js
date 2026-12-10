/* Stackpile tool: projectile (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("projectile",{id:"projectile",cat:"Utilities",name:"Projectile Motion Calculator",desc:"Range, peak height, flight time and impact speed for a launched object — textbook projectile maths with g = 9.80665 m/s² and no air resistance.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="pjSpeed">Launch speed (m/s)</label><input type="number" id="pjSpeed" value="20" min="0" step="any"></div><div><label class="f" for="pjAngle">Launch angle (°)</label><input type="number" id="pjAngle" value="45" min="0" max="90" step="any"></div><div><label class="f" for="pjHeight">Launch height (m)</label><input type="number" id="pjHeight" value="0" min="0" step="any"></div></div>',
 noInput:true,
 run:function(){
  function gv(id){return parseFloat(($(id)&&$(id).value)||"0")||0;}
  var v=gv("pjSpeed"),ang=gv("pjAngle"),h=gv("pjHeight"),g=9.80665;
  if(!(v>0))throw new Error("Enter a positive launch speed.");
  if(ang<0||ang>90)throw new Error("Angle must be between 0 and 90 degrees.");
  var rad=ang*Math.PI/180,vx=v*Math.cos(rad),vy=v*Math.sin(rad);
  var t=(vy+Math.sqrt(vy*vy+2*g*h))/g;
  var range=vx*t,maxH=h+vy*vy/(2*g),vImpact=Math.sqrt(vx*vx+Math.pow(vy-g*t,2));
  function f2(x){return x.toFixed(2);}
  return ["Launch: "+v+" m/s at "+ang+"° from "+h+" m · g = 9.80665 m/s², no air resistance","",
  "Horizontal component: "+f2(vx)+" m/s · Vertical component: "+f2(vy)+" m/s",
  "Flight time:  "+f2(t)+" s","Range:        "+f2(range)+" m","Peak height:  "+f2(maxH)+" m above the ground","Impact speed: "+f2(vImpact)+" m/s","",
  "Air resistance shortens all of these for light, fast or large objects — this is the vacuum trajectory every textbook starts from."].join("\n");
 }});
